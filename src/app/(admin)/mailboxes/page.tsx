"use client";

import { cn } from "@/lib/utils";
import { useSettingsHeaderClass } from "@/components/settings/settings-heading";
import { mobilePrimaryActionClass } from "@/components/page-header-utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Plus, Mail, Users, ShieldCheck, Search, RefreshCw } from "@/components/icons";
import { AdminWorkspaceOverview } from "@/components/admin-workspace-overview";
import { mailboxOverview, filterMailboxes, type MailboxFilter, type MailboxSort } from "@/lib/admin/workspace-overview";
import { useLanguage } from "@/components/language-provider";
import { useSettingsModal } from "@/components/settings/settings-modal-context";
import { Button } from "@/components/ui/button";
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
import { Select } from "@/components/ui/select";
import { List, ListRow } from "@/components/ui/list";
import { SectionRowSkeleton } from "@/components/page-skeletons";
import { clearMailboxesCache } from "@/components/mailbox-provider-utils";
import { ProgressiveAvatarImage } from "@/components/progressive-avatar-image";
import { authFetch } from "@/lib/auth/client";
import type { CurrentAccountResponse, Domain, MailboxOwner, MailboxesResponse } from "./types";
import { formatAccountDateTime } from "../accounts/utils";
import { getMailboxAddress, getMailboxesBase, getMailboxName } from "./utils";

const COLUMNS = "grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 md:grid-cols-[auto_minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]";
const STATUS_STYLES = {
	active: "bg-success-tint text-success",
	disabled: "bg-surface-muted text-fg-muted",
	pendingDeletion: "bg-danger-tint text-danger-strong",
};

