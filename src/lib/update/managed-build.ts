import type { UpdateStatus } from "@/app/api/admin/update/types";

export const MANAGED_REPOSITORY = "shahdhairya12/mailflare";
const BRANCH = "main";

/** Public metadata lookup; never forward the private workflow token. A failed lookup is not an up-to-date result. */
export async function getManagedBuildStatus(currentVersion: string, commit: string, request: typeof fetch = fetch): Promise<UpdateStatus> {
  const deployedCommit = /^[a-f0-9]{40}$/i.test(commit) ? commit.toLowerCase() : undefined;
  const base: UpdateStatus = { managedDeployment: true, configuration: [], configured: false, currentVersion, repository: MANAGED_REPOSITORY, branch: BRANCH, deployedCommit, deploymentState: "unknown" };
  try {
    const response = await request(`https://api.github.com/repos/${MANAGED_REPOSITORY}/commits/${BRANCH}`, {
      cache: "no-store",
      headers: { Accept: "application/vnd.github+json", "User-Agent": "mailflare-managed-deployment" },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return { ...base, statusMessage: `GitHub main status could not be checked (HTTP ${response.status}). Refresh to retry; the installed application is unchanged.` };
    const data = await response.json() as { sha?: string };
    if (typeof data.sha !== "string" || !/^[a-f0-9]{40}$/i.test(data.sha)) return { ...base, statusMessage: "GitHub did not return a valid commit identifier. Refresh to retry." };
    const latestCommit = data.sha.toLowerCase();
    if (!deployedCommit) return { ...base, latestCommit, statusMessage: "This build does not include a deployed commit identifier. Deploy from the Git repository to enable comparison." };
    return { ...base, latestCommit, deploymentState: deployedCommit === latestCommit ? "current" : "different", statusMessage: deployedCommit === latestCommit ? undefined : "The running build differs from the latest main commit. Check Cloudflare for pending, failed or rolled-back deployments." };
  } catch {
    return { ...base, statusMessage: "GitHub is temporarily unreachable. Refresh to retry; the installed application is unchanged." };
  }
}
