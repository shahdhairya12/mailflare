import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import test, { after } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const directory = mkdtempSync(join(root, "node_modules", "mailflare-verify-host-"));
after(() => rmSync(directory, { recursive: true, force: true }));
await build({
  stdin: {
    contents: 'export { guardPrintVerificationHost, hardenPrintVerificationResponse } from "./src/lib/email/verification-host.ts";',
    resolveDir: root, sourcefile: "verify-host-entry.ts",
  },
  outfile: join(directory, "entry.mjs"), bundle: true, platform: "node",
  format: "esm", target: "node22", tsconfig: join(root, "tsconfig.json"),
  packages: "external", logLevel: "silent",
});
const { guardPrintVerificationHost, hardenPrintVerificationResponse } = await import(pathToFileURL(join(directory, "entry.mjs")).href);
const host = "https://verify.mail.shahdhairyah.in";
const request = (path, method = "GET") => new Request(host + path, { method });

test("main Mail website is never restricted by verification host guard", () => {
  assert.equal(guardPrintVerificationHost(new Request("https://mail.shahdhairyah.in/inbox")), null);
  assert.equal(guardPrintVerificationHost(new Request("https://mail.shahdhairyah.in/api/messages")), null);
});

test("verification subdomain has a public informational landing page", async () => {
  const response = guardPrintVerificationHost(request("/"));
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /Printed email verification/);
  assert.match(html, /mail.shahdhairyah.in/);
});

test("verification subdomain serves only valid print routes and public static assets", () => {
  assert.equal(guardPrintVerificationHost(request("/verify/abc123456789abcdef.abcdefghijklmnopqrstuvwxyz123456789")), null);
  assert.equal(guardPrintVerificationHost(request("/_next/static/chunks/app.js")), null);
  assert.equal(guardPrintVerificationHost(request("/assets/logo.png")), null);
});

test("inbox, settings, authentication, APIs and DAV are blocked", () => {
  for (const path of ["/inbox", "/login", "/admin", "/settings", "/api/messages", "/api/auth/login", "/api/realtime", "/dav/", "/.well-known/caldav", "/verify", "/verify/not-a-proof", "/?next=/inbox"]) {
    assert.equal(guardPrintVerificationHost(request(path)).status, 404, path);
  }
  assert.equal(guardPrintVerificationHost(request("/verify/abc123456789abcdef.abcdefghijklmnopqrstuvwxyz123456789", "POST")).status, 405);
});

test("verification responses remove application session cookies", () => {
  const result = hardenPrintVerificationResponse(new Response("Verified", { headers: { "Set-Cookie": "ep_session=secret; Path=/", "Cache-Control": "public" } }));
  assert.equal(result.headers.get("set-cookie"), null);
  assert.equal(result.headers.get("cache-control"), "no-store");
  assert.equal(result.headers.get("x-robots-tag"), "noindex, nofollow, noarchive");
});
