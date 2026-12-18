import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { fileURLToPath } from "node:url";

const bundle = await build({
  entryPoints: [fileURLToPath(new URL("../src/components/admin-update-card-utils.ts", import.meta.url))],
  bundle: true, write: false, format: "esm", platform: "node",
  plugins: [{name: "mock-auth-client", setup(builder) {
    builder.onResolve({filter: /^@\/lib\/auth\/client$/}, () => ({path:"auth",namespace:"mock"}));
    builder.onLoad({filter: /.*/, namespace:"mock"}, () => ({contents: "export const authFetch = (...args) => globalThis.__adminUpdateFetch(...args);",loader:"js"}));
  }}],
});
const api = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));

test("all five update and migration requests use the authenticated client", async () => {
  const calls = [];
  globalThis.__adminUpdateFetch = async (path, options) => {
    calls.push([path,options]);
    return Response.json({ok:true, ready:true, pending:[], unknown:[]});
  };
  try {
    await api.getApplicationUpdateStatus();
    await api.getMigrationStatus();
    await api.triggerApplicationUpdate();
    await api.applyDatabaseMigrations();
    await api.saveUpdateSettings({autoUpdate:false,channel:"release"});
    assert.deepEqual(calls.map(([path,options])=>[path,options.method??"GET"]), [
      ["/api/admin/update","GET"],["/api/admin/migrations","GET"],
      ["/api/admin/update","POST"],["/api/admin/migrations","POST"],["/api/admin/update","PATCH"]
    ]);
    assert.ok(calls.every(([,options])=>options.redirectOnUnauthorized===false));
    assert.equal(calls[0][1].cache,"no-store");
    assert.equal(calls[1][1].cache,"no-store");
    assert.deepEqual(JSON.parse(calls[4][1].body),{autoUpdate:false,channel:"release"});
  } finally {delete globalThis.__adminUpdateFetch;}
});

test("authorization failures are not treated as successful operations", async () => {
  try {
    globalThis.__adminUpdateFetch = async ()=>Response.json({error:"Unauthorized"},{status:401});
    await assert.rejects(api.getApplicationUpdateStatus(), /Sign in again/);
    await assert.rejects(api.getMigrationStatus(), /Sign in again/);
    await assert.rejects(api.triggerApplicationUpdate(), /Sign in again/);
    await assert.rejects(api.applyDatabaseMigrations(), /Sign in again/);
    await assert.rejects(api.saveUpdateSettings({autoUpdate:false}), /Sign in again/);
    globalThis.__adminUpdateFetch = async ()=>Response.json({error:"Forbidden"},{status:403});
    await assert.rejects(api.getApplicationUpdateStatus(), /primary administrator/);
    globalThis.__adminUpdateFetch = async ()=>Response.json({error:"Invalid origin"},{status:403});
    await assert.rejects(api.triggerApplicationUpdate(), /Invalid origin/);
  } finally {delete globalThis.__adminUpdateFetch;}
});
