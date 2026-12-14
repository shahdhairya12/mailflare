import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";
const {outputFiles}=await build({stdin:{contents:'export {recentDriveFiles,summarizeDriveView} from "./src/app/(drive)/drive-workspace-utils"; export {summarizeContactResults,sortContacts,exportVisibleContacts} from "./src/components/contacts/contacts-view-utils";',resolveDir:process.cwd(),loader:"ts"},bundle:true,format:"esm",platform:"node",write:false});
const {recentDriveFiles,summarizeDriveView,summarizeContactResults,sortContacts,exportVisibleContacts}=await import("data:text/javascript;base64,"+Buffer.from(outputFiles[0].text).toString("base64"));
test("drive summary counts only loaded files and excludes folder sizes",()=>{
 const items=[{kind:"folder",size:1000,shared:true},{kind:"file",size:42,shared:false},{kind:"file",size:58,shared:true}];
 assert.deepEqual(summarizeDriveView(items),{folders:1,files:2,bytes:100,shared:2});
 assert.deepEqual(summarizeDriveView([]),{folders:0,files:0,bytes:0,shared:0});
});
test("contact counts use only loaded records",()=>{
 assert.deepEqual(summarizeContactResults([{blocked:true,lastSeenAt:null},{blocked:false,lastSeenAt:"2026-12-01"},{blocked:true,lastSeenAt:"2026-12-02"}]),{total:3,blocked:2,seen:2});
 assert.deepEqual(summarizeContactResults([]),{total:0,blocked:0,seen:0});
});
test("sorting and export retain filtered contacts without mutating source",()=>{
 const items=[{email:"z@example.test",displayName:"Z",lastSeenAt:"2026-12-02"},{email:"a@example.test",displayName:"A",lastSeenAt:"2026-12-01"}];
 assert.equal(sortContacts(items,"name")[0].email,"a@example.test");
 assert.equal(sortContacts(items,"recent")[0].email,"z@example.test");
 assert.equal(items[0].email,"z@example.test");
 const exported=exportVisibleContacts([items[1]]);
 assert.ok(exported.includes("a@example.test"));
 assert.ok(!exported.includes("z@example.test"));
});

test("recent Drive shortcuts use only non-trashed files and do not mutate listing",()=>{
 const rows=[{id:"a",kind:"file",updatedAt:"2026-12-01",trashedAt:null},{id:"b",kind:"folder",updatedAt:"2026-12-05",trashedAt:null},{id:"c",kind:"file",updatedAt:"2026-12-04",trashedAt:"2026-12-04"},{id:"d",kind:"file",updatedAt:"2026-12-03",trashedAt:null}];
 assert.deepEqual(recentDriveFiles(rows).map(r=>r.id),["d","a"]);
 assert.deepEqual(recentDriveFiles(rows,1).map(r=>r.id),["d"]);
 assert.equal(rows[0].id,"a");
});
