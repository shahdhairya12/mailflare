import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/cookies";
import { hasValidSessionMutationOrigin } from "@/lib/auth/origin";
import { getEnv } from "@/lib/cloudflare";
import { getMessageWithBodyForUser } from "@/lib/email/inbound";
import { loadPrintSnapshot } from "@/lib/email/print-snapshot";
import { issuePrintProof } from "@/lib/email/print-proof";

type Params = { params: Promise<{ messageId: string }> };
const headers = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" };

export async function POST(request: Request, { params }: Params) {
  const env = getEnv();
  const user = await getCurrentUser(env, request);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers });
  if (!hasValidSessionMutationOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403, headers });
  const { messageId } = await params;
  // Check mailbox-level read rights, including shared mailboxes and private drafts.
  const readable = await getMessageWithBodyForUser(env, user, messageId);
  if (!readable) return NextResponse.json({ error: "Message not found" }, { status: 404, headers });
  const snapshot = await loadPrintSnapshot(env, messageId);
  if (!snapshot) return NextResponse.json({ error: "Only stored sent/received messages can be verified" }, { status: 422, headers });
  const token = await issuePrintProof(env, snapshot);
  const origin = new URL(request.url).origin;
  // The optional verification host must be connected to the same Worker before enabling it.
  const configured = (env as CloudflareEnv & { PRINT_VERIFY_BASE_URL?: string }).PRINT_VERIFY_BASE_URL?.trim();
  let verifyBase = origin;
  if (configured) {
    try {
      const candidate = new URL(configured);
      if (candidate.protocol === "https:" && !candidate.username && !candidate.password && !candidate.search && !candidate.hash) {
        verifyBase = candidate.origin;
      }
    } catch { /* default to current origin */ }
  }
  return NextResponse.json({
    url: `${verifyBase}/verify/${encodeURIComponent(token)}`,
    issuedAt: new Date().toISOString(),
    // Render exactly the server-owned snapshot covered by this signed verification token.
    // A stale or tampered client-side message must never be labelled as verified.
    print: {
      subject: snapshot.subject,
      from: snapshot.from,
      to: snapshot.to,
      cc: snapshot.cc,
      bcc: snapshot.bcc,
      date: snapshot.createdAt,
      text: snapshot.text,
      html: snapshot.html,
      attachments: snapshot.files.map(file => file.filename),
    },
  }, { headers });
}
