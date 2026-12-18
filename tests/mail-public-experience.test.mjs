import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("public homepage has sign-in only and guarded first-run setup remains available", () => {
  for (const path of ["src/app/page.tsx", "src/app/utils.ts", "src/app/home-hero-actions.tsx", "src/components/public-header.tsx", "src/components/site-footer.tsx"]) {
    assert.doesNotMatch(read(path), /href[=:]\s*["']\/register["']|home\.createAccount|Create [Aa]ccount/);
  }
  assert.match(read("src/app/home-hero-actions.tsx"), /hasUser \? "\/inbox" : "\/login"/);
  const register = read("src/app/(auth)/register/page.tsx");
  assert.match(register, /hasAdminAccount\(getEnv\(\)\)\.catch\(\(\) => null\)/);
  assert.match(register, /if \(configured === false\) redirect\("\/setup"\)/);
  assert.match(register, /Public self-registration is not enabled/);
});
test("legal center is public and reachable without direct source link in footer", () => {
  const footer = read("src/components/site-footer.tsx");
  const legal = read("src/app/legal/page.tsx");
  assert.match(footer, /href="\/legal"/);
  assert.doesNotMatch(footer, /github\.com/);
  assert.match(legal, /github\.com\/shahdhairya12\/mailflare/);
  assert.match(legal, /Privacy and data handling/);
});
test("homepage preserves existing session routing and removes sample inbox", () => {
  const page = read("src/app/page.tsx");
  assert.match(page, /if \(sessionUser && !sessionUser.disabled\) redirect\("\/inbox"\)/);
  assert.match(page, /id="how-it-works"/);
  assert.match(page, /id="faq"/);
  assert.doesNotMatch(page, /home\.mockPriority|HomeWorkspacePreview|sampleMessages/);
});
