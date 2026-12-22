import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";

const read=(path)=>readFileSync(path,"utf8");
test("Zoho appears in domain sending selection, never receiving",()=>{
 const types=read("src/app/(admin)/domains/types.d.ts");
 assert.match(types,/export type SendingProvider[^;]*"zoho"/);
 const page=read("src/app/(admin)/domains/page.tsx");
 const receiving=page.slice(page.indexOf('id="receiving-provider"'),page.indexOf('id="sending-provider"'));
 const sending=page.slice(page.indexOf('id="sending-provider"'),page.indexOf('id="sending-provider"')+900);
 assert.doesNotMatch(receiving,/<option value="zoho">/);
 assert.match(sending,/<option value="zoho">/);
 const setup=read("src/app/(admin)/domains/SendingSetupSection.tsx");
 assert.match(setup,/id: "zoho"/);
 assert.match(setup,/<ZohoSendingConfig/);
});
test("Zoho is a domain-level provider and incoming routing is unaffected",()=>{
 assert.match(read("src/app/api/domains/[id]/sending/route.ts"),/"zoho"/);
 assert.match(read("src/lib/email/outbound-provider.ts"),/if \(domain.provider === "zoho"\)/);
 assert.match(read("src/lib/email/outbound-provider.ts"),/return sendZohoTransactional/);
 assert.match(read("src/lib/email/attachment-limits.ts"),/provider === "zoho"/);
 const schema=read("src/db/schema/index.ts");
 assert.match(schema,/sendingProvider: text\("sending_provider"[^\n]*"zoho"/);
 assert.doesNotMatch(schema,/receivingProvider: text\("receiving_provider"[^\n]*"zoho"/);
});
test("Zoho status only exposes sender readiness and token changes require primary admin",()=>{
 assert.match(read("src/app/api/domains/[id]/sending/route.ts"),/getZohoDomainStatus/);
 const route=read("src/app/api/admin/zoho-campaign/route.ts");
 assert.match(route,/isPrimaryAdmin/);
 assert.match(route,/hasValidSessionMutationOrigin/);
 assert.match(read("src/lib/campaigns/zoho.ts"),/crypto.subtle.encrypt/);
});
