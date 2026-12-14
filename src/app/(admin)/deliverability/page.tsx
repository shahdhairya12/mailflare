"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import { RefreshCw, ShieldCheck, Mail, Activity } from "@/components/icons";
import { AdminWorkspaceOverview } from "@/components/admin-workspace-overview";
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

	return <div data-admin-workspace="deliverability" className="min-w-0 space-y-6 pb-6">
		<header className="flex flex-wrap items-center justify-between gap-5 rounded-3xl border border-line bg-linear-to-br from-accent-tint via-surface to-surface px-5 py-6 sm:px-8 sm:py-8"><div className="min-w-0 flex-1"><p className="mb-3 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-accent-strong"><Activity className="h-4 w-4" aria-hidden="true" />Delivery intelligence</p><h1 className="mt-1 text-3xl font-semibold tracking-tight text-fg md:text-4xl">{t("deliverability.title")}</h1><p className="mt-1 text-sm text-fg-muted">Monitor authentication, transport security and delivery reputation.</p></div><Button type="button" variant="outline" disabled={refreshing} onClick={()=>{setRefreshing(true);setRevision(n=>n+1);}}><RefreshCw className={`h-4 w-4 ${refreshing?"animate-spin":""}`}/>Refresh</Button></header>
		<AdminWorkspaceOverview loading={!domains&&!error} unavailable={!!error||!settings||!domains} metrics={[{label:"Accessible domains",value:domains?.length??0,detail:"Domains in this workspace",icon:Mail},{label:"Suppression mode",value:settings?.suppressionMode??"—",detail:"Current delivery policy",icon:ShieldCheck},{label:"Provider feeds",value:`${Number(!!settings?.feeds.resend)+Number(!!settings?.feeds.ses)} / 2`,detail:"Connected reporting providers",icon:Activity}]}/>
		{error && <div role="alert" className="rounded-xl border border-danger-line bg-danger-tint p-4 text-sm text-danger-strong">{error} <Button type="button" variant="outline" size="sm" onClick={()=>{setRefreshing(true);setRevision(n=>n+1);}}>Retry</Button></div>}
		{!domains && !error && <p className="text-sm text-fg-muted">{t("deliverability.loading")}</p>}
		{domains?.length === 0 && <p className="text-sm text-fg-muted">{t("deliverability.noDomains")}</p>}
		{domains && domains.length > 0 && <>
			<div className="space-y-3 rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-5">
				<label htmlFor="deliverability-domain" className="block text-sm font-semibold text-fg">{t("deliverability.domain")}</label>
				<Select id="deliverability-domain" value={domainId} containerClassName="w-full sm:w-64" className="h-10 text-sm" onChange={(event) => setDomainId(event.target.value)}>
					{domains.map((domain) => <option key={domain.id} value={domain.id}>{domain.hostname}</option>)}
				</Select>
			</div>
			<div role="tablist" aria-label={t("dmarc.tabs.label")} className="grid grid-cols-2 gap-2 rounded-2xl border border-line bg-surface-muted p-2 sm:grid-cols-4" onKeyDown={(event) => {
				if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
				const next = TABS[(TABS.indexOf(tab) + (event.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length];
				setTab(next);
				document.getElementById(`deliverability-tab-${next}`)?.focus();
			}}>
				{TABS.map((id) => <button key={id} id={`deliverability-tab-${id}`} type="button" role="tab" aria-selected={tab === id} aria-controls={`deliverability-panel-${id}`} tabIndex={tab === id ? 0 : -1} onClick={() => setTab(id)} className={`min-h-12 rounded-xl px-3 py-3 text-sm font-semibold focus-visible:outline-focus ${tab === id ? "bg-surface text-accent-strong shadow-sm ring-1 ring-line" : "text-fg-muted hover:bg-surface"}`}>{t(`dmarc.tab.${id}`)}</button>)}
			</div>
			{tab === "reports" && domainId && <div role="tabpanel" id="deliverability-panel-reports" aria-labelledby="deliverability-tab-reports" className="min-w-0 space-y-4"><DmarcTab key={`${domainId}:${revision}`} domainId={domainId} /></div>}
			{tab === "tls" && domainId && <div role="tabpanel" id="deliverability-panel-tls" aria-labelledby="deliverability-tab-tls" className="min-w-0 space-y-4"><TlsTab key={`${domainId}:${revision}`} domainId={domainId} /></div>}
			{tab === "mtasts" && domainId && <div role="tabpanel" id="deliverability-panel-mtasts" aria-labelledby="deliverability-tab-mtasts" className="min-w-0 space-y-4"><MtaStsTab key={`${domainId}:${revision}`} domainId={domainId} /></div>}
			{tab === "suppressions" && domainId && <div role="tabpanel" id="deliverability-panel-suppressions" aria-labelledby="deliverability-tab-suppressions" className="space-y-6">
				<p className="text-sm text-fg-muted">{t("deliverability.description")}</p>
				{settings && <SettingsPanel settings={settings} onChange={setSettings} />}
				<SuppressionList key={`${domainId}:${revision}`} domainId={domainId} />
			</div>}
		</>}
	</div>;
}
