import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {transform} from "esbuild";
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
test("public and auth navigation shares branding and preserves compact application footer",async()=>{
 const header=read("src/components/public-header.tsx"),footer=read("src/components/site-footer.tsx");
 assert.match(header,/useBranding\(\)/);
 assert.match(footer,/useBranding\(\)/);
 assert.match(footer,/data-site-footer="compact"/);
 assert.match(footer,/data-site-footer="public"/);
 assert.match(footer,/href="\/forgot-password"/);
 assert.match(footer,/href="\/legal#license"/);
 assert.match(footer,/Built and deployed by/);
 for(const path of ["src/components/public-header.tsx","src/components/site-footer.tsx","src/components/mail-wordmark.tsx","src/components/auth/sign-in-shell.tsx","src/components/auth/auth-shell.tsx"])await transform(read(path),{loader:"tsx"});
 for(const path of ["src/components/auth/sign-in-shell.tsx","src/components/auth/auth-shell.tsx"])assert.match(read(path),/<PublicHeader current="auth"/);
 for(const path of ["src/app/(admin)/layout.tsx","src/app/(dashboard)/layout.tsx","src/app/(drive)/layout.tsx","src/app/(calendar)/layout.tsx"])assert.match(read(path),/<SiteFooter compact\s*\/>/);
});
