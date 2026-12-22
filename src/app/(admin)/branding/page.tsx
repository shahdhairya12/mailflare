"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ImagePlus, LockKeyhole, Palette } from "@/components/icons";
import { useLanguage } from "@/components/language-provider";
import { useBranding } from "@/components/branding-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BRANDING_ICON_ACCEPT, saveBranding } from "./utils";

export default function BrandingPage() {
	const { t } = useLanguage();
	const branding = useBranding();
	const [appName, setAppName] = useState(branding.appName);
	const [icon, setIcon] = useState<File | null>(null);
	const [preview, setPreview] = useState<string | null>(null);
	const [status, setStatus] = useState<string | null>(null);
	const [saving, setSaving] = useState(false);
	const inputRef = useRef<HTMLInputElement>(null);
	const previewRef = useRef<string | null>(null);
	const [syncedAppName, setSyncedAppName] = useState(branding.appName);

	// Reset the field whenever the saved name changes.
	if (syncedAppName !== branding.appName) {
		setSyncedAppName(branding.appName);
		setAppName(branding.appName);
	}

	// Free the preview's object URL when leaving the page.
	useEffect(() => () => {
		if (previewRef.current) URL.revokeObjectURL(previewRef.current);
	}, []);

	if (!branding.canCustomizeBranding) {
		return (
			<div data-admin-workspace="branding" className="min-w-0 space-y-6 pb-6">
				<div className="flex flex-wrap items-center justify-between gap-5 rounded-3xl border border-line bg-linear-to-br from-accent-tint via-surface to-surface px-5 py-6 sm:px-8 sm:py-8"><div className="min-w-0 flex-1"><p className="mb-3 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-accent-strong"><Palette className="h-4 w-4" aria-hidden="true" />Workspace identity</p><h1 className="text-3xl font-semibold tracking-tight text-fg md:text-4xl">{t("branding.title")}</h1>
					<p className="mt-2 text-sm text-fg-muted">{t("branding.proOnly")}</p>
				</div></div>
				<Card className="min-w-0 rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-6">
					<CardHeader className="py-0">
						<CardTitle className="flex items-center gap-2"><LockKeyhole className="h-5 w-5" />{t("branding.licenseRequired")}</CardTitle>
						<CardDescription>{t("branding.originalNote")}</CardDescription>
					</CardHeader>
					<CardContent className="flex flex-col gap-3 pt-6 sm:flex-row">
						<Button asChild>
							<Link href="/licenses">{t("license.view")}</Link>
						</Button>
					</CardContent>
				</Card>
			</div>
		);
	}

	function pickIcon(file: File | null) {
		setIcon(file);
		setPreviewUrl(file ? URL.createObjectURL(file) : null);
	}

	function setPreviewUrl(url: string | null) {
		if (previewRef.current) URL.revokeObjectURL(previewRef.current);
		previewRef.current = url;
		setPreview(url);
	}

	async function submit(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setSaving(true);
		setStatus(null);
		try {
			await saveBranding(appName.trim(), icon);
			await branding.refreshBranding();
			setIcon(null);
			// Drop the preview and the file input's value so the same file can be chosen again.
			setPreviewUrl(null);
			if (inputRef.current) inputRef.current.value = "";
			setStatus(t("branding.updated"));
		} catch (error) {
			setStatus(error instanceof Error ? error.message : t("branding.saveFailed"));
		} finally {
			setSaving(false);
		}
	}

	return (
		<div data-admin-workspace="branding" className="min-w-0 space-y-6 pb-6">
			<div className="flex flex-wrap items-center justify-between gap-5 rounded-3xl border border-line bg-linear-to-br from-accent-tint via-surface to-surface px-5 py-6 sm:px-8 sm:py-8"><div className="min-w-0 flex-1"><p className="mb-3 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-accent-strong"><Palette className="h-4 w-4" aria-hidden="true" />Workspace identity</p><h1 className="text-3xl font-semibold tracking-tight text-fg md:text-4xl">{t("branding.title")}</h1>
				<p className="mt-2 text-sm text-fg-muted">{t("branding.description")}</p>
			</div></div>
			<div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)] xl:items-start">
			<Card className="min-w-0 rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-6">
				<CardHeader className="py-0">
					<CardTitle className="flex items-center gap-2"><Palette className="h-5 w-5" />{t("branding.identity")}</CardTitle>
					<CardDescription>{t("branding.faviconNote")}</CardDescription>
				</CardHeader>
				<CardContent className="pt-6">
					<form onSubmit={submit} className="space-y-6">
						<div className="space-y-2">
							<Label htmlFor="appName">{t("branding.appName")}</Label>
							<Input id="appName" value={appName} maxLength={60} onChange={(event) => setAppName(event.target.value)} required />
						</div>
						<div className="space-y-2">
							<Label>{t("branding.appIcon")}</Label>
							<Input ref={inputRef} type="file" accept={BRANDING_ICON_ACCEPT} className="hidden" onChange={(event) => pickIcon(event.target.files?.[0] ?? null)} />
							<button type="button" onClick={() => inputRef.current?.click()} className="flex w-full items-center gap-4 rounded-2xl border border-dashed border-line-strong bg-surface-subtle p-4 text-left hover:bg-surface-muted">
								<img src={preview ?? branding.iconUrl} alt={t("branding.iconPreview")} className="h-16 w-16 rounded-2xl object-cover" />
								<span className="text-sm text-fg-muted"><ImagePlus className="mb-1 h-5 w-5" />{t("branding.chooseImage")}<br /><span className="text-xs text-fg-muted">{t("branding.maxSize")}</span></span>
							</button>
						</div>
						{status && <p role="status" className="text-sm text-fg-muted">{status}</p>}
						<Button type="submit" disabled={saving || !appName.trim()}>{saving ? t("common.saving") : t("branding.save")}</Button>
					</form>
				</CardContent>
			</Card>
			<aside className="min-w-0 rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-6"><h2 className="text-lg font-semibold text-fg">Live identity preview</h2><p className="mt-1 text-sm text-fg-muted">Preview the unsaved name and icon before applying your changes.</p><div className="mt-5 overflow-hidden rounded-2xl border border-line bg-canvas"><div className="flex items-center gap-2 border-b border-line bg-surface-muted px-3 py-2"><img src={preview ?? branding.iconUrl} alt="" className="h-5 w-5 rounded object-contain"/><span className="truncate text-xs text-fg-muted">{appName.trim() || branding.appName}</span></div><div className="flex flex-col items-center gap-3 p-8 text-center"><img src={preview ?? branding.iconUrl} alt={t("branding.iconPreview")} className="h-20 w-20 rounded-2xl border border-line bg-surface object-contain p-2"/><p className="max-w-full break-words text-xl font-semibold text-fg">{appName.trim() || branding.appName}</p><p className="text-xs text-fg-muted">Workspace preview</p></div></div><p className="mt-4 text-xs text-fg-muted">{icon || appName !== branding.appName ? "Unsaved changes" : "Current saved identity"}</p></aside>
			</div>
		</div>
	);
}
