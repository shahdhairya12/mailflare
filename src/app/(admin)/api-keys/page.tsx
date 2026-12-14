"use client";

import { mobilePrimaryActionClass } from "@/components/page-header-utils";
import { confirmDestructive } from "@/components/ui/confirm-dialog";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Copy, KeyRound, Plus, Trash2, ShieldCheck, Bot, RefreshCw } from "@/components/icons";
import { AdminWorkspaceOverview } from "@/components/admin-workspace-overview";
import { useLanguage } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { List, ListRow } from "@/components/ui/list";
import { SectionRowSkeleton } from "@/components/page-skeletons";
import { McpAgentInstructions } from "@/components/settings/mcp-agent-instructions";
import { authFetch } from "@/lib/auth/client";
import { requestError } from "@/lib/http/client-error";
import { useSecurityStatus } from "@/components/settings/security-status-store";
import { StepUpDialog } from "@/components/settings/step-up-dialog";
import type { AdminApiKeyScope } from "@/lib/api/scopes-types";
import type { ApiKey } from "./types";
import { ADMIN_KEY_PERMISSIONS, parseApiKeyScopes } from "./utils";

export default function ApiKeysPage() {
	const { t } = useLanguage();
	const qc = useQueryClient();
	const [name, setName] = useState("");
	const [scopes, setScopes] = useState<AdminApiKeyScope[]>(["domains"]);
	const [mcpAllowed, setMcpAllowed] = useState(false);
	const [createdMcpAllowed, setCreatedMcpAllowed] = useState(false);
	const [newKey, setNewKey] = useState<string | null>(null);
	const [copied, setCopied] = useState(false);
	const [createOpen, setCreateOpen] = useState(false);
	const [confirming, setConfirming] = useState(false);
	const { status } = useSecurityStatus();

	const [search, setSearch] = useState("");
	const { data, isLoading, isError, isFetching, error, refetch } = useQuery({
		queryKey: ["admin-api-keys"],
		queryFn: async () => {
			const res = await authFetch("/api/admin/api-keys");
			if (!res.ok) throw new Error(t("adminKeys.loadFailed"));
			return (await res.json()) as { apiKeys: ApiKey[] };
		},
	});

	const create = useMutation({
		mutationFn: async (stepUpToken: string) => {
			// A 401 here means the confirmation was refused, not that the session ended.
			const res = await authFetch("/api/admin/api-keys", {
				method: "POST",
				redirectOnUnauthorized: false,
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ name: name.trim(), scopes, mcpAllowed, stepUpToken }),
			});
			const json = (await res.json()) as { key?: string; error?: unknown; code?: unknown };
			if (!res.ok || !json.key) throw requestError(json, t("apiKeys.createFailed"));
			setNewKey(json.key ?? null);
			setCreatedMcpAllowed(mcpAllowed);
			setCopied(false);
			setName("");
		},
		onSuccess: () => {
			setScopes(["domains"]);
			qc.invalidateQueries({ queryKey: ["admin-api-keys"] });
		},
	});
	const revoke = useMutation({
		mutationFn: async (id: string) => {
			const res = await authFetch(`/api/admin/api-keys?id=${encodeURIComponent(id)}`, { method: "DELETE" });
			if (!res.ok) throw new Error(t("adminKeys.revokeFailed"));
		},
		onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-api-keys"] }),
	});

	const keys = data?.apiKeys ?? [];
	const visible = keys.filter(key => [key.name, key.prefix, ...parseApiKeyScopes(key.scopes)].some(value => value.toLowerCase().includes(search.trim().toLowerCase())));
	return (
		<div data-admin-workspace="api-keys" className="min-w-0 space-y-6 pb-6">
			<div className="flex flex-wrap items-center justify-between gap-5 rounded-3xl border border-line bg-linear-to-br from-accent-tint via-surface to-surface px-5 py-6 sm:px-8 sm:py-8">
				<div className="min-w-0 flex-1"><p className="mb-3 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-accent-strong"><KeyRound className="h-4 w-4" aria-hidden="true" />Developer access</p><h1 className="text-3xl font-semibold tracking-tight text-fg md:text-4xl">{t("admin.section.apiKeysTitle")}</h1><p className="mt-2 text-sm text-fg-muted">Manage scoped credentials and integrations. Keep secret keys private.</p></div>
				<Dialog open={createOpen} onOpenChange={(open) => { if (create.isPending) return; setCreateOpen(open); if (!open) { setNewKey(null); setCopied(false); } }}>
					<DialogTrigger asChild>
						<Button className={mobilePrimaryActionClass}>
							<Plus className="h-4 w-4" />
							{t("apiKeys.new")}
						</Button>
					</DialogTrigger>
					<DialogContent className="max-h-[calc(100vh-4rem)] overflow-y-auto">
						<DialogHeader>
							<DialogTitle>{newKey ? t("apiKeys.createdTitle") : t("apiKeys.createTitle")}</DialogTitle>
							<DialogDescription>{newKey ? t("apiKeys.copyNow") : t("apiKeys.nameAndAccess")}</DialogDescription>
						</DialogHeader>
						{!newKey && <div className="space-y-4">
						<div className="space-y-2">
							<Label htmlFor="admin-key-name">{t("apiKeys.keyName")}</Label>
							<Input id="admin-key-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} placeholder={t("adminKeys.namePlaceholder")} />
						</div>
						<label className="flex items-start gap-3 text-sm"><Checkbox checked={mcpAllowed} onChange={(event) => setMcpAllowed(event.target.checked)} /><span><strong>{t("apiKeys.allowMcp")}</strong><span className="mt-1 block text-fg-muted">{t("adminKeys.allowMcpHint")}</span></span></label>
						<fieldset className="space-y-2">
							<legend className="text-sm font-medium">{t("apiKeys.permissions")}</legend>
							<div className="space-y-2">
								{ADMIN_KEY_PERMISSIONS.map((scope) => (
									<label key={scope.value} className="flex items-start gap-3 text-sm">
										<Checkbox
											checked={scopes.includes(scope.value)}
											className="mt-1"
											onChange={(event) =>
												setScopes((current) =>
													event.target.checked
														? [...current, scope.value]
														: current.filter((item) => item !== scope.value),
												)
											}
										/>
										<span><strong>{t(scope.labelKey)}</strong><span className="block text-fg-muted">{t(scope.descriptionKey)}</span></span>
									</label>
								))}
							</div>
						</fieldset>
						{create.isError && (
							<p role="alert" className="text-sm text-danger-strong">{(create.error as Error).message}</p>
						)}
						<Button
							onClick={() => setConfirming(true)}
							disabled={!name.trim() || scopes.length === 0 || create.isPending}
						>
							{create.isPending ? t("accounts.creating") : t("adminKeys.createKey")}
						</Button>
						</div>}
						{newKey && <div className="space-y-3 rounded-xl border border-line bg-accent-tint p-4"><code className="block break-all rounded bg-surface p-2 text-xs">{newKey}</code>{createdMcpAllowed && <McpAgentInstructions mode="admin" apiKey={newKey} />}<div className="flex gap-2"><Button type="button" size="sm" variant="outline" onClick={() => void navigator.clipboard.writeText(newKey).then(() => setCopied(true))}><Copy className="h-4 w-4" />{copied ? t("common.copied") : t("apiKeys.copyKey")}</Button><Button type="button" size="sm" variant="ghost" onClick={() => { setCreateOpen(false); setNewKey(null); setCopied(false); }}>{t("common.done")}</Button></div></div>}
					</DialogContent>
				</Dialog>
				<StepUpDialog
					open={confirming}
					hasPassword={status?.passwordSet ?? false}
					hasPasskey={(status?.passkeys.length ?? 0) > 0}
					requireSecondFactor={status?.requireSecondFactor ?? false}
					totpEnabled={status?.totpEnabled ?? false}
					action="api_key.create"
					onOpenChange={setConfirming}
					onAuthorized={async (stepUpToken) => { await create.mutateAsync(stepUpToken); }}
				/>
			</div>
			<AdminWorkspaceOverview loading={isLoading} unavailable={isError} metrics={[{label:"API keys",value:keys.length,detail:"Configured credentials",icon:KeyRound},{label:"MCP keys",value:keys.filter(key => key.kind === "mcp").length,detail:"Agent credentials",icon:Bot},{label:"Previously used",value:keys.filter(key => !!key.lastUsedAt).length,detail:"Recorded key usage",icon:ShieldCheck}]}/>
			<section className="space-y-4 min-w-0 rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-6">
				<div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-semibold text-fg">Credential directory</h2><p className="text-xs text-fg-muted">{isLoading || isError ? "API key records" : `${visible.length} of ${keys.length} keys`}</p></div><Button type="button" size="sm" variant="outline" disabled={isFetching} onClick={()=>void refetch()}><RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`}/>Refresh</Button></div>
				<Input aria-label="Search API keys" placeholder="Search name, prefix or permission" value={search} onChange={event=>setSearch(event.target.value)} />
				{isError && <p role="alert" className="rounded-xl bg-danger-tint p-4 text-sm text-danger-strong">{error?.message ?? t("adminKeys.loadFailed")}</p>}
				{revoke.isError && <p role="alert" className="text-sm text-danger-strong">{revoke.error.message}</p>}
				{isLoading && (
					<SectionRowSkeleton />
				)}
				{!isLoading && !isError && keys.length === 0 && (
					<p className="rounded-2xl bg-surface px-5 py-4 text-sm text-fg-muted">
						{t("apiKeys.none")}
					</p>
				)}
				{!isLoading && !isError && keys.length > 0 && visible.length === 0 && <p className="rounded-xl border border-dashed border-line p-5 text-sm text-fg-muted">No matching keys. <Button type="button" size="sm" variant="outline" onClick={()=>setSearch("")}>Clear search</Button></p>}
				<List className="gap-2">
					{(!isError ? visible : []).map((key) => (
						<ListRow
							key={key.id}
							className="rounded-xl border border-line bg-surface px-4 py-4"
						>
							<span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-tint text-accent-strong">
								<KeyRound className="h-5 w-5" />
							</span>
							<span className="min-w-0 flex-1 space-y-2">
								<span className="flex min-w-0 flex-wrap items-center gap-2"><strong className="truncate text-sm font-semibold text-fg">{key.name}</strong>{key.kind === "mcp" && <Badge variant="outline">MCP</Badge>}</span>
								<span className="block truncate no-font-mono text-sm text-fg-muted">{key.prefix}...</span>
								<span className="flex flex-wrap gap-1">
									{parseApiKeyScopes(key.scopes).map((scope) => (
										<Badge key={scope} variant="outline">
											{scope}
										</Badge>
									))}
								</span>
							</span>
						<Button type="button" size="sm" variant="outline" disabled={revoke.isPending} onClick={async () => { if (await confirmDestructive(t("apiKeys.revokeConfirm", { name: key.name }))) revoke.mutate(key.id); }}><Trash2 className="h-4 w-4" />{t("common.revoke")}</Button>
						</ListRow>
					))}
				</List>
			</section>
		</div>
	);
}
