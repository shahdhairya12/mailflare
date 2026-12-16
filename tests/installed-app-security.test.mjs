import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { build, transform } from "esbuild";

test("Mail PIN is salted, derived, and verified with persistent retry throttling", async () => {
	const dir = mkdtempSync(join(tmpdir(), "mail-app-lock-"));
	const store = new Map();
	const previous = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
	Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: k=>store.get(k)??null, setItem:(k,v)=>store.set(k,String(v)), removeItem:k=>store.delete(k) } });
	try {
		const outfile = join(dir, "prefs.mjs");
		await build({entryPoints:["src/lib/pwa/app-preferences.ts"], outfile, bundle:true, platform:"node",format:"esm", logLevel:"silent"});
		const p = await import(pathToFileURL(outfile).href);
		await assert.rejects(p.createAppPin("1234"), /6–12/);
		const first = await p.createAppPin("123456");
		const second = await p.createAppPin("123456");
		assert.notEqual(first.pinSalt, second.pinSalt);
		assert.notEqual(first.pinHash, second.pinHash);
		assert.equal(first.pinHash.length,64);
		await p.verifyAppPin("123456",first);
		for(let i=0;i<5;i++) await assert.rejects(p.verifyAppPin("000000",first), /Incorrect/);
		await assert.rejects(p.verifyAppPin("123456",first), /Too many attempts/);
		p.clearAppPinAttempts();
		await p.verifyAppPin("123456",first);
	} finally {
		if(previous) Object.defineProperty(globalThis,"localStorage",previous); else delete globalThis.localStorage;
		rmSync(dir,{recursive:true,force:true});
	}
});

test("installed runtime uses separate local lock, verified account action and notification privacy", async () => {
	const read = path => readFileSync(path,"utf8");
	const runtime=read("src/components/installed-app-runtime.tsx");
	assert.match(runtime,/installed \? <AppFrame>/);
	assert.match(runtime,/if \(gate\) return <LockScreen/);
	assert.match(runtime,/stepUpWithPasskey\("app.unlock"\)/);
	assert.match(runtime,/stepUpWithPassword\(password, code.trim\(\) \|\| undefined, "app.unlock"\)/);
	assert.match(runtime,/visibilitychange/);
	assert.match(read("src/lib/validators.ts"),/"app.unlock"/);
	assert.match(read("public/sw.js"),/mail-device-preferences-v1/);
	assert.match(read("src/components/providers.tsx"),/<InstalledAppRuntime>/);
	await transform(runtime,{loader:"tsx"});
});
