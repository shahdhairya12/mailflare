"use client";

import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Search, UsersRound } from "@/components/icons";
import { useLanguage } from "@/components/language-provider";
import { useCompose } from "@/components/compose/compose-context";
import { useSelectedMailbox } from "@/components/mailbox-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { List } from "@/components/ui/list";
import { SectionRowSkeleton } from "@/components/page-skeletons";
import { mobilePrimaryActionClass } from "@/components/page-header-utils";
import { formatEmailAddress } from "@/lib/email/address";
import { ContactDeleteDialog } from "./contact-delete-dialog";
import { ContactEditDialog } from "./contact-edit-dialog";
import { ContactRow } from "./contact-row";
import { CONTACT_COLUMNS } from "./contacts-page-utils";
import type { ContactListItem } from "./contacts-page-types";
import { fetchContacts } from "./contacts-page-utils";
import { exportVisibleContacts, sortContacts, type ContactSort } from "./contacts-view-utils";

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

	const items = sortContacts((contacts.data ?? []).filter(item => !onlyBlocked || item.blocked), sort);
	function downloadContacts() {
		const url = URL.createObjectURL(new Blob([exportVisibleContacts(items)], { type: "text/vcard;charset=utf-8" }));
		const link = document.createElement("a"); link.href = url; link.download = "mail-contacts.vcf"; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
	}

	return (
		<div className="px-4 py-6 sm:px-6 lg:px-10">
		<div className="w-full max-w-5xl space-y-5">
			<div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-5">
				<div><p className="text-xs font-semibold uppercase tracking-wide text-accent-strong">Mail workspace</p><h1 className="mt-1 text-2xl font-semibold tracking-tight md:text-3xl">{t("contacts.title")}</h1></div>
				<Button type="button" className={mobilePrimaryActionClass} onClick={openCreate} disabled={!mailboxId}>
					<Plus className="h-4 w-4" />
					{t("contacts.add")}
				</Button>
			</div>

			<div className="relative">
				<Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
				<Input
					type="search"
					value={input}
					onChange={(event) => setInput(event.target.value)}
					placeholder={t("contacts.search")}
					aria-label={t("contacts.search")}
					className="bg-surface ps-9"
				/>
			</div>

			<div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface p-3"><span className="text-xs text-fg-muted">{items.length} visible contacts</span><div className="flex flex-wrap gap-2"><Button size="sm" variant={sort === "name" ? "default" : "outline"} aria-pressed={sort === "name"} onClick={() => setSort("name")}>Name</Button><Button size="sm" variant={sort === "recent" ? "default" : "outline"} aria-pressed={sort === "recent"} onClick={() => setSort("recent")}>Recent</Button><Button size="sm" variant={onlyBlocked ? "default" : "outline"} aria-pressed={onlyBlocked} onClick={() => setOnlyBlocked(v => !v)}>Blocked</Button><Button size="sm" variant="outline" onClick={downloadContacts} disabled={!items.length || contacts.isError || contacts.isFetching}>Export visible contacts</Button></div></div>
			<section className="space-y-3">
				{contacts.isLoading && <SectionRowSkeleton />}
				{contacts.isError && (
					<p role="alert" className="rounded-2xl border border-danger-line bg-danger-tint px-5 py-4 text-sm text-danger-strong">
						{t("contacts.loadFailed")} <Button size="sm" variant="outline" onClick={() => void contacts.refetch()}>Try again</Button>
					</p>
				)}
				{!contacts.isLoading && !contacts.isError && items.length === 0 && (
					<div className="flex flex-col items-center gap-2 rounded-2xl bg-white px-5 py-12 text-center">
						<UsersRound className="h-8 w-8 text-neutral-300" />
						<p className="text-sm font-medium text-neutral-700">
							{query || onlyBlocked ? t("contacts.emptySearch") : t("contacts.empty")}
						</p>
						{!query && <p className="text-xs text-neutral-500">{t("contacts.emptyHint")}</p>}
					</div>
				)}
				{items.length > 0 && (
					<List>
						<div className={`${CONTACT_COLUMNS} bg-white px-5 py-3 text-xs font-medium uppercase text-neutral-500`}>
							<span className="w-10" />
							<span>{t("common.name")}</span>
							<span className="hidden md:block">{t("contact.lastSeen")}</span>
							<span className="w-[7.5rem]" />
						</div>
						{items.map((contact) => (
							<ContactRow
								key={contact.id}
								mailboxId={mailboxId}
								contact={contact}
								onEmail={(item) => openComposer({ to: [formatEmailAddress(item.email, item.displayName)] })}
								onEdit={(item) => {
									setEditing(item);
									setEditOpen(true);
								}}
								onDelete={setDeleting}
							/>
						))}
					</List>
				)}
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
