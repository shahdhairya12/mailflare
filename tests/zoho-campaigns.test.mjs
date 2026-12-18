import assert from "node:assert/strict";
import test from "node:test";
import {readFileSync} from "node:fs";
import {transform} from "esbuild";

const source=readFileSync("src/lib/campaigns/zoho.ts","utf8")
  .replace('import { getDatabaseConfig } from "@/db/with-database";','const getDatabaseConfig=()=>({driver:"d1"});')
  .replace('import { isOffWorkers } from "@/lib/runtime";','const isOffWorkers=()=>false;');
const {code}=await transform(source,{loader:"ts",format:"esm"});
const mod=await import("data:text/javascript;base64,"+Buffer.from(code).toString("base64"));
test("Zoho token normalization and fixed regional hosts",async t=>{
  assert.equal(mod.normalizeZohoToken("Zoho-enczapikey abcdef123456"),"abcdef123456");
  assert.throws(()=>mod.normalizeZohoToken("bad token"));
  const input={region:"in",token:"abcdef123456",from:"sender@example.com",to:"attendee@example.net",subject:"Registration",text:"Private pass",html:"<p>Private pass</p>",reference:"recipient-1"};
  const mock=t.mock.method(globalThis,"fetch",async(url,options)=>{
    assert.equal(url,"https://cpaas.zoho.in/v1.1/email");
    assert.equal(options.redirect,"error");
    assert.equal(options.headers.Authorization,"Zoho-enczapikey abcdef123456");
    const data=JSON.parse(options.body);
    assert.deepEqual(data.to,[{email_address:{address:input.to}}]);
    assert.equal(data.client_reference,input.reference);
    assert.equal(data.track_clicks,false);
    return Response.json({request_id:"accepted-reference",data:[{code:"EM_104"}]});
  });
  assert.deepEqual(await mod.sendZohoTransactional(input),{messageId:"accepted-reference"});
  await assert.rejects(()=>mod.sendZohoTransactional({...input,region:"invalid.test"}),/Unsupported/);
  assert.equal(mock.mock.callCount(),1);
});
test("Zoho rejection does not expose credentials or response content",async t=>{
  t.mock.method(globalThis,"fetch",async()=>Response.json({error:{message:"private provider payload"}},{status:401}));
  await assert.rejects(()=>mod.sendZohoTransactional({region:"in",token:"abcdef123456",from:"sender@example.com",to:"attendee@example.net",subject:"Event",text:"pass",html:"pass",reference:"r"}),e=>e.message.includes("rejected the token")&&!e.message.includes("private provider payload"));
});
test("campaign sender records provider choice, never silently falls back",()=>{
  const service=readFileSync("src/lib/campaigns/service.ts","utf8");
  assert.match(service,/INSERT INTO campaign_delivery_providers/);
  assert.match(service,/await assertNoSuppressedRecipients/);
  assert.match(service,/result=await sendZohoTransactional/);
  const route=readFileSync("src/app/api/admin/zoho-campaign/route.ts","utf8");
  assert.match(route,/isPrimaryAdmin/);
  assert.match(route,/hasValidSessionMutationOrigin/);
  assert.match(route,/confirmTest:z.literal\(true\)/);
});
