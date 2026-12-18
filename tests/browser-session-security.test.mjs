import assert from "node:assert/strict";
import {readFileSync,mkdtempSync,rmSync} from "node:fs";
import {dirname,join} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {createHash} from "node:crypto";
import test,{after} from "node:test";
import {build} from "esbuild";
const root=join(dirname(fileURLToPath(import.meta.url)),".."),out=mkdtempSync(join(root,"tests",".tmp-session-security-"));
after(()=>{rmSync(out,{recursive:true,force:true});delete globalThis.__sessionTest;});
const mocks={
 "@/lib/cloudflare":"export function getEnv(){return globalThis.__sessionTest.env;}",
 "@/lib/auth/cookies":"export async function getCurrentUser(){return globalThis.__sessionTest.user;}",
};
await build({entryPoints:{route:join(root,"src/app/api/settings/sessions/route.ts"),database:join(root,"server/runtime/sqlite-database.ts"),migrate:join(root,"server/runtime/migrate.ts")},outdir:out,outExtension:{".js":".mjs"},bundle:true,platform:"node",format:"esm",packages:"external",tsconfig:join(root,"tsconfig.json"),logLevel:"silent",plugins:[{name:"session-fixtures",setup(b){b.onResolve({filter:/^next\/server$/},()=>({path:"next/server.js",external:true}));b.onResolve({filter:/^@\/lib\//},args=>args.path in mocks?{path:args.path,namespace:"mock"}:undefined);b.onLoad({filter:/.*/,namespace:"mock"},args=>({contents:mocks[args.path],loader:"js"}));}}]});
const {GET,DELETE}=await import(pathToFileURL(join(out,"route.mjs")).href);
const {SqliteDatabase}=await import(pathToFileURL(join(out,"database.mjs")).href);
const {applyMigrations}=await import(pathToFileURL(join(out,"migrate.mjs")).href);
test("browser session API never exposes hashes or another user's sessions and cannot revoke the current session",async t=>{
 const database=new SqliteDatabase(":memory:");t.after(()=>database.db.close());
 await applyMigrations(database,join(root,"drizzle/migrations"));
 database.db.exec("INSERT INTO users(id,email,name,password_hash,role,created_at) VALUES ('owner','owner@example.com','Owner','x','admin',0),('other','other@example.com','Other','x','user',0)");
 const insert=database.db.prepare("INSERT INTO sessions(id,user_id,token_hash,expires_at,created_at) VALUES (?,?,?,?,?)");
 for(const [id,owner,token] of [["current","owner","test-current"],["second","owner","test-second"],["foreign","other","test-foreign"]])insert.run(id,owner,createHash("sha256").update(token).digest("hex"),Math.floor(Date.now()/1000)+3600,Math.floor(Date.now()/1000));
 globalThis.__sessionTest={env:{DB:database},user:{id:"owner"}};
 const req=(method="GET",id="",origin="https://mail.example")=>new Request("https://mail.example/api/settings/sessions"+(id?"?id="+id:""),{method,headers:{Cookie:"ep_session=test-current",Origin:origin}});
 const result=await GET(req());assert.equal(result.status,200);assert.equal(result.headers.get("cache-control"),"no-store");
 const body=await result.json();assert.deepEqual(body.sessions.map(x=>x.id).sort(),["current","second"]);assert.equal(body.sessions.find(x=>x.id==="current").current,true);assert.ok(body.sessions.every(x=>!("tokenHash" in x)));
 assert.equal((await DELETE(req("DELETE","current"))).status,400);
 assert.equal((await DELETE(req("DELETE","second","https://evil.example"))).status,403);
 await DELETE(req("DELETE","foreign"));
 assert.ok(database.db.prepare("SELECT id FROM sessions WHERE id='foreign'").get());
 assert.equal((await DELETE(req("DELETE","all-other"))).status,200);
 assert.deepEqual(database.db.prepare("SELECT id FROM sessions ORDER BY id").all().map(x=>x.id),["current","foreign"]);
});
