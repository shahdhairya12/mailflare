// Packages the user-facing docs for the assistant's search_docs tool; Workers cannot read files.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
// Internal notes, and index pages that only list links.
const skipped = new Set(["README.md", "design-system-audit.md"]);

const pages = ["docs/", "docs/usage/"].flatMap((directory) => readdirSync(new URL(directory, root))
	.filter((name) => name.endsWith(".md") && !skipped.has(name))
	.sort()
	.map((name) => {
		const content = readFileSync(new URL(`${directory}${name}`, root), "utf8").trim();
		return { page: `${directory.slice("docs/".length)}${name.slice(0, -3)}`, title: /^# (.+)$/m.exec(content)?.[1] ?? name, content };
	}));

writeFileSync(new URL("src/lib/agent/docs-bundle.json", root), `${JSON.stringify({ pages })}\n`);

// Capture the actual checked-out commit at build time (never a runtime token or secret).
let commit = "";
try { commit = execFileSync("git", ["rev-parse", "HEAD"], { cwd: fileURLToPath(root), encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { /* source archives may lack git metadata */ }
if (!/^[a-f0-9]{40}$/i.test(commit)) commit = [process.env.WORKERS_CI_COMMIT_SHA, process.env.CF_PAGES_COMMIT_SHA, process.env.GITHUB_SHA].find(value => /^[a-f0-9]{40}$/i.test(value || "")) || "";
writeFileSync(new URL("src/lib/update/build-metadata.json", root), JSON.stringify({ commit }) + "\n");
