"use client";

import { Button, Input, Label, Skeleton, Textarea } from "@/design-system";
import { appendSignaturePhoto, buildSignaturePhoto, SIGNATURE_MAX_LENGTH } from "@/lib/email/signature-photo";
import { useState } from "react";
import { useLanguage } from "@/components/language-provider";
import { useSelectedMailbox } from "@/components/mailbox-provider";
import { isHtmlSignature } from "@/components/compose/rich-text-utils";
import { EmailHtmlRenderer } from "@/components/messages/email-html-renderer";
import { updateMailboxSignature } from "./utils";

export function MailboxSignatureForm() {
	const { t } = useLanguage();
	const { selectedMailbox, setSelectedMailbox, isLoading } = useSelectedMailbox();
	const [signature, setSignature] = useState(selectedMailbox?.signature ?? "");
	const [savedSignature, setSavedSignature] = useState(selectedMailbox?.signature ?? "");
	const [status, setStatus] = useState<string | null>(null);
	const [saving, setSaving] = useState(false);
	const [photoUrl, setPhotoUrl] = useState("");
	const [photoAlt, setPhotoAlt] = useState("");
	const [photoError, setPhotoError] = useState<string | null>(null);
	const [syncedMailbox, setSyncedMailbox] = useState({ id: selectedMailbox?.id, signature: selectedMailbox?.signature });

	if (syncedMailbox.id !== selectedMailbox?.id || syncedMailbox.signature !== selectedMailbox?.signature) {
		const nextSignature = selectedMailbox?.signature ?? "";
		setSyncedMailbox({ id: selectedMailbox?.id, signature: selectedMailbox?.signature });
		setSignature(nextSignature);
		setSavedSignature(nextSignature);
		setStatus(null);
		setPhotoUrl("");
		setPhotoAlt("");
		setPhotoError(null);
	}

	async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (!selectedMailbox || selectedMailbox.permission !== "full_access" || saving || signature.length > SIGNATURE_MAX_LENGTH) return;
		setSaving(true);
		setStatus(null);
		try {
			const saved = await updateMailboxSignature(selectedMailbox.id, signature);
			setSignature(saved);
			setSavedSignature(saved);
			setSelectedMailbox({ ...selectedMailbox, signature: saved });
			setStatus(t("common.saved"));
		} catch (error) {
			setStatus(error instanceof Error ? error.message : t("settings.signature.failed"));
		} finally {
			setSaving(false);
		}
	}

	if (!isLoading && !selectedMailbox) return <p className="text-sm text-fg-muted">{t("settings.signature.selectInbox")}</p>;
	if (isLoading || !selectedMailbox) {
		return (
			<div className="space-y-4">
				<div className="space-y-2">
					<Skeleton className="h-4 w-56" />
					<Skeleton className="h-36 w-full" />
					<p className="text-xs leading-5 text-fg-muted">{t("settings.signature.hint")}</p>
				</div>
				<Button type="button" disabled>{t("settings.signature.save")}</Button>
			</div>
		);
	}

	const address = `${selectedMailbox.localPart}@${selectedMailbox.hostname}`;
	const canManage = selectedMailbox.permission === "full_access";

	return (
		<form onSubmit={onSubmit} className="space-y-4">
			<div className="space-y-2">
				<Label htmlFor="mailboxSignature">{t("settings.signature.for", { address })}</Label>
				<Textarea
					id="mailboxSignature"
					value={signature}
					onChange={(event) => setSignature(event.target.value)}
					placeholder={t("settings.signature.placeholder")}
					rows={8}
					maxLength={SIGNATURE_MAX_LENGTH}
					disabled={!canManage || saving}
				/>
				<p className="text-xs leading-5 text-fg-muted">
					{t("settings.signature.hint")}
				</p>
			</div>
			<p className="text-xs tabular-nums text-fg-muted">{signature.length.toLocaleString()} / {SIGNATURE_MAX_LENGTH.toLocaleString()}</p>
			<div className="space-y-3 rounded-xl border border-line bg-surface-subtle p-4">
				<Label htmlFor="signaturePhotoUrl">{t("settings.signature.photoUrl")}</Label>
				<Input id="signaturePhotoUrl" inputMode="url" value={photoUrl} placeholder="https://assets.example.com/photo.png" disabled={!canManage || saving} onChange={(event) => { setPhotoUrl(event.target.value); setPhotoError(null); }} />
				<Label htmlFor="signaturePhotoAlt">{t("settings.signature.photoAlt")}</Label>
				<Input id="signaturePhotoAlt" value={photoAlt} maxLength={200} disabled={!canManage || saving} onChange={(event) => setPhotoAlt(event.target.value)} />
				<p className="text-xs leading-5 text-fg-muted">{t("settings.signature.photoHint")}</p>
				<Button type="button" variant="outline" disabled={!canManage || saving || !photoUrl.trim()} onClick={() => {
					const image = buildSignaturePhoto(photoUrl, photoAlt);
					if (!image) { setPhotoError(t("settings.signature.invalidPhoto")); return; }
					const next = appendSignaturePhoto(signature, image, isHtmlSignature(signature));
					if (next.length > SIGNATURE_MAX_LENGTH) { setPhotoError(t("settings.signature.tooLong")); return; }
					setSignature(next);
					setPhotoUrl("");
					setPhotoAlt("");
					setPhotoError(null);
				}}>
					{t("settings.signature.addPhoto")}
				</Button>
				{photoError && <p role="alert" className="text-sm text-danger">{photoError}</p>}
			</div>
			{isHtmlSignature(signature) && (
				<div className="space-y-2">
					<p className="text-xs font-medium text-fg-muted">{t("settings.signature.preview")}</p>
					<EmailHtmlRenderer
						className="rounded-xl border border-line bg-surface p-4 text-sm text-fg"
						html={signature}
					/>
				</div>
			)}
			<div className="flex items-center gap-3">
				<Button type="submit" disabled={!canManage || saving || signature.length > SIGNATURE_MAX_LENGTH || signature.trim() === savedSignature}>
					{saving ? t("common.saving") : t("settings.signature.save")}
				</Button>
				{!canManage && <p className="text-sm text-fg-muted">{t("settings.signature.needFullAccess")}</p>}
				{status && <p role="status" className="text-sm text-fg-muted">{status}</p>}
			</div>
		</form>
	);
}
