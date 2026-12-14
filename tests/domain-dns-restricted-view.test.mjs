import assert from "node:assert/strict";
import test,{after} from "node:test";
import {mkdtempSync,rmSync} from "node:fs";
import {dirname,join} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {build} from "esbuild";
const root=join(dirname(fileURLToPath(import.meta.url)),".."),out=mkdtempSync(join(root,"tests",".tmp-dns-restricted-"));
after(()=>{rmSync(out,{recursive:true,force:true});delete globalThis.__dnsRestrictedFixture;});
const mocks={
 "@/lib/domains/service":'import {CloudflareApiError} from "@/lib/cloudflare-api-error"; export async function getDomainDns(){const f=globalThis.__dnsRestrictedFixture;if(f.status)throw new CloudflareApiError("API failure",f.status,"/zones/test/email/routing/dns",[]);return {routing:{records:[],missing:[]},sending:[],sendingEnabled:true};}',
 "@/lib/domains/dns-audit":'export async function auditDomainDns(host,view){globalThis.__dnsRestrictedFixture.auditInput=view;return Object.fromEntries(["mx","spf","dkim","dmarc"].map(record=>[record,{record,label:record,name:host,status:"ok",found:["public DNS"]}]));}',
 "@/lib/domains/receiving-dns":'export async function isInboundMxPublished(){return true;}'
};
await build({entryPoints:[join(root,"src/lib/domains/dns-view.ts")],outfile:join(out,"view.mjs"),bundle:true,platform:"node",format:"esm",packages:"external",tsconfig:join(root,"tsconfig.json"),logLevel:"silent",plugins:[{name:"dns-fixtures",setup(b){b.onResolve({filter:/^@\/lib\//},args=>args.path in mocks?{path:args.path,namespace:"mock"}:undefined);b.onLoad({filter:/.*/,namespace:"mock"},args=>({contents:mocks[args.path],loader:"js",resolveDir:root}));}}]});
const {getDomainDnsView,summariseDomainDns}=await import(pathToFileURL(join(out,"view.mjs")).href);
const domain={id:"test",hostname:"example.test",zoneId:"z",receivingProvider:"cloudflare",sendingProvider:"cloudflare",sendingEnabled:true,routingEnabled:true,sendingSubdomainTag:"sub"};
test("403 returns independent DNS checks without falsely confirming management status or caching the partial view",async()=>{
 const writes=[];const env={BUCKET:{get:async()=>null,put:async(...args)=>writes.push(args)}};
 globalThis.__dnsRestrictedFixture={status:403};
 const view=await getDomainDnsView(env,domain);
 assert.equal(view.managementRestricted,true);assert.equal(view.audit.mx.status,"ok");assert.equal(view.dkimSelector,"cf-bounce");assert.equal(writes.length,0);
 const summary=await summariseDomainDns(env,domain);assert.equal(summary.summary.sending.configured,false);assert.equal(summary.summary.routing.configured,false);assert.equal(writes.length,0);
 globalThis.__dnsRestrictedFixture.status=0;
 assert.equal((await getDomainDnsView(env,domain)).managementRestricted,undefined);assert.equal(writes.length,1);
});
test("non-permission failures still propagate",async()=>{
 globalThis.__dnsRestrictedFixture={status:500};
 await assert.rejects(getDomainDnsView({BUCKET:{}},domain),/API failure/);
});
