import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
test("public branding is consistent with image failure fallback", () => {
  const mark = read("src/components/mail-wordmark.tsx");
  assert.match(mark, /By Shah Dhairya/);
  assert.match(mark, /onError=\{\(\) => setFailed\(iconUrl\)\}/);
  for (const path of ["src/components/public-header.tsx", "src/components/site-footer.tsx", "src/components/auth/sign-in-shell.tsx"]) assert.match(read(path), /<MailWordmark/);
});
test("home and sign-in keep navigation and authentication contracts", () => {
  const page = read("src/app/page.tsx");
  const login = read("src/app/(auth)/login/login-client.tsx");
  assert.match(page, /Email that feels/);
  assert.match(page, /<HomeHeroActions\s*\/>/);
  assert.match(page, /redirect\("\/inbox"\)/);
  assert.doesNotMatch(page + login, /home\.createAccount|href="\/register"|New to Mail/);
  assert.match(login, /onSubmit=\{onSubmit\}/);
  assert.match(login, /<TurnstileField resetSignal=\{turnstileReset\}/);
  assert.match(login, /onClick=\{\(\) => void onPasskey\(\)\}/);
});
