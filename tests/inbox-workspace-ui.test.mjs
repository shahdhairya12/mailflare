import assert from "node:assert/strict";
import test from "node:test";
import {build} from "esbuild";
const {outputFiles}=await build({entryPoints:["src/components/messages/inbox-workspace-utils.ts"],bundle:true,format:"esm",platform:"node",write:false});
const {senderMonogram,inboxWorkspaceCounts}=await import("data:text/javascript;base64,"+Buffer.from(outputFiles[0].text).toString("base64"));
test("sender initials are derived locally and handle email and Unicode names",()=>{
 assert.equal(senderMonogram("Shah Dhairya"),"SD");
 assert.equal(senderMonogram("alex.morgan@example.test"),"AM");
 assert.equal(senderMonogram("李"),"李");
 assert.equal(senderMonogram("  " ),"?");
});
test("workspace uses server folder counts instead of page size",()=>{
 assert.deepEqual(inboxWorkspaceCounts({inbox:{total:400,unread:76},starred:{total:12,unread:1},scheduled:{total:3,unread:0}},false),{unread:76,starred:12,scheduled:3});
});
test("loading and unavailable counts are not invented",()=>{
 assert.deepEqual(inboxWorkspaceCounts({inbox:{total:5,unread:0}},true),{unread:null,starred:null,scheduled:null});
 assert.deepEqual(inboxWorkspaceCounts({inbox:{total:5,unread:0}},false),{unread:0,starred:null,scheduled:null});
});
