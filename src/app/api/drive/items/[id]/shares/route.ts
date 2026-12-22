import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { driveGuestShares, driveShares, users } from "@/db/schema";
import { newId } from "@/lib/ids";
import { authorizeDrive } from "@/lib/drive/auth";
import { getDriveChain, getDriveItem } from "@/lib/drive/access";
import { GUEST_SHARE_DAYS, newGuestToken, normalizeShareEmail } from "@/lib/drive/guest-shares";
import { hashSessionToken } from "@/lib/auth/session";
import { expectedRequestOrigin } from "@/lib/auth/origin";
import { listAccessibleMailboxes } from "@/lib/mailboxes/access";
import { sendEmail } from "@/lib/email/send";
import { escapeHtml } from "@/lib/email/shared-file-notice";
import type { DriveItemParams } from "../types";

async function loadOwnedItem(request: Request, params: DriveItemParams["params"], mutation: boolean) {
	const { id } = await params;
	const auth = await authorizeDrive(request, mutation);
	if (auth.error) return { error: auth.error } as const;
	const item = await getDriveItem(auth.db, id);
	if (!item || item.ownerId !== auth.user.id || item.uploadId || (await getDriveChain(auth.db, item)).some(entry => entry.trashedAt || entry.ownerId !== item.ownerId)) return { error: NextResponse.json({ error: "Not found" }, { status: 404 }) } as const;
	return { ...auth, item } as const;
}
async function listShares(db: Parameters<typeof getDriveItem>[0], itemId: string) {
	const local = await db.select({ id: driveShares.id, userId: driveShares.userId, name: users.name, email: users.email, role: driveShares.role }).from(driveShares).innerJoin(users, eq(driveShares.userId, users.id)).where(eq(driveShares.itemId, itemId)).orderBy(driveShares.createdAt);
	const external = await db.select({ id: driveGuestShares.id, email: driveGuestShares.email, role: driveGuestShares.role, expiresAt: driveGuestShares.expiresAt }).from(driveGuestShares).where(eq(driveGuestShares.itemId, itemId)).orderBy(driveGuestShares.createdAt);
	return [...local, ...external.map(g => ({ ...g, name: g.email, userId: null, expiresAt: g.expiresAt.toISOString() }))];
}
export async function GET(request: Request, { params }: DriveItemParams) {
	const ctx = await loadOwnedItem(request, params, false);
	if (ctx.error) return ctx.error;
	return NextResponse.json({ shares: await listShares(ctx.db, ctx.item.id), linkToken: ctx.item.linkToken });
}
export async function POST(request: Request, { params }: DriveItemParams) {
	const ctx = await loadOwnedItem(request, params, true);
	if (ctx.error) return ctx.error;
	const { db, env, user, item } = ctx;
	const body = await request.json().catch(() => null) as { email?: unknown; role?: unknown } | null;
	const email = normalizeShareEmail(body?.email);
	if (!email) return NextResponse.json({ error: "Enter a valid email address" }, { status: 400 });
	if (body?.role !== "view" && body?.role !== "edit") return NextResponse.json({ error: "Choose view or edit access" }, { status: 400 });
	const role = body.role;
	if (email === user.email.toLowerCase()) return NextResponse.json({ error: "You already own this item" }, { status: 400 });
	const [target] = await db.select({ id: users.id, disabled: users.disabled, deletedAt: users.deletedAt, driveEnabled: users.driveEnabled }).from(users).where(eq(users.email, email)).limit(1);
	if (target && (target.disabled || target.deletedAt || !target.driveEnabled)) return NextResponse.json({ error: "This account cannot access Drive" }, { status: 400 });
	const mailboxes = (await listAccessibleMailboxes(db, user)).filter(m => m.userId === user.id && !m.disabled);
	const mailbox = mailboxes.find(m => m.isPrimary) ?? mailboxes[0];
	if (!target && !mailbox) return NextResponse.json({ error: "Configure a sending mailbox before inviting external recipients" }, { status: 409 });
	const origin = expectedRequestOrigin(request);
	let url = origin + "/drive?view=shared";
	let guestHash: string | undefined;
	let previousGuest: typeof driveGuestShares.$inferSelect | undefined;
	if (target) {
		await db.insert(driveShares).values({ id: newId("dshr"), itemId: item.id, userId: target.id, role }).onConflictDoUpdate({ target: [driveShares.itemId, driveShares.userId], set: { role } });
		await db.delete(driveGuestShares).where(and(eq(driveGuestShares.itemId, item.id), eq(driveGuestShares.email, email)));
	} else {
		[previousGuest] = await db.select().from(driveGuestShares).where(and(eq(driveGuestShares.itemId, item.id), eq(driveGuestShares.email, email))).limit(1);
		const token = newGuestToken();
		const tokenHash = await hashSessionToken(token);
		const expiresAt = new Date(Date.now() + GUEST_SHARE_DAYS * 86_400_000);
		const id = newId("dgst");
		await db.insert(driveGuestShares).values({ id, itemId: item.id, email, role, tokenHash, expiresAt }).onConflictDoUpdate({ target: [driveGuestShares.itemId, driveGuestShares.email], set: { role, tokenHash, expiresAt } });
		guestHash = tokenHash;
		url = origin + "/d/" + token;
	}
	try {
		if (!mailbox) throw new Error("No sending mailbox");
		const permission = role === "edit" ? "edit" : "view";
		const notice = target ? "Sign in to Mailflare to access this item." : "This private invitation link expires in 30 days. Anyone you forward it to can use it; keep it private.";
		await sendEmail(env, { userId: user.id, mailboxId: mailbox.id, from: mailbox.localPart + "@" + mailbox.hostname, to: email, subject: "Mail Drive sharing invitation", text: user.name + " shared " + item.name + " with " + permission + " access.\n\n" + url + "\n\n" + notice, html: "<p>" + escapeHtml(user.name) + " shared <strong>" + escapeHtml(item.name) + "</strong> with " + permission + " access.</p><p><a href=\"" + escapeHtml(url) + "\">Open shared item</a></p><p>" + escapeHtml(notice) + "</p>", automatic: true });
	} catch {
		// Preserve an existing invitation if a resend failed. The token guard avoids undoing a concurrent change or revocation.
		if (guestHash) {
			const guard = and(eq(driveGuestShares.itemId, item.id), eq(driveGuestShares.tokenHash, guestHash));
			if (previousGuest) await db.update(driveGuestShares).set({ role: previousGuest.role, tokenHash: previousGuest.tokenHash, expiresAt: previousGuest.expiresAt }).where(guard);
			else await db.delete(driveGuestShares).where(guard);
		}
		return NextResponse.json({ shares: await listShares(db, item.id), notification: "failed", error: target ? "Access saved, but the notification could not be sent. Retry to notify." : "Invitation could not be sent. Check your outgoing email settings and try again." });
	}
	return NextResponse.json({ shares: await listShares(db, item.id), notification: "sent" });
}
export async function DELETE(request: Request, { params }: DriveItemParams) {
	const ctx = await loadOwnedItem(request, params, true);
	if (ctx.error) return ctx.error;
	const shareId = new URL(request.url).searchParams.get("shareId");
	if (!shareId) return NextResponse.json({ error: "Missing share" }, { status: 400 });
	await ctx.db.delete(driveShares).where(and(eq(driveShares.id, shareId), eq(driveShares.itemId, ctx.item.id)));
	await ctx.db.delete(driveGuestShares).where(and(eq(driveGuestShares.id, shareId), eq(driveGuestShares.itemId, ctx.item.id)));
	return NextResponse.json({ shares: await listShares(ctx.db, ctx.item.id) });
}
