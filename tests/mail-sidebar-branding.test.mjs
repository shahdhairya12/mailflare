import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
test("sidebar branding no longer displays upstream version credit", () => {
  const footer = read("src/components/sidebar-footer.tsx");
  const drive = read("src/app/(drive)/drive-nav.tsx");
  for (const source of [footer, drive]) assert.doesNotMatch(source, /PoweredBy|navigation\.poweredBy|Mailflare v/);
  assert.match(footer, /onClick=\{openHelpModal\}/);
  assert.match(drive, /drive\.storageUsed/);
  assert.match(read("src/components/site-footer.tsx"), /Built and deployed by/);
  assert.match(read("src/app/legal/page.tsx"), /AGPL-3\.0 license/);
});
