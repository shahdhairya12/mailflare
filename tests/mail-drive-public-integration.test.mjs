import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import test, { after } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const directory = mkdtempSync(join(root, "node_modules", "mail-drive-public-test-"));
after(() => rmSync(directory, { recursive: true, force: true }));
await build({
  stdin: { contents: `
    export { SqliteDatabase } from "./server/runtime/sqlite-database.ts";
    export { applyMigrations } from "./server/runtime/migrate.ts";
    export { createSession, hashSessionToken } from "./src/lib/auth/session.ts";
    export { GET as publicGet, PATCH as guestRename, POST as guestFolder, PUT as guestUpload } from "./src/app/api/drive/public/[token]/route.ts";
    export { POST as sharePost, DELETE as shareDelete } from "./src/app/api/drive/items/[id]/shares/route.ts";
    export { POST as setLink } from "./src/app/api/drive/items/[id]/link/route.ts";
    export { exportVisibleContacts, sortContacts } from "./src/components/contacts/contacts-view-utils.ts";
  `, resolveDir: root, sourcefile: "mail-drive-public-entry.ts" },
  outfile: join(directory, "entry.mjs"), bundle: true, platform: "node", format: "esm", target: "node24",
  tsconfig: join(root, "tsconfig.json"), packages: "external",
  alias: { "next/headers": "next/headers.js", "next/server": "next/server.js", "cloudflare:workers": "./server/runtime/cloudflare-workers.ts" },
  logLevel: "silent",
});
const { SqliteDatabase, applyMigrations, createSession, hashSessionToken, publicGet, guestRename, guestFolder, guestUpload, sharePost, shareDelete, setLink, exportVisibleContacts, sortContacts } = await import(pathToFileURL(join(directory, "entry.mjs")).href);

async function fixture(t) {
  const database = new SqliteDatabase(":memory:");
  t.after(() => database.db.close());
  await applyMigrations(database, join(root, "drizzle/migrations"));
  const sql = database.db;
  sql.exec(`INSERT INTO users (id,email,password_hash,name,role,created_at) VALUES ('owner','owner@test.example','hash','Owner','user',1),('other','other@test.example','hash','Other','user',1)`);
  const insert = sql.prepare("INSERT INTO drive_items (id,owner_id,parent_id,kind,name,r2_key,size,content_type,link_token,upload_id,trashed_at,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)");
  const add = (id, owner, parent, kind, token=null, uploading=null, trash=null) => insert.run(id, owner, parent, kind, id, kind === "file" ? "drive/" + owner + "/" + id : null, kind === "file" ? 5 : 0, "text/plain", token, uploading, trash, 1, 1);
  add("root","owner",null,"folder","shared-root");
  add("file","owner","root","file");
  add("outside","owner",null,"file");
  add("foreign","other","root","file");
  add("unfinished","owner","root","file",null,"uploading");
  add("trashed","owner","root","file",null,null,1);
  const env = { DB: database, MAILFLARE_RUNTIME: "node", BUCKET: { async get(key, opts) {
    if (key !== "drive/owner/file") return null;
    const bytes = new TextEncoder().encode("hello");
    const range = opts?.range;
    return { body: range ? bytes.slice(range.offset, range.offset + range.length) : bytes };
  } } };
  globalThis.__mailflareNodeEnv = env;
  t.after(() => { delete globalThis.__mailflareNodeEnv; });
  const ownerSession = await createSession(env,"owner");
  const otherSession = await createSession(env,"other");
  const get = (token, query="", headers={}) => publicGet(new Request("https://mail.test/api/drive/public/"+token+query,{headers}),{params:Promise.resolve({token})});
  const toggle = (session, enabled) => setLink(new Request("https://mail.test/api/drive/items/root/link",{method:"POST",headers:{Authorization:"Bearer "+session,"Content-Type":"application/json",Origin:"https://mail.test"},body:JSON.stringify({enabled})}),{params:Promise.resolve({id:"root"})});
  return { sql, get, toggle, ownerSession, otherSession, env };
}

test("anonymous link opens, lists only allowed children, and streams downloads and byte ranges", async t => {
  const f = await fixture(t);
  const res = await f.get("shared-root");
  assert.equal(res.status, 200);
  assert.match(res.headers.get("cache-control"), /no-store/);
  assert.deepEqual((await res.json()).items.map(x=>x.id), ["file"]);
  const file = await f.get("shared-root","?item=file&download=1");
  assert.equal(file.status,200);
  assert.match(file.headers.get("content-disposition"), /attachment/);
  assert.equal(await file.text(),"hello");
  const range = await f.get("shared-root","?item=file&content=1",{Range:"bytes=1-3"});
  assert.equal(range.status,206);
  assert.equal(await range.text(),"ell");
  for (const id of ["outside","foreign","unfinished","trashed"]) assert.equal((await f.get("shared-root","?item="+id+"&download=1")).status,404);
});

