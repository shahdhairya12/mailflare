import { getEnv } from "@/lib/cloudflare";
import { checkPrintProof, snapshotDigest } from "@/lib/email/print-proof";
import { loadPrintSnapshot } from "@/lib/email/print-snapshot";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ token: string }> };

export default async function VerifyPrintedEmail({ params }: Props) {
  const { token } = await params;
  const env = getEnv();
  const proof = await checkPrintProof(env, token);
  const snapshot = proof ? await loadPrintSnapshot(env, proof.id) : null;
  const valid = !!proof && !!snapshot && await snapshotDigest(snapshot) === proof.digest;
  const timestamp = proof ? new Date(proof.issued).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "long", timeStyle: "short" }) : null;
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-12 text-slate-900">
      <section className="mx-auto max-w-xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-200/60">
        <div className="border-b border-slate-100 px-7 py-7">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Mail by Shah Dhairya</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">Printed email verification</h1>
          <p className="mt-2 text-sm text-slate-500">Document integrity check</p>
        </div>
        <div className="space-y-5 px-7 py-8">
          <div role="status" className={valid ? "rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-900" : "rounded-2xl border border-red-200 bg-red-50 p-5 text-red-900"}>
            <div className="text-lg font-bold">{valid ? "Verified print record" : "Unable to verify"}</div>
            <p className="mt-1 text-sm">{valid
              ? "This link was signed by this Mail installation and its recorded message snapshot still matches."
              : "The link is invalid, expired, the message has changed, or the record is no longer available."}</p>
          </div>
          {valid && timestamp && <dl className="grid grid-cols-[110px_1fr] gap-y-3 text-sm">
            <dt className="text-slate-500">Issued</dt><dd className="font-medium">{timestamp} IST</dd>
            <dt className="text-slate-500">Integrity</dt><dd className="font-medium">HMAC-SHA256 / SHA-256</dd>
          </dl>}
          <p className="border-t border-slate-100 pt-5 text-xs leading-5 text-slate-500">
            Verification confirms a print snapshot issued by this Mail service. It does not certify the external sender's identity, legal authenticity, actual delivery, or the physical printout's unchanged content. Verify sender details independently when necessary.
          </p>
        </div>
      </section>
    </main>
  );
}
