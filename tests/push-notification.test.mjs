import assert from "node:assert/strict";
import { mkdtempSync, rmSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test, { after } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = mkdtempSync(join(root, "node_modules", "mailflare-push-notification-test-"));
after(() => rmSync(outDir, { recursive: true, force: true }));

await build({
	entryPoints: { push: join(root, "src/lib/push/server.ts") },
	outdir: outDir,
	outExtension: { ".js": ".mjs" },
	bundle: true,
	platform: "node",
	format: "esm",
	target: "node22",
	alias: { "@": join(root, "src") },
	packages: "external",
	logLevel: "silent",
});

const { buildNewMessagePushContent } = await import(pathToFileURL(join(outDir, "push.mjs")).href);

const payload = {
	type: "new_message",
	messageId: "msg_123",
	mailboxId: "mbx_123",
	from: "alerts@example.test",
	fromName: "Example",
	subject: "Your verification code",
};

test("Web Push shows the subject and the sender", () => {
	const content = buildNewMessagePushContent(payload);
	assert.equal(content.title, "Your verification code");
	assert.equal(content.body, "From Example <alerts@example.test>");
	assert.equal(content.tag, "msg_123");
	assert.equal(content.url, "/inbox/msg_123");
});

test("Web Push names the sender once and always shows the bare address", () => {
	const full = buildNewMessagePushContent({ ...payload, from: '"Example" <alerts@example.test>', fromName: "Example" });
	assert.equal(full.body, "From Example <alerts@example.test>");
	const renamed = buildNewMessagePushContent({ ...payload, from: '"Header Name" <alerts@example.test>', fromName: "Manual Name" });
	assert.equal(renamed.body, "From Manual Name <alerts@example.test>");
	const unnamed = buildNewMessagePushContent({ ...payload, from: '"Header Name" <alerts@example.test>', fromName: null });
	assert.equal(unnamed.body, "From alerts@example.test");
});


test("installed app connects the notification permission dialog to authenticated push enrollment", () => {
	const read = path => readFileSync(join(root, path), "utf8");
	const providers = read("src/components/providers.tsx");
	const dialog = read("src/components/notification-onboarding.tsx");
	const client = read("src/lib/push/client.ts");
	assert.match(providers, /<NotificationOnboarding\s*\/>/);
	assert.match(dialog, /display-mode: standalone/);
	assert.match(dialog, /appinstalled/);
	assert.match(dialog, /enablePushNotifications\(\)/);
	assert.match(client, /Notification\.requestPermission\(\)/);
	assert.match(client, /pushManager\.subscribe/);
	assert.match(client, /matchesApplicationKey/);
	assert.match(client, /saveSubscription\(subscription\)/);
	assert.match(dialog, /isPushExplicitlyDisabled\(\)/);
});

test("test notification is session-scoped and uses the encrypted server push transport", () => {
	const route = readFileSync(join(root, "src/app/api/push/test/route.ts"), "utf8");
	const server = readFileSync(join(root, "src/lib/push/server.ts"), "utf8");
	assert.match(route, /requireSessionUser/);
	assert.match(route, /hasValidSessionMutationOrigin/);
	assert.match(route, /sendDeviceTestPush\(env, auth.user.id, session.id, parsed.data.endpoint\)/);
	assert.match(route, /push-test:/);
	assert.match(server, /eq\(pushSubscriptions.sessionId, sessionId\)/);
	assert.match(server, /sendSubscriptionPush\(config, subscription/);
});
