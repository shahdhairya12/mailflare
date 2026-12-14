import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { transform } from "esbuild";
const pages = ["api-keys", "general", "agent", "accounts", "activity", "backups", "branding", "licenses"];
for (const page of pages) {
  test(`${page}: redesigned workspace compiles as TSX`, async () => {
    const source = readFileSync(new URL(`../src/app/(admin)/${page}/page.tsx`, import.meta.url), "utf8");
    assert.ok(source.includes(`data-admin-workspace="${page}"`));
    assert.ok(source.includes("from-accent-tint via-surface to-surface"));
    await transform(source, {loader:"tsx"});
  });
}
test("account filter resets the selected IDs", () => {
  const source = readFileSync(new URL("../src/app/(admin)/accounts/page.tsx", import.meta.url), "utf8");
  assert.ok(source.includes("setSearch(e.target.value);setSelected(new Set());"));
  assert.ok(source.includes("setAccountFilter(e.target.value);setSelected(new Set());"));
});
