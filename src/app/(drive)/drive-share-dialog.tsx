"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Copy, Link2, X } from "@/components/icons";
import { useLanguage } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { authFetch } from "@/lib/auth/client";
import type { DriveItemDto, DriveShareDto, DriveShareRole } from "@/lib/drive/types";
import { Select } from "@/components/ui/select";

const selectClass = "h-10 text-sm";

export function DriveShareDialog({ item, onClose, onChanged }: { item: DriveItemDto | null; onClose: () => void; onChanged: () => void }) {
	const { t } = useLanguage();
	const [shares, setShares] = useState<DriveShareDto[]>([]);
	const [linkToken, setLinkToken] = useState<string | null>(null);
	const [email, setEmail] = useState("");
	const [role, setRole] = useState<DriveShareRole>("view");
	const [busy, setBusy] = useState(false);
	const [ready, setReady] = useState(false);
	const [reload, setReload] = useState(0);
	const id = item?.id;

	// Clear the previous item's sharing state as soon as a different item (or language) is shown.
	const [loadedFor, setLoadedFor] = useState({ id, t });
	if (loadedFor.id !== id || loadedFor.t !== t) {
		setLoadedFor({ id, t });
		setShares([]); setLinkToken(null); setEmail(""); setReady(false);
	}

	useEffect(() => {
		if (!id) return;
		// A slow response for an earlier item must not fill in the item shown now.
		let active = true;
		void authFetch(`/api/drive/items/${id}/shares`).then(async (response) => {
			if (!response.ok) {
				if (active) toast.error(t("drive.shareFailed"));
				return;
			}
			const data = await response.json() as { shares: DriveShareDto[]; linkToken: string | null };
			if (!active) return;
			setShares(data.shares);
			setLinkToken(data.linkToken);
			setReady(true);
		}).catch(() => {
			if (active) toast.error(t("drive.shareFailed"));
		});
		return () => { active = false; };
	}, [id, t, reload]);

	async function request(input: string, init: RequestInit) {
		setBusy(true);
		try {
			const response = await authFetch(input, init);
			const data = await response.json().catch(() => ({})) as { shares?: DriveShareDto[]; linkToken?: string | null; error?: string; notification?: "sent" | "failed" };
			if (!response.ok) { toast.error(data.error ?? t("drive.shareFailed")); return null; }
			onChanged();
			return data;
		} catch {
			toast.error(t("drive.shareFailed"));
			return null;
		} finally { setBusy(false); }
	}

	async function addPerson(event: React.FormEvent) {
		event.preventDefault();
		if (!item || !email.trim() || !ready || busy) return;
		const data = await request(`/api/drive/items/${item.id}/shares`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, role }) });
		if (data?.shares) { setShares(data.shares); if (data.notification === "failed") toast.error(data.error ?? "Invitation email failed"); else { setEmail(""); if (data.notification === "sent") toast.success("Invitation sent"); } }
	}

	async function removePerson(shareId: string) {
		if (!item || !ready || busy) return;
		const data = await request(`/api/drive/items/${item.id}/shares?shareId=${encodeURIComponent(shareId)}`, { method: "DELETE" });
		if (data?.shares) setShares(data.shares);
	}

	async function toggleLink() {
		if (!item) return;
		const data = await request(`/api/drive/items/${item.id}/link`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ enabled: !linkToken }) });
		if (data) setLinkToken(data.linkToken ?? null);
	}

	const linkUrl = linkToken ? `${window.location.origin}/d/${linkToken}` : "";

	return (
		<Dialog open={!!item} onOpenChange={(open) => { if (!open && !busy) onClose(); }}>
			<DialogContent className="max-h-[calc(100dvh-2rem)] w-[min(640px,calc(100vw-24px))] max-w-none overflow-y-auto rounded-3xl border border-line bg-surface p-5 sm:p-6">
				<DialogHeader><DialogTitle className="pr-6 truncate">{t("drive.shareTitle", { name: item?.name ?? "" })}</DialogTitle></DialogHeader>
				{!ready && <div role="status" className="flex items-center justify-between gap-2 rounded-xl border border-line bg-surface-subtle p-3 text-sm text-fg-muted">Loading sharing settings…<Button size="sm" variant="outline" onClick={() => setReload(n => n + 1)}>Retry</Button></div>}
				<p className="text-sm text-fg-muted">Invite any email address. External recipients receive a private 30-day link; forwarding it grants the same access. Only owners can manage invitations.</p>
				<form onSubmit={addPerson} className="grid gap-2 rounded-2xl border border-line bg-surface-subtle p-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
					<Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder={t("drive.shareEmail")} aria-label={t("drive.shareEmail")} />
					<Select value={role} onChange={(event) => setRole(event.target.value as DriveShareRole)} className={selectClass} aria-label={t("drive.peopleWithAccess")}>
						<option value="view">{t("drive.canView")}</option>
						<option value="edit">{t("drive.canEdit")}</option>
					</Select>
					<Button type="submit" disabled={!ready || busy || !email.trim()}>{t("drive.shareAdd")}</Button>
				</form>
				<h3 className="mb-2 mt-6 text-sm font-medium text-fg">{t("drive.peopleWithAccess")}</h3>
				{shares.length === 0 ? <p className="text-sm text-fg-muted">{t("drive.noPeople")}</p> : (
					<ul className="space-y-1">
						{shares.map((share) => (
							<li key={share.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-line-subtle bg-surface-subtle p-3 text-sm hover:bg-surface-muted">
								<span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent-tint font-semibold text-accent-strong">{share.email.charAt(0).toUpperCase()}</span><span className="min-w-0 flex-1"><span className="block truncate font-medium text-fg">{share.name}</span><span className="block truncate text-xs text-fg-muted">{share.email}</span></span>
								<span className="shrink-0 text-xs text-fg-muted">{share.role === "edit" ? t("drive.canEdit") : t("drive.canView")}{!share.userId && <span className="block">Guest · {share.expiresAt ? "Expires " + new Date(share.expiresAt).toLocaleDateString() : "30-day link"}</span>}</span>
								<Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => { setEmail(share.email); setRole(share.role); }}>Change / resend</Button>
								<button type="button" onClick={() => void removePerson(share.id)} disabled={!ready || busy} aria-label={t("drive.remove")} className="rounded-full p-1 text-fg-muted hover:bg-neutral-200"><X size={14} /></button>
							</li>
						))}
					</ul>
				)}
				<h3 className="mb-2 mt-6 text-sm font-medium text-fg">{t("drive.generalAccess")}</h3>
				<div className="flex items-center gap-3 rounded-2xl border border-line bg-surface-subtle p-4 text-sm">
					<Link2 size={18} className="shrink-0 text-fg-muted" />
					<span className="min-w-0 flex-1 text-neutral-700">{linkToken ? t("drive.linkOn") : t("drive.linkOff")}</span>
					<Button type="button" variant="outline" size="sm" disabled={!ready || busy} onClick={() => void toggleLink()}>{linkToken ? t("drive.linkDisable") : t("drive.linkEnable")}</Button>
				</div>
				{linkToken && (
					<div className="mt-2 flex flex-wrap gap-2">
						<Input readOnly value={linkUrl} onFocus={(event) => event.currentTarget.select()} aria-label={t("drive.copyLink")} />
						<Button type="button" variant="outline" onClick={() => { void navigator.clipboard.writeText(linkUrl).then(() => toast.success(t("drive.linkCopied"))).catch(() => toast.error("Copy failed. Select and copy the link manually.")); }}><Copy size={16} />{t("drive.copyLink")}</Button>
						<Button asChild variant="outline"><a href={linkUrl} target="_blank" rel="noopener noreferrer">Open link</a></Button>
					</div>
				)}
			</DialogContent>
		</Dialog>
	);
}
