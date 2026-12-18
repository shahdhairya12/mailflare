import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { build, transform } from "esbuild";

test("low-data mode respects installed display mode and manual or system preferences", async () => {
	const directory = mkdtempSync(join(tmpdir(),"mail-perf-"));
	const keys = ["window","navigator","document","localStorage"];
	const previous = new Map(keys.map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]));
	let standalone=false, online=true, saveData=false, visibilityState="visible";
	const store=new Map();
	const replace=(key,value)=>Object.defineProperty(globalThis,key,{configurable:true,value});
	try {
		replace("window",{matchMedia:()=>({matches:standalone})});
		replace("navigator",{get onLine(){return online;},get connection(){return {saveData};}});
		replace("document",{get visibilityState(){return visibilityState;}});
		replace("localStorage",{getItem:key=>store.get(key)??null});
		const outfile=join(directory,"prefs.mjs");
		await build({entryPoints:["src/lib/pwa/app-preferences.ts"],outfile,bundle:true,platform:"node",format:"esm",logLevel:"silent"});
		const p=await import(pathToFileURL(outfile).href);
		store.set(p.APP_PREF_KEY,JSON.stringify({lowData:true}));
		assert.equal(p.isLowDataMode(),false);
		assert.equal(p.allowSpeculativeMailRequests(),true);
		standalone=true;
		assert.equal(p.isLowDataMode(),true);
		assert.equal(p.allowSpeculativeMailRequests(),false);
		store.set(p.APP_PREF_KEY,JSON.stringify({lowData:false}));
		assert.equal(p.allowSpeculativeMailRequests(),true);
		saveData=true;
		assert.equal(p.allowSpeculativeMailRequests(),false);
		saveData=false;online=false;
		assert.equal(p.allowSpeculativeMailRequests(),false);
		online=true;visibilityState="hidden";
		assert.equal(p.allowSpeculativeMailRequests(),false);
	} finally {
		for(const [key,descriptor] of previous) if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];
		rmSync(directory,{recursive:true,force:true});
	}
});

test("performance runtime wires offline recovery, update discovery and safe reload controls", async()=>{
	const read=path=>readFileSync(path,"utf8");
	const polling=read("src/hooks/use-message-polling.ts");
	const updater=read("src/components/pwa-service-worker.tsx");
	const runtime=read("src/components/installed-app-runtime.tsx");
	assert.match(polling,/window.addEventListener\("offline", onOffline\)/);
	assert.match(polling,/window.addEventListener\("online", onOnline\)/);
	assert.match(polling,/Math.max\(interval, 120_000\)/);
	assert.match(updater,/checkAppRelease\(\)/);
	assert.match(runtime,/Low-data mode/);
	assert.match(runtime,/Save unsent drafts first/);
	assert.match(read("package.json"),/generate-app-release\.mjs/);
	for(const source of [polling,updater,runtime])await transform(source,{loader:"tsx"});
});
