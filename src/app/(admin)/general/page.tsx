"use client";

import { useEffect, useState } from "react";
import { AdminWorkspaceOverview } from "@/components/admin-workspace-overview";
import { useLanguage } from "@/components/language-provider";
import { Mail, HardDrive, Settings } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { loadGeneralSettings, saveGeneralSettings } from "./utils";

export default function GeneralSettingsPage() {
	const { t } = useLanguage();
	const [maxMb, setMaxMb] = useState(25);
	const [ceilingMb, setCeilingMb] = useState(25);
	const [loaded, setLoaded] = useState(false);
	const [saving, setSaving] = useState(false);
	const [status, setStatus] = useState("");
	const [unlimited, setUnlimited] = useState(true);
	const [limitGb, setLimitGb] = useState(10);
	const [driveSaving, setDriveSaving] = useState(false);
	const [driveStatus, setDriveStatus] = useState("");
	const [davEnabled, setDavEnabled] = useState(false);
	const [davSaving, setDavSaving] = useState(false);
	const [davStatus, setDavStatus] = useState("");

	useEffect(() => {
		let active = true;
		void loadGeneralSettings().then((settings) => {
			if (active) { setMaxMb(settings.outboundAttachmentMaxMb); setCeilingMb(settings.outboundAttachmentCeilingMb); setUnlimited(settings.driveStorageLimitGb === null); if (settings.driveStorageLimitGb !== null) setLimitGb(settings.driveStorageLimitGb); setDavEnabled(settings.davEnabled); setLoaded(true); }
		}).catch((error) => { if (active) setStatus(error instanceof Error ? error.message : t("general.loadFailed")); });
		return () => { active = false; };
	}, [t]);

	async function save(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setSaving(true);
		setStatus("");
		try {
			const settings = await saveGeneralSettings({ outboundAttachmentMaxMb: maxMb });
			setMaxMb(settings.outboundAttachmentMaxMb);
			setStatus(t("general.saved"));
		} catch (error) {
			setStatus(error instanceof Error ? error.message : t("general.saveFailed"));
		} finally { setSaving(false); }
	}

	async function saveDrive(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setDriveSaving(true);
		setDriveStatus("");
		try {
			const settings = await saveGeneralSettings({ driveStorageLimitGb: unlimited ? null : limitGb });
			setUnlimited(settings.driveStorageLimitGb === null);
			if (settings.driveStorageLimitGb !== null) setLimitGb(settings.driveStorageLimitGb);
			setDriveStatus(t("general.driveSaved"));
		} catch (error) {
			setDriveStatus(error instanceof Error ? error.message : t("general.saveFailed"));
		} finally { setDriveSaving(false); }
	}

	async function saveDav(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setDavSaving(true);
		setDavStatus("");
		try {
			const settings = await saveGeneralSettings({ davEnabled });
			setDavEnabled(settings.davEnabled);
			setDavStatus(t("general.davSaved"));
		} catch (error) {
			setDavStatus(error instanceof Error ? error.message : t("general.saveFailed"));
		} finally { setDavSaving(false); }
	}

	return <div data-admin-workspace="general" className="min-w-0 space-y-6 pb-6">
		<header className="flex flex-wrap items-center justify-between gap-5 rounded-3xl border border-line bg-linear-to-br from-accent-tint via-surface to-surface px-5 py-6 sm:px-8 sm:py-8"><div><p className="mb-3 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-accent-strong"><Settings className="h-4 w-4" aria-hidden="true" />Workspace configuration</p><h1 className="text-3xl font-semibold tracking-tight text-fg md:text-4xl">{t("general.title")}</h1><p className="mt-2 text-sm text-fg-muted">{t("general.description")}</p></div></header>
		<AdminWorkspaceOverview loading={!loaded} unavailable={!loaded} metrics={[{label:"Attachment limit",value:`${maxMb} MB`,detail:"Current form value",icon:Mail},{label:"Drive limit",value:unlimited ? "Unlimited" : `${limitGb} GB`,detail:"Current form value",icon:HardDrive},{label:"DAV access",value:davEnabled ? "Enabled" : "Disabled",detail:"Current form value",icon:Settings}]}/>
		<div className="grid min-w-0 gap-4 xl:grid-cols-2 xl:items-start">
		<Card className="min-w-0 rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-6 xl:row-span-2">
			<CardHeader className="py-0"><CardTitle className="flex items-center gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent-tint text-accent-strong"><Mail className="h-5 w-5" /></span>{t("general.attachments")}</CardTitle></CardHeader>
			<CardContent className="pt-6"><form onSubmit={save} className="space-y-4">
				<div className="space-y-2"><Label htmlFor="attachment-limit">{t("general.maxAttachments")}</Label><Input id="attachment-limit" type="number" min="1" max={ceilingMb} step="1" value={maxMb} onChange={(event) => setMaxMb(Number(event.target.value))} disabled={!loaded || saving} className="max-w-40" required /><p className="text-sm text-fg-muted">{t("general.appliesToMax", { max: ceilingMb })}</p></div>
				<div className="space-y-2 rounded-xl bg-surface-subtle p-4 text-sm text-fg-body"><p>{t("general.cloudflareLimit")}</p><p>{t("general.largeFiles")}</p><p>{t("general.largeFilesOthers")}</p></div>
				{status && <p role="status" className="text-sm text-fg-body">{status}</p>}
				<Button type="submit" disabled={!loaded || saving || !Number.isInteger(maxMb) || maxMb < 1 || maxMb > ceilingMb}>{saving ? t("common.saving") : t("general.save")}</Button>
			</form></CardContent>
		</Card>
		<Card className="min-w-0 rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-6">
			<CardHeader className="py-0"><CardTitle className="flex items-center gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent-tint text-accent-strong"><HardDrive className="h-5 w-5" /></span>{t("general.drive")}</CardTitle></CardHeader>
			<CardContent className="pt-6"><form onSubmit={saveDrive} className="space-y-4">
				<div className="flex items-center gap-3 rounded-xl border border-line bg-surface-subtle p-4"><Switch id="drive-unlimited" checked={unlimited} onCheckedChange={setUnlimited} disabled={!loaded || driveSaving} /><Label htmlFor="drive-unlimited">{t("general.driveUnlimited")}</Label></div>
				{!unlimited && <div className="space-y-2"><Label htmlFor="drive-limit">{t("general.driveLimit")}</Label><Input id="drive-limit" type="number" min="0.01" max="1000000" step="any" value={limitGb} onChange={(event) => setLimitGb(Number(event.target.value))} disabled={!loaded || driveSaving} className="max-w-40" required /></div>}
				<p className="text-sm text-fg-muted">{t("general.driveHint")}</p>
				{driveStatus && <p role="status" className="text-sm text-fg-body">{driveStatus}</p>}
				<Button type="submit" disabled={!loaded || driveSaving || (!unlimited && !(limitGb > 0))}>{driveSaving ? t("common.saving") : t("general.save")}</Button>
			</form></CardContent>
		</Card>
		<Card className="min-w-0 rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-6">
			<CardHeader className="py-0"><CardTitle className="flex items-center gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent-tint text-accent-strong"><Settings className="h-5 w-5" /></span>{t("general.dav")}</CardTitle></CardHeader>
			<CardContent className="pt-6"><form onSubmit={saveDav} className="space-y-4">
				<div className="flex items-center gap-3 rounded-xl border border-line bg-surface-subtle p-4"><Switch id="dav-enabled" checked={davEnabled} onCheckedChange={setDavEnabled} disabled={!loaded || davSaving} /><Label htmlFor="dav-enabled">{t("general.davEnabled")}</Label></div>
				<p className="text-sm text-fg-muted">{t("general.davHint")}</p>
				{davStatus && <p role="status" className="text-sm text-fg-body">{davStatus}</p>}
				<Button type="submit" disabled={!loaded || davSaving}>{davSaving ? t("common.saving") : t("general.save")}</Button>
			</form></CardContent>
		</Card>
		</div>
	</div>;
}
