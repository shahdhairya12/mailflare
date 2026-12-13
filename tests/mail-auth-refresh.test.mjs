import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
test("authentication refresh preserves credential fields, passkeys, MFA and Turnstile", () => {
  const login = read("src/app/(auth)/login/login-client.tsx");
  assert.match(login, /name="email"[^>]*autoComplete="username webauthn"/);
  assert.match(login, /name="password"[^>]*autoComplete="current-password"/);
  assert.match(login, /onSubmit=\{onSubmit\}/);
  assert.match(login, /submitLogin\(new FormData\(e.currentTarget\)\)/);
  assert.match(login, /submitMfaCode\(/);
  assert.match(login, /submitPasskeyLogin\(/);
  assert.match(login, /<TurnstileField resetSignal=\{turnstileReset\}/);
  assert.match(login, /aria-pressed=\{showPassword\}/);
});
test("shared footer credits the deployer and links to public legal information", () => {
  const footer = read("src/components/site-footer.tsx");
  assert.match(footer, /Built and deployed by/);
  assert.match(footer, /shahdhairyah\.in/);
  assert.match(footer, /href="\/about"/);
  assert.doesNotMatch(footer, /github\.com/);
  const about = read("src/app/about/page.tsx");
  assert.match(about, /github\.com\/shahdhairya12\/mailflare/);
  assert.match(about, /AGPL-3\.0/);
  assert.match(about, /without warranty/);
});
