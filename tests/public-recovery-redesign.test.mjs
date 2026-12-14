import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {transform} from "esbuild";
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
test("public and recovery layouts compile and preserve their authentication forms",async()=>{
 for(const path of ["src/app/page.tsx","src/app/home-mail-orbit.tsx","src/components/auth/sign-in-shell.tsx","src/app/(auth)/login/login-client.tsx","src/app/(auth)/forgot-password/forgot-password-client.tsx","src/app/(auth)/reset-password/reset-password-client.tsx"])await transform(read(path),{loader:"tsx"});
 const forgot=read("src/app/(auth)/forgot-password/forgot-password-client.tsx");
 assert.match(forgot,/requestPasswordReset\(new FormData\(event.currentTarget\)\)/);
 assert.match(forgot,/<TurnstileField resetSignal=\{turnstileReset\}/);
 const reset=read("src/app/(auth)/reset-password/reset-password-client.tsx");
 assert.match(reset,/confirmPasswordReset\(token, password\)/);
 assert.match(reset,/password.length < 8/);
 assert.match(reset,/password !== confirm/);
 assert.match(reset,/\/forgot-password/);
});
