"use client";

import { Ban, Edit04, MailSend01, Trash2 } from "@/components/icons";
import { useLanguage } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import { ListRow } from "@/components/ui/list";
import { Tooltip } from "@/components/ui/tooltip";
import { formatUserDate } from "@/lib/time/utils";
import { ContactAvatar } from "./contact-avatar";
import type { ContactRowProps } from "./contacts-page-types";
import { CONTACT_COLUMNS } from "./contacts-page-utils";

export function ContactRow({ mailboxId, contact, onEmail, onEdit, onDelete, displayMode = "list" }: ContactRowProps) {
	const { t } = useLanguage();
	const label = contact.displayName ?? contact.email;

	return (
		<ListRow className={displayMode==="grid"?"group flex min-w-0 flex-col items-stretch gap-3 rounded-2xl border border-line bg-surface-subtle p-4 transition-shadow hover:shadow-sm":`${CONTACT_COLUMNS} group border-line-subtle px-3 py-3 transition-colors hover:bg-surface-subtle sm:px-5`}>
			<ContactAvatar
				mailboxId={mailboxId}
				address={contact.email}
				name={contact.displayName ?? ""}
				hasManagedAvatar={contact.hasAvatar}
				className={displayMode==="grid"?"h-12 w-12 rounded-2xl text-lg":undefined}
			/>
			<div className="min-w-0">
				<p className="flex items-center gap-2 truncate text-sm font-semibold text-fg">
					<span className="truncate">{label}</span>
					{contact.blocked && (
						<span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-danger-tint px-2 py-0.5 text-xs font-medium text-danger-strong">
							<Ban className="h-3 w-3" />
							{t("contact.blocked")}
						</span>
					)}
				</p>
				{contact.displayName && <p className="truncate no-font-mono text-sm text-fg-muted">{contact.email}</p>}
			</div>
			<span className={displayMode==="grid"?"text-xs text-fg-muted":"hidden text-sm text-fg-muted md:block"}>
				{displayMode==="grid"&&<span className="font-medium">{t("contact.lastSeen")}: </span>}
				{contact.lastSeenAt
					? formatUserDate(contact.lastSeenAt, { month: "short", day: "numeric", year: "numeric" })
					: "—"}
			</span>
			<div className={displayMode==="grid"?"mt-auto flex shrink-0 items-center gap-1 border-t border-line pt-2":"flex shrink-0 items-center gap-1"}>
				<Tooltip label={t("contacts.sendEmail", { name: label })}>
					<Button
						type="button"
						variant="ghost"
						size="sm"
						onClick={() => onEmail(contact)}
						aria-label={t("contacts.sendEmail", { name: label })}
					>
						<MailSend01 className="h-4 w-4" />
					</Button>
				</Tooltip>
				<Tooltip label={t("contacts.edit")}>
					<Button
						type="button"
						variant="ghost"
						size="sm"
						onClick={() => onEdit(contact)}
						aria-label={t("contacts.edit")}
					>
						<Edit04 className="h-4 w-4" />
					</Button>
				</Tooltip>
				<Tooltip label={t("contacts.delete")}>
					<Button
						type="button"
						variant="ghost"
						size="sm"
						onClick={() => onDelete(contact)}
						aria-label={t("contacts.delete")}
						className="hover:text-danger-strong"
					>
						<Trash2 className="h-4 w-4" />
					</Button>
				</Tooltip>
			</div>
		</ListRow>
	);
}
