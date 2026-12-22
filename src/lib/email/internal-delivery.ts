import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { messages } from "@/db/schema";
import { getEmailAddress } from "@/lib/email/address";
import { copyMessageAttachments } from "@/lib/email/attachments";
import { buildSnippet } from "@/lib/email/parse";
import { resolveInboundAddress, resolveInboxRuleDestination } from "@/lib/email/routing";
import { normalizeMessageId } from "@/lib/email/threading";
import { resolveThreadId } from "@/lib/email/thread-lookup";
import { getMailboxNotificationUserIds, notifyUsersOfNewMessage } from "@/lib/realtime/utils";
import { buildNewMessageNotification } from "@/lib/email/inbound-notification";
import { dispatchWebhooks } from "@/lib/email/webhooks";

/**
 * Deliver an entirely local message without invoking Cloudflare Email Sending.
 * An external or forward-only destination causes the caller to use its existing
 * provider path instead. Never treat a blocked local recipient as external.
 *
 * Each recipient copy has a stable ID: retried jobs cannot produce duplicate
 * inbox messages. Sender authorization and suppression checks belong to the
 * calling sendEmail/deliverEmail pipeline.
 */
export async function tryDeliverInternalMessage(
  env: CloudflareEnv,
  message: {
    messageId: string;
    from: string;
    to: string[];
    cc: string[];
    bcc: string[];
    subject: string;
    text?: string;
    html?: string;
    inReplyTo?: string | null;
    references?: string | null;
  },
): Promise<{ messageId: string } | null> {
  const db = getDb(env);
  const recipients = [...message.to, ...message.cc, ...message.bcc];
  const targets = new Map<string, { userId: string; mailboxId: string; address: string }>();
  for (const recipient of recipients) {
    const address = getEmailAddress(recipient).toLowerCase();
    const decision = await resolveInboundAddress(db, address, getEmailAddress(message.from));
    if (!decision) return null;
    if (decision.action === "reject") {
      throw new Error(`Local delivery rejected for ${address}: ${decision.rejectReason || "routing rule"}`);
    }
    if (decision.action !== "store" || !decision.mailbox) return null;
    const mailbox = decision.mailbox;
    if (!targets.has(mailbox.mailboxId)) {
      targets.set(mailbox.mailboxId, {
        userId: mailbox.userId,
        mailboxId: mailbox.mailboxId,
        address,
      });
    }
  }
  if (!targets.size) return null;

  const providerMessageId = `<local-${message.messageId}@mail.shahdhairyah.in>`;
  const toAddr = message.to.join(", ");
  const ccAddr = message.cc.length ? message.cc.join(", ") : null;
  const snippet = buildSnippet(message.text ?? null, message.html ?? null);
  for (const target of targets.values()) {
    const localId = `local_${message.messageId}_${target.mailboxId}`;
    const [exists] = await db.select({ id: messages.id }).from(messages)
      .where(eq(messages.id, localId)).limit(1);
    if (exists) continue;

    const destination = await resolveInboxRuleDestination(db, {
      mailboxId: target.mailboxId,
      toAddress: target.address,
      fromAddress: message.from,
      subject: message.subject,
      content: message.text ?? message.html,
    });
    const threadId = await resolveThreadId(db, {
      mailboxId: target.mailboxId,
      messageId: providerMessageId,
      inReplyTo: message.inReplyTo ?? null,
      references: message.references ? message.references.split(/\s+/).filter(Boolean) : [],
      senderAddress: getEmailAddress(message.from),
    });
    const [created] = await db.insert(messages).values({
      id: localId,
      userId: target.userId,
      mailboxId: target.mailboxId,
      folderId: destination.folderId,
      direction: "inbound",
      providerMessageId,
      fromAddr: message.from,
      toAddr,
      ccAddr,
      subject: message.subject,
      snippet,
      textBody: message.text ?? null,
      htmlBody: message.html ?? null,
      status: destination.status,
      read: false,
      threadId,
      inReplyTo: normalizeMessageId(message.inReplyTo),
      references: message.references,
    }).onConflictDoNothing().returning({ id: messages.id });
    if (!created) continue;

    // The outbound message already owns persistent attachment objects.
    await copyMessageAttachments(env, message.messageId, localId);
    if (destination.status === "received") {
      const users = await getMailboxNotificationUserIds(env, target.mailboxId, target.userId);
      await notifyUsersOfNewMessage(env, users, buildNewMessageNotification({
        messageId: localId,
        mailboxId: target.mailboxId,
        fromAddr: message.from,
        contact: null,
        subject: message.subject,
      }));
      await dispatchWebhooks(env, target.userId, "message.inbound", {
        messageId: localId,
        from: message.from,
        to: target.address,
        cc: ccAddr ?? undefined,
        subject: message.subject,
        threadId,
      });
    }
  }
  return { messageId: providerMessageId };
}
