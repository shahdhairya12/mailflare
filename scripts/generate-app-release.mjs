import { writeFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
const release = randomUUID();
writeFileSync(new URL("../src/lib/pwa/build-release.ts", import.meta.url), "// Generated at build time.\nexport const APP_BUILD_RELEASE: string = " + JSON.stringify(release) + ";\n");
writeFileSync(new URL("../public/mail-app-version.json", import.meta.url), JSON.stringify({ release }) + "\n");