test("only owner controls links; revocation and disabled owners block anonymous access", async t => {
  const f = await fixture(t);
  assert.equal((await f.toggle(f.otherSession,false)).status,404);
  assert.equal((await f.toggle(f.ownerSession,"false")).status,400);
  assert.equal((await f.toggle(f.ownerSession,false)).status,200);
  assert.equal((await f.get("shared-root")).status,404);
  const enabled = await f.toggle(f.ownerSession,true);
  assert.equal(enabled.status,200);
  const {linkToken} = await enabled.json();
  assert.ok(linkToken);
  assert.notEqual(linkToken,"shared-root");
  assert.equal((await f.get(linkToken)).status,200);
  f.sql.exec("UPDATE users SET drive_enabled=0 WHERE id='owner'");
  assert.equal((await f.get(linkToken)).status,404);
});

test("contacts sort without mutating input and vCard escapes injected line breaks", () => {
  const contacts = [{displayName:"Zed",email:"z@test.example",lastSeenAt:"2026-01-01"},{displayName:"Alice\nBEGIN:VCARD",email:"a@test.example",lastSeenAt:"2025-01-01"}];
  assert.equal(sortContacts(contacts,"name")[0].email,"a@test.example");
  assert.equal(sortContacts(contacts,"recent")[0].email,"z@test.example");
  assert.equal(contacts[0].email,"z@test.example");
  const vcard = exportVisibleContacts(contacts);
  assert.equal(vcard.split("\r\n").filter(line=>line==="BEGIN:VCARD").length,2);
  assert.match(vcard,/Alice\\nBEGIN:VCARD/);
});

test("external guest capabilities are scoped, expire, enforce roles and can be revoked", async t => {
  const f = await fixture(t);
  const token = "g_" + "A".repeat(42);
  const now = Math.floor(Date.now()/1000);
  f.sql.prepare("INSERT INTO drive_guest_shares (id,item_id,email,role,token_hash,expires_at,created_at) VALUES (?,?,?,?,?,?,?)").run("guest","root","guest@gmail.com","view",await hashSessionToken(token),now+3600,now);
  const mutate = (handler, tok, item, name, origin="https://mail.test") => handler(new Request("https://mail.test/api/drive/public/"+tok+"?item="+item,{method:handler===guestRename?"PATCH":"POST",headers:{Origin:origin,"Content-Type":"application/json"},body:JSON.stringify({name})}),{params:Promise.resolve({token:tok})});
  assert.equal((await f.get(token)).status,200);
  assert.equal((await (await f.get(token)).json()).role,"view");
  assert.equal((await f.get(token,"?item=outside")).status,404);
  assert.equal((await f.get(token,"?item=foreign")).status,404);
  assert.equal((await mutate(guestRename,token,"file","renamed")).status,403);
  f.sql.exec("UPDATE drive_guest_shares SET role='edit'");
  assert.equal((await mutate(guestRename,token,"file","renamed")).status,200);
  assert.equal((await (await f.get(token,"?item=file")).json()).item.name,"renamed");
  assert.equal((await mutate(guestRename,token,"outside","bad")).status,404);
  assert.equal((await mutate(guestRename,token,"file","bad","https://evil.test")).status,403);
  assert.equal((await mutate(guestFolder,token,"root","New folder")).status,201);
  assert.equal((await mutate(guestRename,"shared-root","file","bad")).status,404);
  f.sql.exec("UPDATE drive_guest_shares SET expires_at=1");
  assert.equal((await f.get(token)).status,404);
  f.sql.exec("UPDATE drive_guest_shares SET expires_at="+(now+3600));
  const remove = session => shareDelete(new Request("https://mail.test/api/drive/items/root/shares?shareId=guest",{method:"DELETE",headers:{Authorization:"Bearer "+session,Origin:"https://mail.test"}}),{params:Promise.resolve({id:"root"})});
  assert.equal((await remove(f.otherSession)).status,404);
  assert.equal((await remove(f.ownerSession)).status,200);
  assert.equal((await f.get(token)).status,404);
});
test("external address is accepted but no invitation is granted without outbound mailbox", async t => {
  const f = await fixture(t);
  const share = (email,role) => sharePost(new Request("https://mail.test/api/drive/items/root/shares",{method:"POST",headers:{Authorization:"Bearer "+f.ownerSession,Origin:"https://mail.test","Content-Type":"application/json"},body:JSON.stringify({email,role})}),{params:Promise.resolve({id:"root"})});
  assert.equal((await share("invalid","view")).status,400);
  assert.equal((await share("guest@gmail.com","owner")).status,400);
  assert.equal((await share("guest@gmail.com","edit")).status,409);
  assert.equal(f.sql.prepare("SELECT count(*) AS n FROM drive_guest_shares").get().n,0);
});

