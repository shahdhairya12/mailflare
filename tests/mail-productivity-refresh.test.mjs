import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
test("shared Drive can load anonymously, retries failures, and avoids cached metadata", () => {
  const page = read("src/app/d/[token]/page.tsx");
  assert.match(page, /credentials: "omit"/);
  assert.match(page, /cache: "no-store"/);
  assert.match(page, /response.status === 404/);
  assert.match(page, /Try again/);
  assert.match(read("src/app/api/drive/public/[token]/route.ts"), /private, no-store/);
});
test("public tokens remain scoped and cannot expose unfinished uploads", () => {
  const access = read("src/lib/drive/access.ts");
  assert.match(access, /root\.uploadId/);
  assert.match(access, /item\.ownerId !== root\.ownerId/);
  assert.match(access, /item\.uploadId/);
  assert.match(access, /!owner\.driveEnabled/);
  assert.match(access, /!chain\.some\(\(entry\) => entry\.id === root\.id\)/);
});
