import { getEnv } from "@/lib/cloudflare";
import { checkPrintProof, snapshotDigest } from "@/lib/email/print-proof";
import { loadPrintSnapshot } from "@/lib/email/print-snapshot";

export const dynamic = "force-dynamic";
export const metadata = { title: "Verify printed email | Mail by Shah Dhairya", robots: { index: false, follow: false } };
type Props = { params: Promise<{ token: string }> };

export default async function VerifyPrintedEmail({ params }: Props) {
  const { token } = await params;
  const env = getEnv();
  const proof = await checkPrintProof(env, token);
  const snapshot = proof ? await loadPrintSnapshot(env, proof.id) : null;
  const valid = !!proof && !!snapshot && await snapshotDigest(snapshot) === proof.digest;
  const issued = valid && proof ? new Date(proof.issued).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata", dateStyle: "long", timeStyle: "short",
  }) : null;
  return (
    <main className="min-h-screen bg-[#f5f7fb] px-4 py-10 text-slate-900 sm:py-16">
      <div className="mx-auto max-w-2xl">
        <div className="mb-9 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
            <span aria-hidden="true" className="text-2xl font-bold text-blue-600">M</span>
          </div>
          <div>
            <div className="font-semibold tracking-tight">Mail by Shah Dhairya</div>
            <div className="text-xs tracking-wide text-slate-500">PRINT RECORD VERIFICATION</div>
          </div>
        </div>
        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-200/50">
          <div className="border-b border-slate-100 bg-gradient-to-br from-slate-50 via-white to-blue-50 px-6 py-8 sm:px-9">
            <div className="mb-4 inline-flex rounded-full border border-blue-100 bg-white px-3 py-1 text-xs font-semibold text-blue-700">DOCUMENT INTEGRITY</div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Printed email verification</h1>
            <p className="mt-2 max-w-lg text-sm leading-6 text-slate-600">Verify that the QR belongs to a print record issued by this Mail installation and that the underlying stored message has not changed.</p>
          </div>
          <div className="space-y-7 px-6 py-8 sm:px-9">
            <div role="status" className={valid
              ? "rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 text-emerald-900"
              : "rounded-2xl border border-rose-200 bg-rose-50/70 p-5 text-rose-900"}>
              <div className="flex items-center gap-3">
                <div aria-hidden="true" className={valid ? "flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-xl" : "flex h-10 w-10 items-center justify-center rounded-full bg-rose-100 text-xl"}>{valid ? "✓" : "!"}</div>
                <div>
                  <h2 className="text-lg font-semibold">{valid ? "Print record verified" : "Verification unsuccessful"}</h2>
                  <p className="mt-1 text-sm leading-6">{valid
                    ? "The cryptographic signature is valid and the stored email snapshot matches."
                    : "The QR link is invalid or expired, or the stored email was changed or removed."}</p>
                </div>
              </div>
            </div>
            {valid && proof && (
              <dl className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-100 p-5 sm:grid-cols-2">
                <div><dt className="text-xs text-slate-500">Issued on</dt><dd className="mt-1 text-sm font-medium">{issued} IST</dd></div>
                <div><dt className="text-xs text-slate-500">Validation</dt><dd className="mt-1 text-sm font-medium">HMAC-SHA256 signature</dd></div>
                <div><dt className="text-xs text-slate-500">Snapshot fingerprint</dt><dd className="mt-1 break-all font-mono text-xs font-medium">{proof.digest.slice(0, 20)}…</dd></div>
                <div><dt className="text-xs text-slate-500">Verification provider</dt><dd className="mt-1 text-sm font-medium">Mail by Shah Dhairya</dd></div>
              </dl>
            )}
            <div className="border-t border-slate-100 pt-6">
              <h3 className="text-sm font-semibold">What does this verify?</h3>
              <p className="mt-2 text-xs leading-6 text-slate-500">This service only attests that it issued a signed print record matching a message currently stored in its system. It does not independently certify sender identity, external delivery, legal authenticity or whether a physical printed page was altered. Check these details independently when needed.</p>
            </div>
          </div>
        </section>
        <p className="mt-7 text-center text-xs text-slate-400">Mail by Shah Dhairya · Secure correspondence workspace</p>
      </div>
    </main>
  );
}
