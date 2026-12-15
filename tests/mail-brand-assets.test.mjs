import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
const sharp = createRequire(import.meta.url)("sharp");
const read=path=>readFileSync(new URL("../"+path,import.meta.url));
test("approved source generates valid favicon, PWA and brand images",async()=>{
 for(const [name,w,h] of [["mail-brand-wordmark.webp",384,165],["mail-brand-icon.webp",192,192],["mail-brand-artwork.webp",512,512],["icon-48.png",48,48],["icon-96.png",96,96],["icon-192.png",192,192],["icon-512.png",512,512],["icon-maskable-512.png",512,512],["apple-touch-icon.png",180,180]]){
 const meta=await sharp(read("public/"+name)).metadata();assert.equal(meta.width,w,name);assert.equal(meta.height,h,name);
 }
 const ico=read("public/favicon.ico");assert.equal(ico.readUInt16LE(2),1);assert.equal(ico.readUInt16LE(4),3);
 assert.match(read("public/offline.html").toString(),/id="offline-brand-icon" src="data:image\/png;base64,/);
});
