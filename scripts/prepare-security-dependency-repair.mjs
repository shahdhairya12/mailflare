// Candidate only: the CI workflow publishes the manifest and lock only after
// the complete audit, tests and production build have succeeded.
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const npmView = (name, field) => JSON.parse(execFileSync("npm", ["view", name, field, "--json", "--registry=https://registry.npmjs.org"], {encoding:"utf8"}));
function requireVersion(name, version) {
  const resolved = npmView(name + "@" + version, "version");
  if (resolved !== version) throw new Error("Registry did not confirm " + name + "@" + version);
  return version;
}
// Versions reported as fixed candidates by npm audit. Upgrade related Vite
// packages together; never force a downgrade of Vinext or Vercel storage.
pkg.devDependencies["vite-plus"] = requireVersion("vite-plus","1.10.0");
const viteDependencies = npmView("vite-plus@1.10.0","dependencies");
const coreSpec = viteDependencies?.["@voidzero-dev/vite-plus-core"] ?? viteDependencies?.vite;
if (typeof coreSpec !== "string") throw new Error("Vite+ does not declare a compatible core package; inspect registry metadata before upgrading.");
const core = coreSpec.startsWith("npm:@voidzero-dev/vite-plus-core@") ? coreSpec.slice("npm:@voidzero-dev/vite-plus-core@".length) : coreSpec;
const resolvedCore = npmView("@voidzero-dev/vite-plus-core@"+core,"version");
const coreVersion = Array.isArray(resolvedCore) ? resolvedCore.at(-1) : resolvedCore;
if(typeof coreVersion!=="string")throw new Error("No compatible Vite+ core release");
pkg.devDependencies.vite = "npm:@voidzero-dev/vite-plus-core@" + coreVersion;
pkg.overrides = {...pkg.overrides, vite:pkg.devDependencies.vite};
pkg.devDependencies["@typescript-eslint/eslint-plugin"] = requireVersion("@typescript-eslint/eslint-plugin","8.76.0");
pkg.devDependencies["@typescript-eslint/parser"] = requireVersion("@typescript-eslint/parser","8.76.0");
pkg.dependencies.mailauth = requireVersion("mailauth","8.2.1");

// Prefer scoped transitive fixes to replacing the parent with an old,
// incompatible version. Every resolved version is still audited by npm.
pkg.overrides["@vercel/cli-config"] = {zod:"$zod"};
pkg.overrides.satori = {fflate:requireVersion("fflate","0.8.4")};
pkg.overrides["@vercel/queue"] = {minimatch:"^11.0.8"};
// If a newer compatible direct dependency exists, npm audit fix can be used
// in a subsequent reviewed candidate; do not bypass any failing advisory.
writeFileSync("package.json", JSON.stringify(pkg,null,2)+"\n");
