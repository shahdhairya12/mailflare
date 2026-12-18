"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { Plus, Search, UsersRound, Download, Ban, Clock3 } from "@/components/icons";
import { useLanguage } from "@/components/language-provider";
import { useCompose } from "@/components/compose/compose-context";
import { useSelectedMailbox } from "@/components/mailbox-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { List } from "@/components/ui/list";
import { SectionRowSkeleton } from "@/components/page-skeletons";

import { formatEmailAddress } from "@/lib/email/address";
import { ContactDeleteDialog } from "./contact-delete-dialog";
import { ContactEditDialog } from "./contact-edit-dialog";
import { ContactRow } from "./contact-row";
import { CONTACT_COLUMNS } from "./contacts-page-utils";
import type { ContactListItem } from "./contacts-page-types";
import { fetchContacts } from "./contacts-page-utils";
import { exportVisibleContacts, sortContacts, summarizeContactResults, type ContactSort } from "./contacts-view-utils";

const SEARCH_DEBOUNCE_MS = 250;

export function ContactsPage() {
	const { t } = useLanguage();
	const queryClient = useQueryClient();
	const { selectedMailbox } = useSelectedMailbox();
	const { openComposer } = useCompose();
	const mailboxId = selectedMailbox?.id ?? "";
	const [input, setInput] = useState("");
	const [query, setQuery] = useState("");
	const [sort, setSort] = useState<ContactSort>("name");
	const [onlyBlocked, setOnlyBlocked] = useState(false);
	const [displayMode, setDisplayMode] = useState<"list" | "grid">("list");
	const [editOpen, setEditOpen] = useState(false);
	const [editing, setEditing] = useState<ContactListItem | null>(null);
	const [deleting, setDeleting] = useState<ContactListItem | null>(null);

	useEffect(() => {
		const timer = setTimeout(() => setQuery(input.trim()), SEARCH_DEBOUNCE_MS);
		return () => clearTimeout(timer);
	}, [input]);

	const contacts = useQuery({
		queryKey: ["contacts", mailboxId, query],
		enabled: !!mailboxId,
		queryFn: () => fetchContacts(mailboxId, query),
	});

	function refresh() {
		void queryClient.invalidateQueries({ queryKey: ["contacts", mailboxId] });
	}

	function openCreate() {
		setEditing(null);
		setEditOpen(true);
	}

	const records = contacts.data;
	const summary = useMemo(() => summarizeContactResults(records ?? []), [records]);
	const items = useMemo(() => sortContacts((records ?? []).filter(item => !onlyBlocked || item.blocked), sort), [records, onlyBlocked, sort]);
	function downloadContacts() {
		const url = URL.createObjectURL(new Blob([exportVisibleContacts(items)], { type: "text/vcard;charset=utf-8" }));
		const link = document.createElement("a"); link.href = url; link.download = "mail-contacts.vcf"; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
	}

	return (
		<div className="px-3 py-4 sm:px-5 lg:px-8">
		<div className="mx-auto w-full max-w-7xl space-y-4">
			<header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-6">
				<div className="flex min-w-0 items-center gap-3 sm:gap-4"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-accent-tint text-accent-strong"><UsersRound className="h-6 w-6" /></span><div className="min-w-0"><h1 className="text-2xl font-semibold tracking-tight text-fg sm:text-3xl">{t("contacts.title")}</h1><p className="mt-1 text-sm text-fg-muted">{t("contacts.description")}</p></div></div>
				<div className="flex flex-wrap gap-2"><Button asChild variant="outline"><Link href="/settings/import">{t("import.title")}</Link></Button><Button type="button" onClick={openCreate} disabled={!mailboxId}><Plus className="h-4 w-4" />{t("contacts.add")}</Button></div>
			</header>
			<div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3" aria-label="Loaded contact summary">
				{[{label:"Loaded contacts",value:summary.total,Icon:UsersRound},{label:"Blocked",value:summary.blocked,Icon:Ban},{label:"Last seen recorded",value:summary.seen,Icon:Clock3}].map(({label,value,Icon})=><div key={label} className="rounded-2xl border border-line bg-surface p-3 sm:p-4"><div className="flex items-center gap-2 text-xs font-medium text-fg-muted"><Icon className="h-4 w-4 shrink-0" />{label}</div><p className="mt-2 text-2xl font-semibold tabular-nums text-fg">{!mailboxId || contacts.isLoading || contacts.isError ? "—" : value}</p></div>)}
			</div>
			<section className="overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
				<div className="space-y-3 border-b border-line p-3 sm:p-4">
					<div className="flex flex-wrap items-center gap-2">
						<div className="relative min-w-[180px] flex-1"><Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-muted"/><Input type="search" value={input} onChange={event=>setInput(event.target.value)} placeholder={t("contacts.search")} aria-label={t("contacts.search")} className="h-10 rounded-xl bg-surface-subtle ps-9" /></div>
						<Button size="sm" variant="outline" onClick={downloadContacts} disabled={!items.length || contacts.isError || contacts.isFetching || input.trim() !== query}><Download className="h-4 w-4"/>Export visible contacts</Button>
					</div>
					<div className="flex flex-wrap items-center justify-between gap-2"><div className="flex flex-wrap items-center gap-2">
						<div className="inline-flex rounded-xl border border-line bg-surface-subtle p-1" role="group" aria-label="Contact filter"><Button size="sm" variant={!onlyBlocked?"default":"ghost"} aria-pressed={!onlyBlocked} onClick={()=>setOnlyBlocked(false)}>All</Button><Button size="sm" variant={onlyBlocked?"default":"ghost"} aria-pressed={onlyBlocked} onClick={()=>setOnlyBlocked(true)}>Blocked</Button></div>
						<div className="inline-flex rounded-xl border border-line bg-surface-subtle p-1" role="group" aria-label="Contact sorting"><Button size="sm" variant={sort==="name"?"default":"ghost"} aria-pressed={sort==="name"} onClick={()=>setSort("name")}>{t("common.name")}</Button><Button size="sm" variant={sort==="recent"?"default":"ghost"} aria-pressed={sort==="recent"} onClick={()=>setSort("recent")}>Recent</Button></div>
					</div><div className="flex flex-wrap items-center gap-2"><span className="text-xs text-fg-muted" aria-live="polite">{contacts.isFetching?"Loading…":contacts.isError || !mailboxId ? "—" : items.length+" visible contacts"}</span><div className="inline-flex rounded-xl border border-line bg-surface-subtle p-1" role="group" aria-label="Contact layout"><Button size="sm" variant={displayMode==="list"?"default":"ghost"} aria-pressed={displayMode==="list"} onClick={()=>setDisplayMode("list")}>List</Button><Button size="sm" variant={displayMode==="grid"?"default":"ghost"} aria-pressed={displayMode==="grid"} onClick={()=>setDisplayMode("grid")}>Grid</Button></div></div></div>
				</div>
				<div className="p-2 sm:p-3" aria-busy={contacts.isFetching}>
					{contacts.isLoading && <SectionRowSkeleton />}
					{contacts.isError && <p role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-danger-line bg-danger-tint p-4 text-sm text-danger-strong">{t("contacts.loadFailed")}<Button size="sm" variant="outline" onClick={()=>void contacts.refetch()}>Try again</Button></p>}
					{!contacts.isLoading && !contacts.isError && items.length===0 && <div className="mx-auto flex max-w-lg flex-col items-center gap-3 px-5 py-12 text-center"><span className="grid h-16 w-16 place-items-center rounded-2xl bg-accent-tint text-accent-strong"><UsersRound className="h-7 w-7"/></span><p className="font-medium text-fg">{query||onlyBlocked?t("contacts.emptySearch"):t("contacts.empty")}</p>{!query&&!onlyBlocked&&<><p className="text-sm text-fg-muted">{t("contacts.emptyHint")}</p><Button onClick={openCreate} disabled={!mailboxId}><Plus className="h-4 w-4"/>{t("contacts.add")}</Button></>}{(query||onlyBlocked)&&<Button variant="outline" onClick={()=>{setInput("");setQuery("");setOnlyBlocked(false);}}>Clear filters</Button>}</div>}
					{!contacts.isError && items.length>0 && <List className={displayMode==="grid"?"grid grid-cols-1 gap-3 border-0 bg-transparent [&>*:first-child]:rounded-2xl [&>*:last-child]:rounded-2xl sm:grid-cols-2 xl:grid-cols-3":"overflow-hidden rounded-xl border border-line"}>
						{displayMode==="list"&&<div className={`${CONTACT_COLUMNS} border-b border-line bg-surface-subtle px-3 py-3 text-xs font-semibold uppercase tracking-wide text-fg-muted sm:px-5`}><span className="w-9"/><span>{t("common.name")}</span><span className="hidden md:block">{t("contact.lastSeen")}</span><span className="w-[7.5rem]"/></div>}
						{items.map(contact=><ContactRow key={contact.id} mailboxId={mailboxId} contact={contact} displayMode={displayMode} onEmail={item=>openComposer({to:[formatEmailAddress(item.email,item.displayName)]})} onEdit={item=>{setEditing(item);setEditOpen(true);}} onDelete={setDeleting}/>)}
					</List>}
				</div>
			</section>
		</div>

			<ContactEditDialog
				mailboxId={mailboxId}
				contact={editing}
				open={editOpen}
				onOpenChange={setEditOpen}
				onSaved={refresh}
			/>
			<ContactDeleteDialog
				mailboxId={mailboxId}
				contact={deleting}
				onOpenChange={(open) => {
					if (!open) setDeleting(null);
				}}
				onDeleted={refresh}
			/>
		</div>
	);
}
