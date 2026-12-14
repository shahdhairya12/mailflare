import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const pages = ["mailboxes", "domains", "deliverability", "routing", "webhooks", "spam-filter"];
for (const page of pages) {
  test(`${page} uses the redesigned administration workspace`, () => {
    const source = readFileSync(new URL(`../src/app/(admin)/${page}/page.tsx`, import.meta.url), "utf8");
    assert.ok(source.includes(`data-admin-workspace="${page}"`));
    assert.ok(source.includes("from-accent-tint via-surface to-surface"));
    assert.ok(source.includes("<AdminWorkspaceOverview"));
  });
}
