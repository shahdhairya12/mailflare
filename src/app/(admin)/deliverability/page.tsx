"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import { RefreshCw, ShieldCheck, Mail, Activity } from "@/components/icons";
import { Select } from "@/components/ui/select";
import { DmarcTab } from "./DmarcTab";
import { MtaStsTab } from "./MtaStsTab";
import { SettingsPanel } from "./SettingsPanel";
import { SuppressionList } from "./SuppressionList";
import { TlsTab } from "./TlsTab";
import type { DeliverabilitySettings, DomainOption } from "./types";
import { fetchDomains, fetchSettings } from "./utils";

type Tab = "reports" | "tls" | "mtasts" | "suppressions";
const TABS: Tab[] = ["reports", "tls", "mtasts", "suppressions"];

export default function DeliverabilityPage() {
	const { t } = useLanguage();
	const [domains, setDomains] = useState<DomainOption[] | null>(null);
	const [domainId, setDomainId] = useState("");
	const [settings, setSettings] = useState<DeliverabilitySettings | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [tab, setTab] = useState<Tab>("reports");
	const [revision,setRevision]=useState(0);
	const [refreshing,setRefreshing]=useState(false);

	useEffect(() => {
		let active = true;
		void Promise.all([fetchDomains(), fetchSettings()]).then(([list, loaded]) => {
			if (!active) return;
			setDomains(list);
			setDomainId((current) => list.some(d=>d.id===current)?current:list[0]?.id||"");
			setError(null);
			setSettings(loaded);
		}).catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : t("deliverability.loadFailed")); }).finally(()=>{if(active)setRefreshing(false);});
		return () => { active = false; };
	}, [t,revision]);

	return <div className="space-y-5">
		<header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-4 sm:p-6"><div className="min-w-0 flex-1"><p className="text-xs font-semibold uppercase tracking-wider text-accent-strong">MAIL · Delivery intelligence</p><h1 className="mt-1 text-2xl font-semibold text-fg md:text-3xl">{t("deliverability.title")}</h1><p className="mt-1 text-sm text-fg-muted">Monitor authentication, transport security and delivery reputation.</p></div><Button type="button" variant="outline" disabled={refreshing} onClick={()=>{setRefreshing(true);setRevision(n=>n+1);}}><RefreshCw className={`h-4 w-4 ${refreshing?"animate-spin":""}`}/>Refresh</Button></header>
		{settings&&domains&&<section className="grid gap-3 sm:grid-cols-3" aria-label="Delivery configuration"><div className="rounded-2xl border border-line bg-surface p-4"><Mail className="mb-2 h-5 w-5 text-accent-strong"/><p className="text-xs text-fg-muted">Accessible domains</p><p className="mt-1 text-2xl font-semibold text-fg">{domains.length}</p></div><div className="rounded-2xl border border-line bg-surface p-4"><ShieldCheck className="mb-2 h-5 w-5 text-accent-strong"/><p className="text-xs text-fg-muted">Suppression mode</p><p className="mt-1 text-lg font-semibold text-fg capitalize">{settings.suppressionMode}</p></div><div className="rounded-2xl border border-line bg-surface p-4"><Activity className="mb-2 h-5 w-5 text-accent-strong"/><p className="text-xs text-fg-muted">Connected provider feeds</p><p className="mt-1 text-2xl font-semibold text-fg">{Number(settings.feeds.resend)+Number(!!settings.feeds.ses)} / 2</p></div></section>}
		{error && <div role="alert" className="rounded-xl border border-danger-line bg-danger-tint p-4 text-sm text-danger-strong">{error} <Button type="button" variant="outline" size="sm" onClick={()=>{setRefreshing(true);setRevision(n=>n+1);}}>Retry</Button></div>}
		{!domains && !error && <p className="text-sm text-fg-muted">{t("deliverability.loading")}</p>}
		{domains?.length === 0 && <p className="text-sm text-fg-muted">{t("deliverability.noDomains")}</p>}
		{domains && domains.length > 0 && <>
			<div className="space-y-2 rounded-2xl border border-line bg-surface p-4">
				<label htmlFor="deliverability-domain" className="block text-sm font-semibold text-fg">{t("deliverability.domain")}</label>
				<Select id="deliverability-domain" value={domainId} containerClassName="w-full sm:w-64" className="h-10 text-sm" onChange={(event) => setDomainId(event.target.value)}>
					{domains.map((domain) => <option key={domain.id} value={domain.id}>{domain.hostname}</option>)}
				</Select>
			</div>
			<div role="tablist" aria-label={t("dmarc.tabs.label")} className="flex flex-wrap gap-1 rounded-xl border border-line bg-surface p-1" onKeyDown={(event) => {
				if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
				const next = TABS[(TABS.indexOf(tab) + (event.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length];
				setTab(next);
				document.getElementById(`deliverability-tab-${next}`)?.focus();
			}}>
				{TABS.map((id) => <button key={id} id={`deliverability-tab-${id}`} type="button" role="tab" aria-selected={tab === id} aria-controls={`deliverability-panel-${id}`} tabIndex={tab === id ? 0 : -1} onClick={() => setTab(id)} className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium focus-visible:outline-focus ${tab === id ? "bg-accent-tint text-accent-strong" : "text-fg-muted hover:bg-surface-muted"}`}>{t(`dmarc.tab.${id}`)}</button>)}
			</div>
			{tab === "reports" && domainId && <div role="tabpanel" id="deliverability-panel-reports" aria-labelledby="deliverability-tab-reports"><DmarcTab key={`${domainId}:${revision}`} domainId={domainId} /></div>}
			{tab === "tls" && domainId && <div role="tabpanel" id="deliverability-panel-tls" aria-labelledby="deliverability-tab-tls"><TlsTab key={`${domainId}:${revision}`} domainId={domainId} /></div>}
			{tab === "mtasts" && domainId && <div role="tabpanel" id="deliverability-panel-mtasts" aria-labelledby="deliverability-tab-mtasts"><MtaStsTab key={`${domainId}:${revision}`} domainId={domainId} /></div>}
			{tab === "suppressions" && domainId && <div role="tabpanel" id="deliverability-panel-suppressions" aria-labelledby="deliverability-tab-suppressions" className="space-y-6">
				<p className="text-sm text-fg-muted">{t("deliverability.description")}</p>
				{settings && <SettingsPanel settings={settings} onChange={setSettings} />}
				<SuppressionList key={`${domainId}:${revision}`} domainId={domainId} />
			</div>}
		</>}
	</div>;
}
