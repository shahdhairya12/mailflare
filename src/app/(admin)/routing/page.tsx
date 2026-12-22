"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLanguage } from "@/components/language-provider";
import { DomainRouting } from "@/components/settings/domain-routing/domain-routing";
import { RoutingRuleSelect } from "@/components/settings/domain-routing/routing-rule-select";
import { AdminWorkspaceOverview } from "@/components/admin-workspace-overview";
import { Button } from "@/components/ui/button";
import { Mail, ShieldCheck, RefreshCw } from "@/components/icons";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchAdminRoutingDomains } from "./utils";

export default function RoutingPage() {
	const { t } = useLanguage();
	const [domainId, setDomainId] = useState("");
	const domains = useQuery({
		queryKey: ["admin-routing-domains"],
		queryFn: fetchAdminRoutingDomains,
	});
	const availableDomains = domains.data?.domains ?? [];
	const selectedDomain = availableDomains.find((domain) => domain.id === domainId) ?? availableDomains[0];

	return (
		<div data-admin-workspace="routing" className="min-w-0 space-y-6 pb-6">
			<div className="rounded-3xl border border-line bg-linear-to-br from-accent-tint via-surface to-surface px-5 py-6 sm:px-8 sm:py-8"><div className="flex flex-wrap items-center justify-between gap-3"><p className="mb-3 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-accent-strong"><Mail className="h-4 w-4" aria-hidden="true" />Inbound orchestration</p><Button type="button" variant="outline" size="sm" disabled={domains.isFetching} onClick={()=>void domains.refetch()}><RefreshCw className={`h-4 w-4 ${domains.isFetching?"animate-spin":""}`}/>Refresh domains</Button></div>
				<h1 className="text-3xl font-semibold tracking-tight text-fg md:text-4xl">{t("routingAdmin.title")}</h1>
				<p className="mt-1 text-sm text-fg-muted">
					{t("routingAdmin.description")}
				</p>
			</div>

			<AdminWorkspaceOverview loading={domains.isLoading} unavailable={domains.isError} metrics={[{label:"Managed domains",value:availableDomains.length,detail:"Available domain configurations",icon:Mail},{label:"Routing enabled",value:availableDomains.filter(d=>d.routingEnabled).length,detail:"Domains accepting routed mail",icon:ShieldCheck},{label:"Routing disabled",value:availableDomains.filter(d=>!d.routingEnabled).length,detail:"Domains without routing enabled",icon:Mail}]}/>
			<section className="space-y-4 rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-5">
				<div>
					<h2 className="text-lg font-semibold tracking-tight text-fg">{t("routingAdmin.domain")}</h2>
					<p className="mt-1 text-sm text-fg-muted">{t("routingAdmin.chooseDomain")}</p>
				</div>
				<div className="rounded-xl border border-line bg-surface-subtle p-4">
					{domains.isLoading ? (
						<Skeleton className="h-10 w-full" />
					) : domains.isError ? (
						<p role="alert" className="text-sm text-danger-strong">{domains.error.message}</p>
					) : availableDomains.length === 0 ? (
						<p className="text-sm text-fg-muted">{t("routingAdmin.addDomainFirst")}</p>
					) : (
						<div className="grid gap-2">
							<Label htmlFor="routing-domain">{t("routingAdmin.managedDomain")}</Label>
							<RoutingRuleSelect
								id="routing-domain"
								value={selectedDomain?.id ?? ""}
								onChange={(event) => setDomainId(event.target.value)}
							>
								{availableDomains.map((domain) => (
									<option key={domain.id} value={domain.id}>
										{domain.hostname}
									</option>
								))}
							</RoutingRuleSelect>
						</div>
					)}
				</div>
			</section>

			{!domains.isError && selectedDomain && <section className="min-w-0 rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-6"><DomainRouting key={selectedDomain.id} domain={selectedDomain} /></section>}
		</div>
	);
}
