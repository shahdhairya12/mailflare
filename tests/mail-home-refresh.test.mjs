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
test("homepage uses a labelled workspace illustration without real or sample account data", () => {
  const page = read("src/app/page.tsx");
  const orbit = read("src/app/home-mail-orbit.tsx");
  assert.ok(page.indexOf('id="workspace"') < page.indexOf('id="features"'));
  assert.match(page, /<HomeMailOrbit/);
  assert.doesNotMatch(page, /home\.mockPriority|HomeWorkspacePreview|heroMessages|sampleMessages/);
  assert.match(orbit, /Custom domains/);
  assert.match(orbit, /Passkey support/);
  assert.match(orbit, /Shared mailboxes/);
  assert.match(orbit, /Conversations/);
  assert.match(orbit, /Workspace preview/);
  assert.doesNotMatch(orbit, /\bfetch\(|authFetch\(|Priority inbox|Sample messages/);
});
