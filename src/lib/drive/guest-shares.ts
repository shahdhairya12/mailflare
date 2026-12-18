import { and, eq, gt } from "drizzle-orm";
import { getDb } from "@/db";
import { driveGuestShares } from "@/db/schema";
import { newId } from "@/lib/ids";
import { hashSessionToken } from "@/lib/auth/session";
import { getDriveItem, resolveSharedDriveRoot } from "./access";

export const GUEST_SHARE_DAYS = 30;
export const GUEST_UPLOAD_MAX_BYTES = 10 * 1024 * 1024;
export function normalizeShareEmail(value: unknown): string | null {
	if (typeof value !== "string") return null;
	const email = value.trim().toLowerCase();
	return email.length <= 254 && /^[a-z0-9.!#$%&'*+\/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i.test(email) ? email : null;
}
export function newGuestToken(): string { return "g_" + newId() + newId(); }
export async function resolveGuestShare(db: ReturnType<typeof getDb>, token: string, itemId?: string | null) {
	if (!/^g_[A-Za-z0-9_-]{42}$/.test(token)) return null;
	const [grant] = await db.select().from(driveGuestShares).where(and(eq(driveGuestShares.tokenHash, await hashSessionToken(token)), gt(driveGuestShares.expiresAt, new Date()))).limit(1);
	if (!grant || (grant.role !== "view" && grant.role !== "edit")) return null;
	const root = await getDriveItem(db, grant.itemId);
	if (!root) return null;
	const resolved = await resolveSharedDriveRoot(db, root, itemId);
	return resolved ? { ...resolved, role: grant.role } : null;
}
