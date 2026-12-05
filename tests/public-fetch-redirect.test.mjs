import assert from "node:assert/strict";
import test from "node:test";
import { publicFetch } from "../src/lib/security/public-fetch.ts";

test("publicFetch never follows unvalidated redirects automatically", async () => {
  const originalFetch = globalThis.fetch;
  const originalGuard = globalThis.__mailflarePublicFetch;
  const seen = [];
  const stub = async (_input, init) => {
    seen.push(init);
    return new Response(null, { status: 302 });
  };
  try {
    globalThis.fetch = stub;
    delete globalThis.__mailflarePublicFetch;
    for (const guarded of [false, true]) {
      if (guarded) globalThis.__mailflarePublicFetch = stub;
      assert.equal((await publicFetch("https://example.com")).status, 302);
      await publicFetch("https://example.com", { method: "POST", redirect: "follow" });
      await publicFetch("https://example.com", { redirect: "error" });
    }
    assert.deepEqual(seen.map((init) => init.redirect), ["manual", "manual", "error", "manual", "manual", "error"]);
    assert.equal(seen[1].method, "POST");
    assert.equal(seen[4].method, "POST");
  } finally {
    globalThis.fetch = originalFetch;
    if (originalGuard === undefined) delete globalThis.__mailflarePublicFetch;
    else globalThis.__mailflarePublicFetch = originalGuard;
  }
});
