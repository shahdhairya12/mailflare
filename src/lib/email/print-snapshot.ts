import type { PrintSnapshot } from "@/lib/email/print-proof";
import { getDb } from "@/db";
import { messages } from "@/db/schema";
import { eq } from "drizzle-orm";
import { listMessageAttachments } from "@/lib/email/attachments";

/** Server-owned snapshot used for both issuing and verifying print certificates. */
export async function loadPrintSnapshot(env: CloudflareEnv, messageId: string): Promise<PrintSnapshot | null> {
  const [m] = await getDb(env).select().from(messages).where(eq(messages.id, messageId)).limit(1);
  if (!m || m.status === "draft" || m.status === "queued" || m.status === "failed") return null;
  const attachments = await listMessageAttachments(env, messageId);
  return {
    id: m.id,
    from: m.fromAddr,
    to: m.toAddr,
    cc: m.ccAddr ?? null,
    bcc: m.bccAddr ?? null,
    subject: m.subject ?? null,
    text: m.textBody ?? null,
    html: m.htmlBody ?? null,
    createdAt: m.createdAt.toISOString(),
    files: attachments.map(a => ({ filename: a.filename, size: a.size })),
  };
}
