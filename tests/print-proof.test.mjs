import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import test, { after } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const directory = mkdtempSync(join(root, "node_modules", "mailflare-print-proof-"));
after(() => rmSync(directory, { recursive: true, force: true }));
await build({
  stdin: {
    contents: 'export { issuePrintProof, checkPrintProof, snapshotDigest } from "./src/lib/email/print-proof.ts";',
    resolveDir: root,
    sourcefile: "print-proof-entry.ts",
  },
  outfile: join(directory, "entry.mjs"),
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node22",
  tsconfig: join(root, "tsconfig.json"),
  packages: "external",
  logLevel: "silent",
});
const { issuePrintProof, checkPrintProof, snapshotDigest } = await import(pathToFileURL(join(directory, "entry.mjs")).href);
const env = { CF_TOKEN: "test-only-secret-with-sufficient-entropy" };
const snapshot = {
  id: "msg_sample123", from: "Sender <sender@example.com>",
  to: "reader@example.net", cc: null, bcc: null,
  subject: "Exhibitor Enquiry Received", text: "See the floor plan",
  html: '<p>See the <a href="https://example.com">floor plan</a></p>',
  createdAt: "2026-12-21T10:19:02.000Z",
  files: [{ filename: "brochure.pdf", size: 24000 }],
};
test("print proof is verified with matching canonical snapshot", async () => {
  const token = await issuePrintProof(env, snapshot, 1797950000000);
  const proof = await checkPrintProof(env, token, 1797950000001);
  assert.equal(proof?.id, snapshot.id);
  assert.equal(proof?.digest, await snapshotDigest(snapshot));
  assert.equal(token.includes(snapshot.subject), false);
  assert.equal(token.includes(snapshot.to), false);
});
test("tampered proof and wrong signing secret are rejected", async () => {
  const now = 1797950000000;
  const token = await issuePrintProof(env, snapshot, now);
  const [body, signature] = token.split(".");
  assert.equal(await checkPrintProof(env, body + "." + (signature[0] === "A" ? "B" : "A") + signature.slice(1), now), null);
  assert.equal(await checkPrintProof({ CF_TOKEN: "some-other-secret" }, token, now), null);
});
test("verification expires and detects modifications", async () => {
  const now = 1797950000000;
  const token = await issuePrintProof(env, snapshot, now);
  assert.equal(await checkPrintProof(env, token, now + 366 * 24 * 60 * 60 * 1000), null);
  assert.notEqual(await snapshotDigest({ ...snapshot, text: "Changed" }), await snapshotDigest(snapshot));
  assert.notEqual(await snapshotDigest({ ...snapshot, files: [{ filename: "different.pdf", size: 10 }] }), await snapshotDigest(snapshot));
});