test("invitation uses the actual outbound pipeline, rotates on role change and restores on failed resend", async t => {
  const f = await fixture(t);
  f.sql.exec("INSERT INTO domains (id,user_id,hostname,zone_id,status,sending_provider,created_at) VALUES ('dom','owner','test.example','zone','active','cloudflare',1); INSERT INTO mailboxes (id,user_id,domain_id,local_part,created_at) VALUES ('box','owner','dom','owner',1)");
  const sent = [];
  let fail = false;
  f.env.EMAIL = { async send(message) { if (fail) throw new Error("provider failed"); sent.push(message); return { messageId: "<invitation"+sent.length+"@test.example>" }; } };
  const share = async (email,role) => {
    const res = await sharePost(new Request("https://mail.test/api/drive/items/root/shares",{method:"POST",headers:{Authorization:"Bearer "+f.ownerSession,Origin:"https://mail.test","Content-Type":"application/json"},body:JSON.stringify({email,role})}),{params:Promise.resolve({id:"root"})});
    assert.equal(res.status,200);
    return res.json();
  };
  const recipient = "guest@gmail.com";
  const first = await share(recipient,"view");
  assert.equal(first.notification,"sent",JSON.stringify(first));
  assert.equal(first.shares[0].email,recipient);
  assert.equal(first.shares[0].userId,null);
  assert.ok(sent[0].to.includes(recipient));
  const oldToken = sent[0].text.match(/\/d\/(g_[\w-]+)/)[1];
  assert.equal((await (await f.get(oldToken)).json()).role,"view");
  assert.notEqual(f.sql.prepare("SELECT token_hash FROM drive_guest_shares").get().token_hash,oldToken);
  const second = await share(recipient,"edit");
  assert.equal(second.notification,"sent",JSON.stringify(second));
  assert.equal(second.shares.length,1);
  const newToken = sent[1].text.match(/\/d\/(g_[\w-]+)/)[1];
  assert.notEqual(oldToken,newToken);
  assert.equal((await f.get(oldToken)).status,404);
  assert.equal((await (await f.get(newToken)).json()).role,"edit");
  fail = true;
  const failed = await share(recipient,"view");
  assert.equal(failed.notification,"failed");
  assert.equal((await (await f.get(newToken)).json()).role,"edit");
  const other = await share("other@test.example","view");
  assert.equal(other.shares.find(x=>x.email==="other@test.example").userId,"other");
});
test("guest uploads are scoped to editor folders, bounded and persisted", async t => {
  const f = await fixture(t);
  const token = "g_" + "B".repeat(42);
  const now = Math.floor(Date.now()/1000);
  f.sql.prepare("INSERT INTO drive_guest_shares (id,item_id,email,role,token_hash,expires_at,created_at) VALUES (?,?,?,?,?,?,?)").run("guest","root","guest@outlook.com","edit",await hashSessionToken(token),now+3600,now);
  const objects = new Map();
  f.env.BUCKET.put = async (key, bytes) => objects.set(key, bytes);
  const upload = (item,size,body) => guestUpload(new Request("https://mail.test/api/drive/public/"+token+"?item="+item+"&name=test.txt&size="+size,{method:"PUT",headers:{Origin:"https://mail.test","Content-Type":"text/plain"},body}),{params:Promise.resolve({token})});
  assert.equal((await upload("outside",5,"hello")).status,404);
  assert.equal((await upload("root",10485761,"hello")).status,413);
  assert.equal((await upload("root",6,"hello")).status,400);
  const result = await upload("root",5,"hello");
  assert.equal(result.status,201);
  const {id} = await result.json();
  assert.equal(new TextDecoder().decode(objects.get("drive/owner/"+id)),"hello");
  const listing = await (await f.get(token)).json();
  assert.ok(listing.items.some(x=>x.id===id && x.name==="test.txt" && x.size===5));
  f.sql.exec("UPDATE drive_guest_shares SET role='view'");
  assert.equal((await upload("root",5,"hello")).status,403);
});
