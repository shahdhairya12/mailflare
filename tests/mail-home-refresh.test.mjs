import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("homepage preserves session routing and shared footer", () => {
  const page = read("src/app/page.tsx");
  assert.match(page, /if \(sessionUser && !sessionUser.disabled\) redirect\("\/inbox"\)/);
  assert.match(page, /<HomeAuthProvider initialUser=\{initialUser\}>/);
  assert.match(page, /<HomeHeaderActions\s*\/>/);
  assert.match(page, /<HomeHeroActions\s*\/>/);
  assert.match(page, /safe-area min-h-dvh/);
  assert.match(page, /<SiteFooter\s*\/>/);
});
test("workspace preview is a labeled, local-only interactive example in the hero", () => {
  const page = read("src/app/page.tsx");
  const preview = read("src/app/home-workspace-preview.tsx");
  assert.ok(page.indexOf('id="workspace"') < page.indexOf('id="features"'));
  assert.match(page, /<HomeWorkspacePreview/);
  assert.match(preview, /Sample messages only/);
  assert.match(preview, /onClick=\{\(\) => setSelected\(index\)\}/);
  assert.match(preview, /aria-pressed=\{index === selected\}/);
  assert.doesNotMatch(preview, /\bfetch\(|authFetch\(/);
});
