import { getServerSecret } from "@/lib/security/server-secret";

/** Proof that this Mail installation issued a print snapshot. Not proof of external sender identity or delivery. */
export type PrintSnapshot = {
  id: string;
  from: string;
  to: string;
  cc: string | null;
  bcc: string | null;
  subject: string | null;
  text: string | null;
  html: string | null;
  createdAt: string;
  files: { filename: string; size: number }[];
};
type PrintProof = { v: 1; id: string; digest: string; issued: number };
const MAX_AGE = 365 * 24 * 60 * 60 * 1000;

function b64url(input: Uint8Array): string {
  let binary = "";
  for (const b of input) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function unbase64(value: string): Uint8Array | null {
  try {
    if (!/^[A-Za-z0-9_-]+$/.test(value)) return null;
    const binary = atob(value.replace(/-/g, "+").replace(/_/g, "/"));
    return Uint8Array.from(binary, c => c.charCodeAt(0));
  } catch { return null; }
}
function signatureBytes(bytes: Uint8Array): ArrayBuffer {
  const array = new ArrayBuffer(bytes.length);
  new Uint8Array(array).set(bytes);
  return array;
}
async function key(env: CloudflareEnv) {
  return crypto.subtle.importKey("raw", new TextEncoder().encode("mail-print-proof-v1\n" + await getServerSecret(env)), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}
export async function snapshotDigest(snapshot: PrintSnapshot): Promise<string> {
  // Fixed canonical order; never use client-supplied fields as verification authority.
  const canonical = [
    snapshot.id, snapshot.from, snapshot.to, snapshot.cc, snapshot.bcc,
    snapshot.subject, snapshot.text, snapshot.html, snapshot.createdAt,
    [...snapshot.files].sort((a,b) => a.filename.localeCompare(b.filename) || a.size-b.size),
  ];
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(canonical)));
  return b64url(new Uint8Array(hash));
}
export async function issuePrintProof(env: CloudflareEnv, snapshot: PrintSnapshot, now = Date.now()) {
  const payload: PrintProof = { v: 1, id: snapshot.id, digest: await snapshotDigest(snapshot), issued: now };
  const encoded = b64url(new TextEncoder().encode(JSON.stringify(payload)));
  const signature = b64url(new Uint8Array(await crypto.subtle.sign("HMAC", await key(env), new TextEncoder().encode(encoded))));
  return encoded + "." + signature;
}
export async function checkPrintProof(env: CloudflareEnv, token: string, now = Date.now()): Promise<PrintProof | null> {
  if (token.length > 1800) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [body, signature] = parts;
  const sigBytes = unbase64(signature);
  const bodyBytes = unbase64(body);
  if (!sigBytes || sigBytes.length !== 32 || !bodyBytes || bodyBytes.length > 1200) return null;
  const valid = await crypto.subtle.verify("HMAC", await key(env), signatureBytes(sigBytes), new TextEncoder().encode(body));
  if (!valid) return null;
  let proof: PrintProof;
  try { proof = JSON.parse(new TextDecoder().decode(bodyBytes)) as PrintProof; } catch { return null; }
  if (proof?.v !== 1 || typeof proof.id !== "string" || !/^[-a-zA-Z0-9_]{3,128}$/.test(proof.id)) return null;
  if (typeof proof.digest !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(proof.digest)) return null;
  if (!Number.isSafeInteger(proof.issued) || proof.issued > now + 60000 || proof.issued < now - MAX_AGE) return null;
  return proof;
}
