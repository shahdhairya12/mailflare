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
    export { createSession } from "./src/lib/auth/session.ts";
    export { GET as publicGet } from "./src/app/api/drive/public/[token]/route.ts";
    export { POST as setLink } from "./src/app/api/drive/items/[id]/link/route.ts";
    export { exportVisibleContacts, sortContacts } from "./src/components/contacts/contacts-view-utils.ts";
  `, resolveDir: root, sourcefile: "mail-drive-public-entry.ts" },
  outfile: join(directory, "entry.mjs"), bundle: true, platform: "node", format: "esm", target: "node24",
  tsconfig: join(root, "tsconfig.json"), packages: "external",
  alias: { "next/headers": "next/headers.js", "next/server": "next/server.js", "cloudflare:workers": "./server/runtime/cloudflare-workers.ts" },
  logLevel: "silent",
});
const { SqliteDatabase, applyMigrations, createSession, publicGet, setLink, exportVisibleContacts, sortContacts } = await import(pathToFileURL(join(directory, "entry.mjs")).href);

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
  return { sql, get, toggle, ownerSession, otherSession };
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
