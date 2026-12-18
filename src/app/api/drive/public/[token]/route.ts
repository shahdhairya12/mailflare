import { and, eq, isNull } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { driveItems } from "@/db/schema";
import { getEnv } from "@/lib/cloudflare";
import { getDriveChain, getPublicDriveItem } from "@/lib/drive/access";
import { streamDriveFile } from "@/lib/drive/content";
import { resolveGuestShare, GUEST_UPLOAD_MAX_BYTES } from "@/lib/drive/guest-shares";
import { isSameOriginRequest } from "@/lib/auth/origin";
import { normalizeDriveName, driveObjectKey, DRIVE_MAX_DEPTH } from "@/lib/drive/utils";
import { getDriveStorageLimit, getDriveStorageUsed } from "@/lib/drive/storage";
import { newId } from "@/lib/ids";
import type { DriveTokenParams } from "./types";

const publicHeaders = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex, nofollow" };
const publicItem = (row: typeof driveItems.$inferSelect) => ({ id: row.id, kind: row.kind, name: row.name, size: row.size, contentType: row.contentType, updatedAt: row.updatedAt.toISOString() });

/** Public, unauthenticated access to an item (and its subtree) shared by link. */
export async function GET(request: Request, { params }: DriveTokenParams) {
	const { token } = await params;
	try {
		const env = getEnv();
		const db = getDb({ ...env, DB: env.DB_PRIMARY ?? env.DB });
		const url = new URL(request.url);
		const target = url.searchParams.get("item");
		const guest = token.startsWith("g_") ? await resolveGuestShare(db, token, target) : null;
		const resolved = token.startsWith("g_") ? guest : await getPublicDriveItem(db, token, target);
		if (!resolved) return NextResponse.json({ error: "Link not found" }, { status: 404, headers: publicHeaders });
		const { root, item } = resolved;
		if (url.searchParams.get("content") === "1" || url.searchParams.get("download") === "1") {
			return await streamDriveFile(env, request, item, url.searchParams.get("download") === "1");
		}
		const children = item.kind === "folder" ? await db.select().from(driveItems).where(and(eq(driveItems.parentId, item.id), eq(driveItems.ownerId, root.ownerId), isNull(driveItems.trashedAt), isNull(driveItems.uploadId))) : [];
		const chain = await getDriveChain(db, item);
		const path = chain.slice(chain.findIndex((entry) => entry.id === root.id)).map((entry) => ({ id: entry.id, name: entry.name }));
		return NextResponse.json({ item: publicItem(item), items: children.map(publicItem), path, role: guest?.role ?? "view" }, { headers: publicHeaders });
	} catch (error) {
		console.error("Public Drive request failed", error);
		return NextResponse.json({ error: "Shared item temporarily unavailable" }, { status: 503, headers: publicHeaders });
	}
}

/** Guest links are scoped capabilities, never normal account sessions. Public links remain read-only. */
async function guestMutation(request: Request, params: DriveTokenParams["params"], action: "rename" | "folder" | "upload") {
	const json = (data: object, status = 200) => NextResponse.json(data, { status, headers: publicHeaders });
	if (!isSameOriginRequest(request)) return json({ error: "Invalid origin" }, 403);
	try {
		const { token } = await params;
		const env = getEnv();
		const db = getDb({ ...env, DB: env.DB_PRIMARY ?? env.DB });
		const url = new URL(request.url);
		const resolved = await resolveGuestShare(db, token, url.searchParams.get("item"));
		if (!resolved) return json({ error: "Invitation not found or expired" }, 404);
		if (resolved.role !== "edit") return json({ error: "View-only access" }, 403);
		const { item, root } = resolved;
		const body = action === "upload" ? null : await request.json().catch(() => null) as { name?: unknown } | null;
		const name = normalizeDriveName(action === "upload" ? url.searchParams.get("name") : body?.name);
		if (!name) return json({ error: "Enter a valid name" }, 400);
		if (action === "rename") {
			await db.update(driveItems).set({ name, updatedAt: new Date() }).where(and(eq(driveItems.id, item.id), eq(driveItems.ownerId, root.ownerId), isNull(driveItems.trashedAt)));
			return json({ ok: true });
		}
		if (item.kind !== "folder" || (await getDriveChain(db, item)).length >= DRIVE_MAX_DEPTH) return json({ error: "Cannot add to this folder" }, 400);
		const id = newId("drv"), now = new Date();
		const row = { id, ownerId: root.ownerId, parentId: item.id, kind: "folder" as "folder" | "file", name, r2Key: null as string | null, size: 0, contentType: "application/x-directory", createdAt: now, updatedAt: now };
		if (action === "upload") {
			const length = Number(url.searchParams.get("size") ?? request.headers.get("Content-Length") ?? "-1");
			const contentLength = request.headers.get("Content-Length");
			if (contentLength !== null && Number(contentLength) !== length) return json({ error: "Upload size mismatch" }, 400);
			if (!Number.isSafeInteger(length) || length < 0 || length > GUEST_UPLOAD_MAX_BYTES) return json({ error: "Guest uploads are limited to 10 MB" }, 413);
			const limit = await getDriveStorageLimit(env);
			if (limit !== null && await getDriveStorageUsed(db, root.ownerId) + length > limit) return json({ error: "Not enough Drive storage" }, 413);
			const reader = request.body?.getReader();
			const parts: Uint8Array[] = [];
			let count = 0;
			if (reader) {
				while (true) {
					const { done, value } = await reader.read();
					if (done) break;
					count += value.byteLength;
					if (count > length || count > GUEST_UPLOAD_MAX_BYTES) { await reader.cancel(); return json({ error: "Upload exceeds declared size" }, 413); }
					parts.push(value);
				}
			}
			if (count !== length) return json({ error: "Upload size mismatch" }, 400);
			// Re-check authorization and quota after reading the body, before persisting bytes.
			if ((await resolveGuestShare(db, token, item.id))?.role !== "edit") return json({ error: "Invitation no longer allows editing" }, 403);
			if (limit !== null && await getDriveStorageUsed(db, root.ownerId) + count > limit) return json({ error: "Not enough Drive storage" }, 413);
			const bytes = new Uint8Array(count);
			let offset = 0;
			for (const part of parts) { bytes.set(part, offset); offset += part.byteLength; }
			row.kind = "file"; row.r2Key = driveObjectKey(root.ownerId, id); row.size = count;
			row.contentType = (request.headers.get("Content-Type") || "application/octet-stream").slice(0, 255);
			await env.BUCKET.put(row.r2Key, bytes, { httpMetadata: { contentType: row.contentType } });
		}
		try { await db.insert(driveItems).values(row); }
		catch (error) { if (row.r2Key) await env.BUCKET.delete(row.r2Key).catch(() => undefined); throw error; }
		return json({ ok: true, id }, 201);
	} catch { return json({ error: "Unable to update shared item" }, 503); }
}
export function PATCH(request: Request, { params }: DriveTokenParams) { return guestMutation(request, params, "rename"); }
export function POST(request: Request, { params }: DriveTokenParams) { return guestMutation(request, params, "folder"); }
export function PUT(request: Request, { params }: DriveTokenParams) { return guestMutation(request, params, "upload"); }