export default function MailboxesPage() {
	const headerClass = useSettingsHeaderClass();
	const { t } = useLanguage();
	const qc = useQueryClient();
	const router = useRouter();
	const settingsModal = useSettingsModal();
	const routeBase = getMailboxesBase(usePathname());
	const base = settingsModal?.mailboxesBase ?? routeBase;
	const [displayName, setDisplayName] = useState("");
	const [localPart, setLocalPart] = useState("");
	const [domainId, setDomainId] = useState("");
	const [ownerUserId, setOwnerUserId] = useState("");
	const [mailboxType, setMailboxType] = useState<"personal" | "shared">("personal");
	const [createOpen, setCreateOpen] = useState(false);
	const [search, setSearch] = useState("");
	const [filter, setFilter] = useState<MailboxFilter>("all");
	const [filterDomain, setFilterDomain] = useState("");
	const [sort, setSort] = useState<MailboxSort>("name");

	const account = useQuery({
		queryKey: ["auth", "me"],
		queryFn: async () => {
			const res = await authFetch("/api/auth/me", { redirectOnUnauthorized: false });
			return (await res.json()) as CurrentAccountResponse;
		},
	});

	// Prefill empty create fields with the signed-in account when the dialog opens or the account loads.
	const accountUserId = account.data?.user?.id;
	const accountUserName = account.data?.user?.name;
	const [prefilledFor, setPrefilledFor] = useState({ accountUserId, accountUserName, createOpen });
	if (prefilledFor.accountUserId !== accountUserId || prefilledFor.accountUserName !== accountUserName || prefilledFor.createOpen !== createOpen) {
		setPrefilledFor({ accountUserId, accountUserName, createOpen });
		if (createOpen) {
			setDisplayName(displayName || accountUserName?.trim() || "");
			setOwnerUserId(ownerUserId || accountUserId || "");
		}
	}

	const accounts = useQuery({
		queryKey: ["accounts", "mailbox-owners"],
		queryFn: async () => {
			const res = await authFetch("/api/accounts");
			if (!res.ok) return { accounts: [] as MailboxOwner[] };
			return (await res.json()) as { accounts: MailboxOwner[] };
		},
		enabled: createOpen,
	});

	const domains = useQuery({
		queryKey: ["domains"],
		queryFn: async () => {
			const res = await authFetch("/api/domains");
			if (!res.ok) throw new Error("Unable to load domains");
			return (await res.json()) as { domains: Domain[] };
		},
	});

	const mailboxes = useQuery({
		queryKey: ["mailboxes"],
		queryFn: async () => {
			const res = await authFetch("/api/mailboxes");
			if (!res.ok) throw new Error("Unable to load mailboxes");
			return (await res.json()) as MailboxesResponse;
		},
	});

	// The domain list puts the primary domain first, so it is the preselected one.
	const selectedDomainId = domainId || (domains.data?.domains?.[0]?.id ?? "");

	const create = useMutation({
		mutationFn: async () => {
			const res = await authFetch("/api/mailboxes", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					domainId: selectedDomainId,
					...(mailboxType === "personal" ? { ownerUserId } : {}),
					localPart,
					displayName: displayName.trim(),
					type: mailboxType,
				}),
			});
			const json = (await res.json()) as { id?: string; error?: string };
			if (!res.ok) throw new Error(json.error ?? t("mailboxes.failed"));
			setDisplayName("");
			setLocalPart("");
			setDomainId("");
			setOwnerUserId("");
			return json.id;
		},
		onSuccess: (mailboxId) => {
			clearMailboxesCache();
			setCreateOpen(false);
			qc.invalidateQueries({ queryKey: ["mailboxes"] });
			if (mailboxType === "shared" && mailboxId) router.push(`${base}/${mailboxId}`);
			setMailboxType("personal");
		},
	});

	const domainMap = new Map(
		(domains.data?.domains ?? []).map((d) => [d.id, d.hostname]),
	);
	const mailboxOwners = [...(accounts.data?.accounts ?? [])];
	if (account.data?.user?.id && !mailboxOwners.some((owner) => owner.id === account.data?.user?.id)) {
		mailboxOwners.unshift({
			id: account.data.user.id,
			email: account.data.user.email ?? "",
			name: account.data.user.name ?? account.data.user.email ?? t("mailboxes.currentAccount"),
			role: "admin",
		});
	}

	const allMailboxes = (mailboxes.data?.mailboxes ?? []).map(item => ({...item, hostname:item.hostname ?? domainMap.get(item.domainId) ?? "?"}));
	const stats = mailboxOverview(allMailboxes);
	const visible = filterMailboxes(allMailboxes,search,filter,filterDomain,sort);
	const filterDomains = [...new Map(allMailboxes.map(item=>[item.domainId,item.hostname])).entries()].sort((a,b)=>a[1].localeCompare(b[1]));
	return (
		<div data-admin-workspace="mailboxes" className="min-w-0 space-y-6 pb-6">
			<div className={cn("flex flex-wrap items-center justify-between gap-5 rounded-3xl border border-line bg-linear-to-br from-accent-tint via-surface to-surface px-5 py-6 sm:px-8 sm:py-8", headerClass)}>
				<div className="min-w-0 flex-1"><p className="mb-3 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-accent-strong"><Mail className="h-4 w-4" aria-hidden="true" />Workspace administration</p><h1 className={settingsModal ? "text-xl font-semibold text-fg" : "text-3xl font-semibold tracking-tight text-fg md:text-4xl"}>{t("mailboxes.title")}</h1><p className="mt-1 text-sm text-fg-muted">Manage email identities, personal inboxes and shared team mailboxes.</p></div>
				<Dialog open={createOpen} onOpenChange={setCreateOpen}>
					<DialogTrigger asChild>
						<Button className={mobilePrimaryActionClass}>
							<Plus className="h-4 w-4" />
							{t("mailboxes.new")}
						</Button>
					</DialogTrigger>
					<DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
						<DialogHeader>
							<DialogTitle>{t("mailboxes.createTitle")}</DialogTitle>
							<DialogDescription>{t("mailboxes.createDescription")}</DialogDescription>
						</DialogHeader>
						<div className="space-y-4">
							{mailboxes.data?.canCreateShared && (
								<div className="space-y-2">
									<Label htmlFor="mailbox-type">{t("mailboxes.type")}</Label>
									<Select
										id="mailbox-type"
										value={mailboxType}
										onChange={(event) => setMailboxType(event.target.value as "personal" | "shared")}
										containerClassName="flex w-full rounded-none border-0 p-0"
										className="h-10 rounded-md border border-line bg-surface px-3 text-sm  focus-visible:border-focus"
									>
										<option value="personal">{t("mailboxes.personalInbox")}</option>
										<option value="shared">{t("mailboxes.sharedInbox")}</option>
									</Select>
								</div>
							)}
							{mailboxType === "personal" ? (
							<div className="space-y-2">
								<Label htmlFor="mailbox-owner">{t("mailboxes.account")}</Label>
								<Select
									id="mailbox-owner"
									value={ownerUserId}
									onChange={(event) => {
										const owner = mailboxOwners.find((item) => item.id === event.target.value);
										setOwnerUserId(event.target.value);
										if (owner) setDisplayName(owner.name);
									}}
									containerClassName="flex w-full rounded-none border-0 p-0"
										className="h-10 rounded-md border border-line bg-surface px-3 text-sm  focus-visible:border-focus"
								>
									{mailboxOwners.map((owner) => (
										<option key={owner.id} value={owner.id}>
											{owner.name} ({owner.email})
										</option>
									))}
								</Select>
							</div>
							) : (
								<p className="rounded-2xl bg-accent-tint px-4 py-3 text-sm text-accent-strong">
									{t("mailboxes.sharedHint")}
								</p>
							)}
							<div className="space-y-2">
								<Label htmlFor="mailbox-name">{t("common.name")}</Label>
								<Input
									id="mailbox-name"
									value={displayName}
									onChange={(event) => setDisplayName(event.target.value)}
									placeholder={t("mailboxes.namePlaceholder")}
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor="mailbox-username">{t("mailboxes.emailAddress")}</Label>
								<div className="flex h-10 overflow-hidden rounded-md border border-line bg-surface  focus-within:border-focus">
									<Input
										id="mailbox-username"
										value={localPart}
										onChange={(event) => setLocalPart(event.target.value)}
										placeholder={t("mailboxes.localPlaceholder")}
										className="min-w-0 flex-1 rounded-none border-0 shadow-none focus-visible:border-0"
									/>
									<span className="flex items-center text-sm text-fg-muted">@</span>
									<Select
										aria-label={t("accounts.domain")}
										containerClassName="max-w-[55%] rounded-none border-0 p-0"
						className="h-full rounded-none border-0 bg-transparent px-3 text-sm text-fg-body shadow-none"
										value={selectedDomainId}
										onChange={(event) => setDomainId(event.target.value)}
									>
										<option value="">{t("accounts.selectDomain")}</option>
										{(domains.data?.domains ?? []).map((domain) => (
											<option key={domain.id} value={domain.id}>
												{domain.hostname}
											</option>
										))}
									</Select>
								</div>
							</div>
							{create.isError && (
								<p role="alert" className="text-sm text-danger-strong">{(create.error as Error).message}</p>
							)}
							<Button
								onClick={() => create.mutate()}
								disabled={(mailboxType === "personal" && !ownerUserId) || !displayName.trim() || !selectedDomainId || !localPart || create.isPending}
							>
								{create.isPending ? t("accounts.creating") : t("mailboxes.createButton")}
							</Button>
						</div>
					</DialogContent>
				</Dialog>
			</div>
			<AdminWorkspaceOverview loading={mailboxes.isLoading} unavailable={mailboxes.isError} metrics={[
				{label:"Mailboxes",value:stats.total,detail:"Accessible identities",icon:Mail},
				{label:"Active",value:stats.active,detail:"Enabled mailboxes",icon:ShieldCheck},
				{label:"Shared",value:stats.shared,detail:"Team inboxes",icon:Users},
				{label:"Disabled",value:stats.disabled,detail:stats.pending ? stats.pending+" pending removal" : "Disabled identities",icon:Mail}
			]}/>
			<section className="space-y-4 rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-5">
				<div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-lg font-semibold tracking-tight text-fg">Mailbox directory</h2><p className="text-xs text-fg-muted">{mailboxes.isLoading||mailboxes.isError?"Mailbox records":visible.length+" of "+stats.total+" mailboxes"}</p></div><Button type="button" variant="outline" size="sm" disabled={mailboxes.isFetching} onClick={()=>void mailboxes.refetch()}><RefreshCw className={cn("h-4 w-4",mailboxes.isFetching&&"animate-spin")}/>Refresh</Button></div>
				<div className="flex flex-wrap items-center gap-2">
					<div className="relative min-w-[12rem] flex-1"><Search className="pointer-events-none absolute start-3 top-3 h-4 w-4 text-fg-muted"/><Input aria-label="Search mailboxes" placeholder="Search name or email" className="ps-9" value={search} onChange={e=>setSearch(e.target.value)}/></div>
					<Select aria-label="Mailbox status or type" value={filter} onChange={e=>setFilter(e.target.value as MailboxFilter)}><option value="all">All mailboxes</option><option value="active">Active</option><option value="disabled">Disabled</option><option value="pendingDeletion">Pending removal</option><option value="personal">Personal</option><option value="shared">Shared</option></Select>
					<Select aria-label="Filter domain" value={filterDomain} onChange={e=>setFilterDomain(e.target.value)}><option value="">All domains</option>{filterDomains.map(([id,host])=><option key={id} value={id}>{host}</option>)}</Select>
					<Select aria-label="Sort mailboxes" value={sort} onChange={e=>setSort(e.target.value as MailboxSort)}><option value="name">Name A–Z</option><option value="email">Email A–Z</option><option value="activity">Recent sign-in</option></Select>
				</div>
				{mailboxes.isLoading ? <SectionRowSkeleton/> : mailboxes.isError ? <div role="alert" className="rounded-xl border border-danger-line bg-danger-tint p-4 text-sm text-danger-strong">Unable to load mailboxes. <Button type="button" size="sm" variant="outline" onClick={()=>void mailboxes.refetch()}>Retry</Button></div> : visible.length===0 ? <div className="rounded-xl border border-dashed border-line p-8 text-center"><Mail className="mx-auto mb-3 h-8 w-8 text-fg-muted"/><p className="font-medium text-fg">{stats.total===0?t("mailboxes.none"):"No matching mailboxes"}</p><p className="mt-1 text-sm text-fg-muted">{stats.total===0?"Create an email identity to get started.":"Try a different search or reset your filters."}</p><Button type="button" variant="outline" className="mt-4" onClick={()=>{if(stats.total===0)setCreateOpen(true);else{setSearch("");setFilter("all");setFilterDomain("");setSort("name");}}}>{stats.total===0?t("mailboxes.new"):"Reset filters"}</Button></div>:null}
				{!mailboxes.isLoading&&!mailboxes.isError&&visible.length>0&&<List className="gap-0 overflow-hidden rounded-xl border border-line bg-surface">
					<div className={`${COLUMNS} bg-surface-muted px-4 py-3 text-xs font-semibold uppercase tracking-wide text-fg-muted sm:px-5`}>
						<span className="w-10" /><span>{t("common.name")}</span><span className="hidden md:block">{t("mailboxes.type")}</span><span className="hidden md:block">{t("accounts.colStatus")}</span><span className="hidden md:block">{t("accounts.colLastSignIn")}</span>
					</div>
					{visible.map((mailbox) => {
						const mailboxWithHostname = {
							...mailbox,
							hostname: mailbox.hostname ?? domainMap.get(mailbox.domainId) ?? "?",
						};

						return (
							<ListRow key={mailbox.id} asChild className={`${COLUMNS} rounded-none border-0 border-t border-line bg-surface px-4 py-4 sm:px-5`}>
								<Link
									href={`${base}/${mailbox.id}`}
									className="group transition-colors hover:bg-surface-muted focus-visible:outline-focus"
								>
									<span className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-accent-tint text-sm font-semibold text-accent-strong">
										{getMailboxName(mailboxWithHostname).trim().charAt(0).toUpperCase() || "?"}
										{mailbox.hasAvatar && (
											<ProgressiveAvatarImage
												src={`/api/mailboxes/${mailbox.id}/avatar`}
												alt={t("mailboxes.profileAlt", { name: getMailboxName(mailboxWithHostname) })}
												className="absolute inset-0 h-full w-full object-cover"
											/>
										)}
									</span>
									<span className="min-w-0">
										<span className="flex min-w-0 items-center gap-2">
											<span className="block truncate text-sm font-semibold text-fg">
												{getMailboxName(mailboxWithHostname)}
											</span>
										</span>
										<span className="block truncate no-font-mono text-sm text-fg-muted">
											{getMailboxAddress(mailboxWithHostname)}
										</span><span className="mt-1 flex flex-wrap gap-1 text-xs md:hidden"><span className="rounded-md bg-surface-muted px-2 py-0.5 text-fg-muted">{mailbox.type==="shared"?t("mailboxes.sharedInbox"):t("mailboxes.personalInbox")}</span><span className={`rounded-md px-2 py-0.5 ${STATUS_STYLES[mailbox.status??"active"]}`}>{t(`accounts.status.${mailbox.status??"active"}`,{date:""})}</span></span>
									</span>
									<span className="hidden md:block">
										<span className={`rounded-full px-2 py-0.5 text-xs font-medium ${mailbox.type === "shared" ? "bg-accent-tint text-accent-strong" : "bg-surface-muted text-fg-muted"}`}>
											{mailbox.type === "shared" ? t("mailboxes.sharedInbox") : t("mailboxes.personalInbox")}
										</span>
									</span>
									<span className="hidden md:block">
										<span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[mailbox.status ?? "active"]}`}>
											{t(`accounts.status.${mailbox.status ?? "active"}`, { date: "" })}
										</span>
									</span>
									<span className="hidden text-sm text-fg-muted md:block">
										{mailbox.type === "shared" ? "—" : mailbox.lastSignInAt ? formatAccountDateTime(mailbox.lastSignInAt) : t("accounts.neverSignedIn")}
									</span>
								</Link>
							</ListRow>
						);
					})}
				</List>}
			</section>
		</div>
	);
}
