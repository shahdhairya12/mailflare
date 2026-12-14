"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLanguage } from "@/components/language-provider";
import { DomainRouting } from "@/components/settings/domain-routing/domain-routing";
import { RoutingRuleSelect } from "@/components/settings/domain-routing/routing-rule-select";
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
		<div className="space-y-5">
			<div className="rounded-2xl border border-line bg-surface p-4 sm:p-6"><div className="flex flex-wrap items-center justify-between gap-3"><p className="text-xs font-semibold uppercase tracking-wider text-accent-strong">MAIL · Inbound orchestration</p><Button type="button" variant="outline" size="sm" disabled={domains.isFetching} onClick={()=>void domains.refetch()}><RefreshCw className={`h-4 w-4 ${domains.isFetching?"animate-spin":""}`}/>Refresh domains</Button></div>
				<h1 className="text-2xl md:text-3xl font-medium text-fg">{t("routingAdmin.title")}</h1>
				<p className="mt-1 text-sm text-fg-muted">
					{t("routingAdmin.description")}
				</p>
			</div>

			<section className="grid gap-3 sm:grid-cols-2"><div className="rounded-2xl border border-line bg-surface p-4"><Mail className="mb-2 h-5 w-5 text-accent-strong"/><p className="text-xs text-fg-muted">Managed domains</p><p className="mt-1 text-2xl font-semibold text-fg">{domains.isLoading||domains.isError?"—":availableDomains.length}</p></div><div className="rounded-2xl border border-line bg-surface p-4"><ShieldCheck className="mb-2 h-5 w-5 text-accent-strong"/><p className="text-xs text-fg-muted">Routing enabled</p><p className="mt-1 text-2xl font-semibold text-fg">{domains.isLoading||domains.isError?"—":availableDomains.filter(d=>d.routingEnabled).length}</p></div></section>
			<section className="space-y-3">
				<div>
					<h2 className="text-base font-semibold text-fg">{t("routingAdmin.domain")}</h2>
					<p className="mt-1 text-sm text-fg-muted">{t("routingAdmin.chooseDomain")}</p>
				</div>
				<div className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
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

			{!domains.isError && selectedDomain && <DomainRouting key={selectedDomain.id} domain={selectedDomain} />}
		</div>
	);
}
