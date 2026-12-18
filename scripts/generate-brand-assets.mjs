import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

// Sharp is supplied by the existing Next.js installation and used by the PWA tests.
const sharp = createRequire(import.meta.url)("sharp");
const root = new URL("../public/", import.meta.url);
const path = name => fileURLToPath(new URL(name, root));
const source = readFileSync(path("mail-brand-wordmark.webp"));
const metadata = await sharp(source).metadata();
if (metadata.width !== 384 || metadata.height !== 165) throw new Error("Unexpected approved brand artwork dimensions");
// The artwork has a symbol on the left and live wordmark text on the right.
const mark = await sharp(source).extract({ left: 0, top: 0, width: 197, height: 165 }).png().toBuffer();
const pale = "#f2f3fc";
async function square(size, inner = Math.round(size * 0.90), background = pale) {
  const art = await sharp(mark).resize(inner, inner, {fit:"contain",background}).png().toBuffer();
  const edge = Math.floor((size-inner)/2);
  return sharp({create:{width:size,height:size,channels:3,background}}).composite([{input:art,left:edge,top:edge}]).png().toBuffer();
}
for (const [name,size] of [["icon-48.png",48],["icon-96.png",96],["icon-192.png",192],["icon-512.png",512],["apple-touch-icon.png",180]]) writeFileSync(path(name), await square(size));
// Keep the complete logo rectangle within Android's 80% circular safe zone.
const safe = await sharp(mark).resize(300,250,{fit:"contain",background:"#ffffff"}).png().toBuffer();
await sharp({create:{width:512,height:512,channels:3,background:"#ffffff"}}).composite([{input:safe,left:106,top:131}]).png().toFile(path("icon-maskable-512.png"));
await sharp(await square(192)).webp({quality:90}).toFile(path("mail-brand-icon.webp"));
await sharp(await square(512)).webp({quality:90}).toFile(path("mail-brand-artwork.webp"));
// A PNG-backed ICO is accepted by modern browsers; separate 16, 32 and 48px entries.
const sizes=[16,32,48];
const icons=await Promise.all(sizes.map(size=>square(size)));
const directory=Buffer.alloc(6+16*sizes.length);directory.writeUInt16LE(1,2);directory.writeUInt16LE(sizes.length,4);
let offset=directory.length;
for (const [i,size] of sizes.entries()) { const at=6+i*16; directory[at]=size;directory[at+1]=size;directory.writeUInt16LE(1,at+4);directory.writeUInt16LE(32,at+6);directory.writeUInt32LE(icons[i].length,at+8);directory.writeUInt32LE(offset,at+12);offset+=icons[i].length; }
writeFileSync(path("favicon.ico"), Buffer.concat([directory,...icons]));
// Inline the mark into the offline page: cached navigation must never need another network request.
const offline=readFileSync(path("offline.html"),"utf8");
if (!offline.includes('id="offline-brand-icon"')) throw new Error("Offline branding placeholder missing");
writeFileSync(path("offline.html"),offline.replace(/(id="offline-brand-icon" src=")[^"]+("[^>]*>)/,(_,before,after)=>before+"data:image/png;base64,"+icons[2].toString("base64")+after));
console.log("Generated approved Mail branding assets.");
