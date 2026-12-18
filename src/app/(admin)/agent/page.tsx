"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Bot, ShieldCheck, Activity } from "@/components/icons";
import { AdminWorkspaceOverview } from "@/components/admin-workspace-overview";
import { useLanguage } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { DEFAULT_CLOUDFLARE_MODEL } from "@/lib/agent/provider-constants";
import { saveAssistantAvailability } from "@/lib/agent/availability-client";
import { parseAgentModelIds, toggleAgentModelId } from "@/lib/agent/model-ids";
import type { AgentModelOption, AgentProviderPreset } from "@/lib/agent/provider-types";
import type { AgentAdminForm } from "./types";
import { baseUrlForPreset, loadAgentAdminSettings, loadAgentModels, PROVIDER_PRESETS, saveAgentAdminSettings, saveAgentEnabled, updateAgentModelRate } from "./utils";
import { Select } from "@/components/ui/select";

const initialForm: AgentAdminForm = { provider: "cloudflare", preset: "openai", baseUrl: "", apiKey: "", model: DEFAULT_CLOUDFLARE_MODEL, rates: {} };

export default function AdminAgentPage() {
	const { t } = useLanguage();
	const [form, setForm] = useState<AgentAdminForm>(initialForm);
	const [assistantEnabled, setAssistantEnabled] = useState(true);
	const [enabledSaving, setEnabledSaving] = useState(false);
	const [enabledStatus, setEnabledStatus] = useState<string | null>(null);
	const [loaded, setLoaded] = useState(false);
	const [cloudflareAvailable, setCloudflareAvailable] = useState(false);
	const [hasSavedKey, setHasSavedKey] = useState(false);
	const [savedEndpoint, setSavedEndpoint] = useState("");
	const [modelResult, setModelResult] = useState<{ key: string; models: AgentModelOption[]; source: "catalog" | "suggested" | null; error: string | null } | null>(null);
	const [modelsLoading, setModelsLoading] = useState(false);
	const [status, setStatus] = useState<string | null>(null);
	const [saving, setSaving] = useState(false);

	useEffect(() => {
		let active = true;
		void loadAgentAdminSettings().then((data) => {
			if (!active) return;
			setForm({ provider: data.config.provider, preset: data.config.preset, baseUrl: data.config.baseUrl, apiKey: "", model: data.config.models.join(", "), rates: data.config.rates });
			setAssistantEnabled(data.assistantEnabled);
			setCloudflareAvailable(data.cloudflareAvailable);
			setHasSavedKey(data.config.hasApiKey);
			setSavedEndpoint(`${data.config.preset}|${data.config.baseUrl}`);
			setLoaded(true);
		}).catch((error) => { if (active) setStatus(error instanceof Error ? error.message : t("agentAdmin.loadFailed")); });
		return () => { active = false; };
	}, [t]);

	const canUseSavedKey = hasSavedKey && savedEndpoint === `${form.preset}|${form.baseUrl}`;
	const selectedModelIds = parseAgentModelIds(form.model);
	const missingEndpoint = form.provider === "compatible" && (!form.baseUrl || (!form.apiKey.trim() && !canUseSavedKey));
	// Results belong to the endpoint they were loaded for; changing it hides them until the next load.
	const modelsKey = `${form.provider}|${form.preset}|${form.baseUrl}|${form.apiKey}|${canUseSavedKey}`;
	const currentModels = loaded && !missingEndpoint && modelResult?.key === modelsKey ? modelResult : null;
	const models = currentModels?.models ?? [];
	const modelSource = currentModels?.source ?? null;
	const modelError = loaded && missingEndpoint
		? form.preset === "custom" && !form.baseUrl ? t("agentAdmin.enterUrl") : t("agentAdmin.enterKey")
		: currentModels?.error ?? null;
	useEffect(() => {
		if (!loaded || missingEndpoint) return;
		const controller = new AbortController();
		const timer = window.setTimeout(() => {
			setModelResult(null);
			setModelsLoading(true);
			void loadAgentModels(form, controller.signal).then((data) => {
				setModelResult({ key: modelsKey, models: data.models, source: data.source, error: null });
				const published = Object.fromEntries(data.models.flatMap((item) => item.rates ? [[item.id, item.rates]] : []));
				if (Object.keys(published).length) setForm((current) => ({ ...current, rates: { ...current.rates, ...published } }));
			}).catch((error) => {
				if (!controller.signal.aborted) setModelResult({ key: modelsKey, models: [], source: null, error: error instanceof Error ? error.message : t("agentAdmin.modelsFailed") });
			}).finally(() => { if (!controller.signal.aborted) setModelsLoading(false); });
		}, form.provider === "cloudflare" ? 0 : 500);
		return () => { window.clearTimeout(timer); controller.abort(); };
	}, [loaded, missingEndpoint, modelsKey, form.provider, form.preset, form.baseUrl, form.apiKey, canUseSavedKey, t]);

	async function submit(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setSaving(true);
		setStatus(null);
		try {
			const data = await saveAgentAdminSettings(form);
			setForm((current) => ({ ...current, apiKey: "", model: data.config.models.join(", "), rates: data.config.rates }));
			setHasSavedKey(data.config.hasApiKey);
			setSavedEndpoint(`${data.config.preset}|${data.config.baseUrl}`);
			setStatus(t("agentAdmin.saved"));
		} catch (error) {
			setStatus(error instanceof Error ? error.message : t("agentAdmin.saveFailed"));
		} finally { setSaving(false); }
	}

	return <div data-admin-workspace="agent" className="min-w-0 space-y-6 pb-6">
		<div className="flex flex-wrap items-center justify-between gap-5 rounded-3xl border border-line bg-linear-to-br from-accent-tint via-surface to-surface px-5 py-6 sm:px-8 sm:py-8"><div className="min-w-0 flex-1"><p className="mb-3 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-accent-strong"><Bot className="h-4 w-4" aria-hidden="true" />AI administration</p><h1 className="text-3xl font-semibold tracking-tight text-fg md:text-4xl">{t("agentAdmin.title")}</h1><p className="mt-2 text-sm text-fg-muted">{t("agentAdmin.description")}</p></div><Link href="/ai-usage" className="shrink-0 rounded-xl border border-line bg-surface px-4 py-2 text-sm font-medium text-fg hover:bg-surface-subtle">{t("agentAdmin.viewUsage")}</Link></div>
		<AdminWorkspaceOverview loading={!loaded} unavailable={!loaded} metrics={[{label:"Assistant",value:assistantEnabled ? "Enabled" : "Disabled",detail:"Saved assistant availability",icon:Bot},{label:"Provider",value:form.provider === "cloudflare" ? "Cloudflare" : "Compatible",detail:"Selected configuration",icon:ShieldCheck},{label:"Selected models",value:selectedModelIds.length,detail:"Models in the current form",icon:Activity}]}/>
		<Card className="min-w-0 rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-6">
			<CardContent className="flex items-center justify-between gap-4 p-0">
				<div><p className="font-medium text-fg">{t("agentAdmin.enable")}</p><p className="mt-1 text-sm text-fg-muted">{t("agentAdmin.enableHint")}</p></div>
				<Switch checked={assistantEnabled} disabled={!loaded || enabledSaving} onCheckedChange={(checked) => {
					setEnabledSaving(true);
					setEnabledStatus(null);
					void saveAgentEnabled(checked).then((data) => { setAssistantEnabled(data.assistantEnabled); saveAssistantAvailability(data.assistantEnabled); }).catch((error) => setEnabledStatus(error instanceof Error ? error.message : t("agentAdmin.availabilityFailed"))).finally(() => setEnabledSaving(false));
				}} aria-label={t("agentAdmin.enable")} />
			</CardContent>
			{enabledStatus && <p role="status" className="mt-3 text-sm text-danger-strong">{enabledStatus}</p>}
		</Card>
		<Card className="min-w-0 rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-6">
			<CardHeader className="py-0"><CardTitle className="flex items-center gap-2"><Bot className="h-5 w-5" />{t("agentAdmin.provider")}</CardTitle><CardDescription>{t("agentAdmin.providerWarning")}</CardDescription></CardHeader>
			<CardContent className="pt-6"><form onSubmit={submit} className="space-y-5"><fieldset disabled={!loaded || saving} className="min-w-0 space-y-5">
				<div className="space-y-2"><Label htmlFor="agent-provider">{t("agentAdmin.providerLabel")}</Label><Select id="agent-provider" containerClassName="h-10 w-full rounded-md px-0 shadow-sm shadow-black/5" className="px-3 text-sm" value={form.provider} disabled={!loaded} onChange={(event) => setForm((current) => ({ ...current, provider: event.target.value as AgentAdminForm["provider"], baseUrl: event.target.value === "compatible" ? baseUrlForPreset(current.preset, current.baseUrl) : "", model: event.target.value === "cloudflare" ? DEFAULT_CLOUDFLARE_MODEL : "" }))}><option value="cloudflare">{t("agentAdmin.cloudflareAi")}</option><option value="compatible">{t("agentAdmin.openaiCompatible")}</option></Select>{form.provider === "cloudflare" && !cloudflareAvailable && <p className="text-xs text-warning">{t("agentAdmin.needsBinding")}</p>}</div>
				{form.provider === "compatible" && <>
					<div className="space-y-2"><Label htmlFor="agent-preset">{t("agentAdmin.template")}</Label><Select id="agent-preset" containerClassName="h-10 w-full rounded-md px-0 shadow-sm shadow-black/5" className="px-3 text-sm" value={form.preset} onChange={(event) => { const preset = event.target.value as AgentProviderPreset; setForm((current) => ({ ...current, preset, baseUrl: baseUrlForPreset(preset), apiKey: "", model: "" })); }}>{PROVIDER_PRESETS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</Select></div>
					<div className="space-y-2"><Label htmlFor="agent-url">{t("agentAdmin.baseUrl")}</Label><Input id="agent-url" type="url" value={form.baseUrl} readOnly={form.preset !== "custom"} placeholder="https://provider.example/v1" onChange={(event) => setForm((current) => ({ ...current, baseUrl: event.target.value, model: "" }))} required /></div>
					<div className="space-y-2"><Label htmlFor="agent-key">{t("agentAdmin.apiKey")}</Label><Input id="agent-key" type="password" value={form.apiKey} autoComplete="new-password" placeholder={canUseSavedKey ? t("agentAdmin.savedKeyPlaceholder") : t("agentAdmin.enterKeyPlaceholder")} onChange={(event) => setForm((current) => ({ ...current, apiKey: event.target.value }))} /><p className="text-xs text-fg-muted">{canUseSavedKey ? t("agentAdmin.keySaved") : t("agentAdmin.keyNote")}</p></div>
				</>}
				<div className="space-y-3 rounded-2xl border border-line bg-surface-subtle p-4"><p className="text-base font-semibold">{t("agentAdmin.models")}</p><div className="max-h-80 space-y-2 overflow-y-auto rounded-xl border border-line bg-surface p-3">{modelsLoading && <p className="text-sm text-fg-muted">{t("agentAdmin.loadingModels")}</p>}{!modelsLoading && !models.length && <p className="text-sm text-fg-muted">{t("agentAdmin.modelsUnavailable")}</p>}{models.map((item) => <label key={item.id} className="flex min-w-0 items-start gap-3 rounded-lg p-2 text-sm hover:bg-surface-subtle"><Checkbox checked={selectedModelIds.includes(item.id)} onChange={(event) => setForm((current) => ({ ...current, model: toggleAgentModelId(current.model, item.id, event.target.checked) }))} /><span>{item.name === item.id ? item.id : `${item.name} · ${item.id}`}</span></label>)}</div>{modelSource === "suggested" && <p className="text-xs text-fg-muted">{t("agentAdmin.suggested")}</p>}{modelError && <p className="text-xs text-warning">{modelError}</p>}<Label htmlFor="agent-model-id" className="block pt-2 text-xs text-fg-muted">{t("agentAdmin.orEnterIds")}</Label><Input id="agent-model-id" value={form.model} onChange={(event) => setForm((current) => ({ ...current, model: event.target.value }))} placeholder={form.provider === "cloudflare" ? DEFAULT_CLOUDFLARE_MODEL : "provider/model-id, provider/another-model"} required /><p className="text-xs text-fg-muted">{t("agentAdmin.toolCalling")}</p></div>
				<div className="space-y-3 rounded-2xl border border-line bg-surface-subtle p-4"><p className="text-base font-semibold">{t("agentAdmin.rates")}</p><p className="text-xs text-fg-muted">{t("agentAdmin.ratesHint")}</p>{selectedModelIds.map((model) => models.find((item) => item.id === model)?.rates ? <div key={model} className="grid gap-2 rounded-xl border border-line p-3 text-sm sm:grid-cols-[minmax(0,1fr)_auto]"><span className="min-w-0 break-all">{model}</span><span className="text-fg-muted">{t("agentAdmin.rateLine", { input: form.rates[model]?.input, output: form.rates[model]?.output })} <span className="text-xs">{t("agentAdmin.fromProvider")}</span></span></div> : <div key={model} className="grid gap-2 rounded-xl border border-line p-3 sm:grid-cols-[minmax(0,1fr)_6rem_6rem]"><span className="min-w-0 break-all text-sm">{model}</span><label className="text-xs text-fg-muted">{t("agentAdmin.input")} <Input type="number" min="0" step="any" value={form.rates[model]?.input ?? ""} onChange={(event) => setForm((current) => updateAgentModelRate(current, model, "input", event.target.value))} placeholder={t("agentAdmin.usdPerM")} /></label><label className="text-xs text-fg-muted">{t("agentAdmin.output")} <Input type="number" min="0" step="any" value={form.rates[model]?.output ?? ""} onChange={(event) => setForm((current) => updateAgentModelRate(current, model, "output", event.target.value))} placeholder={t("agentAdmin.usdPerM")} /></label></div>)}</div>
				{status && <p role="status" className="text-sm text-fg-body">{status}</p>}
				<Button type="submit" disabled={!loaded || saving || !selectedModelIds.length || (form.provider === "cloudflare" && !cloudflareAvailable) || (form.provider === "compatible" && (!form.baseUrl || (!form.apiKey.trim() && !canUseSavedKey))) }>{saving ? t("common.saving") : t("agentAdmin.save")}</Button>
			</fieldset></form></CardContent>
		</Card>
	</div>;
}
