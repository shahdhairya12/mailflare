import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { transformSync } from "esbuild";

const source = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const compiled = transformSync(source("src/lib/licenses/local-edition.ts"), { loader: "ts", format: "esm" }).code;
const { getSelfHostedEntitlements } = await import("data:text/javascript;base64," + Buffer.from(compiled).toString("base64"));

test("local edition has unlimited seats and all local product features", () => {
  assert.deepEqual(getSelfHostedEntitlements(), {
    plan: "self-hosted", canCustomizeBranding: true, canManageAccounts: true,
    canShareMailboxes: true, accountSeatLimit: null, canForwardEmail: true,
  });
});
test("local capability policy is fresh and does not impersonate a commercial license", () => {
  const policy = getSelfHostedEntitlements();
  policy.canManageAccounts = false;
  assert.equal(getSelfHostedEntitlements().canManageAccounts, true);
  assert.equal("active" in policy, false);
  assert.equal("licenseKey" in policy, false);
});
test("local policy is wired into the service and upstream validation remains separate", () => {
  const service = source("src/lib/licenses/service.ts");
  assert.match(service, /return getSelfHostedEntitlements\(\)/);
  assert.match(service, /return toLicenseStatus\(await getOrCreateLicenseSettings\(env\)\)/);
  assert.match(service, /callPaymugLicenseApi\(/);
  assert.match(service, /!result\.valid/);
});
test("account creation still requires admin permissions and valid mutation origin", () => {
  const route = source("src/app/api/accounts/route.ts");
  assert.match(route, /requireTeamAdmin\(request\)/);
  assert.match(route, /!hasValidSessionMutationOrigin\(request\)/);
  assert.match(route, /!canManageUsers\(actor\)/);
  assert.match(route, /!isPrimaryAdmin\(actor\)/);
  assert.match(source("src/app/api/accounts/utils.ts"), /assertAdmin\(user\)/);
});
test("license management and first-run registration retain existing access guards", () => {
  assert.match(source("src/app/(admin)/layout.tsx"), /"\/licenses"/);
  assert.match(source("src/app/api/licenses/utils.ts"), /assertPrimaryAdmin\(await requireUser/);
  assert.match(source("src/app/(auth)/setup/page.tsx"), /hasAdminAccount\(env\)/);
});
