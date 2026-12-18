import test from "node:test";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {fileURLToPath} from "node:url";
const compiled=await build({entryPoints:[fileURLToPath(new URL("../src/lib/update/managed-build.ts",import.meta.url))],bundle:true,write:false,format:"esm",platform:"node"});
const {getManagedBuildStatus}=await import("data:text/javascript;base64,"+Buffer.from(compiled.outputFiles[0].text).toString("base64"));
const sha="a".repeat(40), other="b".repeat(40);
test("managed status compares actual deployed and latest own-repository commits",async()=>{
 const result=await getManagedBuildStatus("0.5.7",sha,async(url,init)=>{assert.equal(url,"https://api.github.com/repos/shahdhairya12/mailflare/commits/main");assert.equal(new Headers(init.headers).has("Authorization"),false);return Response.json({sha});});
 assert.equal(result.deploymentState,"current");assert.equal(result.configured,false);
 const different=await getManagedBuildStatus("0.5.7",sha,async()=>Response.json({sha:other}));assert.equal(different.deploymentState,"different");assert.equal(different.latestCommit,other);
});
test("missing GitHub data is not represented as an up-to-date deployment",async()=>{
 for(const request of [async()=>Response.json({message:"Not Found"},{status:404}),async()=>Response.json({sha:"invalid"}),async()=>{throw Error("network");}]){
 const result=await getManagedBuildStatus("0.5.7",sha,request);assert.equal(result.deploymentState,"unknown");assert.ok(result.statusMessage);
 }
 const result=await getManagedBuildStatus("0.5.7","",async()=>Response.json({sha}));assert.equal(result.deploymentState,"unknown");assert.equal(result.latestCommit,sha);
});
