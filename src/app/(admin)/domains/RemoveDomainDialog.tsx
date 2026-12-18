"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useLanguage } from "@/components/language-provider";
import { Button, Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, Input, Label, Select } from "@/design-system";
import type { DomainDeletionPreview } from "@/lib/domains/deletion-types";
import { requestJson } from "./api";
import { defaultRemovalChoice, toRemovalChoices } from "./remove-domain-utils";
import type { RemoveDomainDialogProps } from "./types";

/** Asks what happens to each mailbox, then starts immediate removal. Mounted only while open. */
export default function RemoveDomainDialog({ domain, busy, onClose, onConfirm }: RemoveDomainDialogProps) {
	const { t } = useLanguage();
	const [picked, setPicked] = useState<Record<string, string>>({});
	const [typed, setTyped] = useState("");
	const preview = useQuery({
		queryKey: ["domain-deletion", domain.id],
		queryFn: () => requestJson<DomainDeletionPreview>(`/api/domains/${domain.id}/deletion`, "GET"),
		gcTime: 0,
	});
	const mailboxes = preview.data?.mailboxes ?? [];
	const valueOf = (mailbox: (typeof mailboxes)[number]) => picked[mailbox.id] ?? defaultRemovalChoice(mailbox);
	const complete = !!preview.data && !preview.isError && !preview.isFetching && mailboxes.every((mailbox) => valueOf(mailbox) !== "");
	const confirmed = typed.trim().toLowerCase() === domain.hostname.toLowerCase();

	return (
		<Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}>
			<DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-lg">
				<DialogHeader>
					<DialogTitle>{t("domains.removeDomain")}</DialogTitle>
					<DialogDescription>Remove {domain.hostname} now. Deleted mailboxes and their mail cannot be recovered. Mailboxes you choose to move will be moved first. Large mailboxes may require continued cleanup.</DialogDescription>
				</DialogHeader>
				{preview.isLoading && <p className="text-sm text-fg-muted">{t("common.loading")}</p>}
				{preview.isError && <div role="alert" className="space-y-2 rounded-xl border border-danger-line bg-danger-tint p-3"><p className="text-sm text-danger-strong">{preview.error.message}</p><Button variant="outline" size="sm" type="button" disabled={busy || preview.isFetching} onClick={() => void preview.refetch()}>Retry mailbox check</Button></div>}
				{mailboxes.map((mailbox) => (
					<div key={mailbox.id} className="space-y-1">
						<Label htmlFor={`remove-${mailbox.id}`} className="break-all">{mailbox.address}</Label>
						<Select
							id={`remove-${mailbox.id}`} disabled={busy}
							value={valueOf(mailbox)}
							onChange={(event) => setPicked((current) => ({ ...current, [mailbox.id]: event.target.value }))}
							placeholder={t("domains.removeChoose")}
						>
							{mailbox.targets.map((target) => (
								<option key={target.id} value={target.id}>{t("domains.removeMoveTo", { host: target.hostname })}</option>
							))}
							{!mailbox.isPrimaryMailbox && <option value="delete">{t("domains.removeDeleteMailbox")}</option>}
						</Select>
						{mailbox.isPrimaryMailbox && (
							<p className="text-xs text-fg-muted">
								{t(mailbox.targets.length > 0 ? "domains.removePrimaryMailbox" : "domains.removePrimaryBlocked")}
							</p>
						)}
						{mailbox.isLoginAddress && valueOf(mailbox) !== "" && (
							<p className="text-xs text-fg-muted">
								{t(valueOf(mailbox) === "delete" ? "domains.removeLoginDeleted" : "domains.removeLoginMoves")}
							</p>
						)}
					</div>
				))}
				{!!preview.data?.removedAliases.length && (
					<p className="break-all text-sm text-fg-muted">{t("domains.removeAliases", { aliases: preview.data.removedAliases.join(", ") })}</p>
				)}
				<div className="space-y-1">
					<Label htmlFor="remove-confirm">{t("domains.removeTypeHost", { host: domain.hostname })}</Label>
					<Input id="remove-confirm" disabled={busy} value={typed} autoComplete="off" autoCapitalize="none" spellCheck={false} onChange={(event) => setTyped(event.target.value)} />
				</div>
				<div className="flex flex-wrap justify-end gap-2">
					<Button type="button" variant="ghost" onClick={onClose} disabled={busy}>{t("common.cancel")}</Button>
					<Button
						type="button"
						variant="destructive"
						disabled={busy || !complete || !confirmed}
						onClick={() => onConfirm(toRemovalChoices(mailboxes, valueOf), typed.trim())}
					>
						{busy ? "Removing domain…" : "Delete domain now"}
					</Button>
				</div>
			</DialogContent>
		</Dialog>
	);
}
