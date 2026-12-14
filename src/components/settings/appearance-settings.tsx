"use client";

import { useSyncExternalStore } from "react";
import { useLanguage } from "@/components/language-provider";
import type { TranslationKey } from "@/lib/i18n/types";
import { Select } from "@/components/ui/select";
import {
	isThemePreference,
	readThemePreference,
	saveThemePreference,
	THEME_CHANGED_EVENT,
	APPEARANCE_CHANGED_EVENT, readAccent, readDensity, saveAppearance, type AccentPreference, type DensityPreference,
	type ThemePreference,
} from "@/components/theme-utils";

const OPTIONS: { value: ThemePreference; labelKey: TranslationKey }[] = [
	{ value: "system", labelKey: "settings.theme.system" },
	{ value: "light", labelKey: "settings.theme.light" },
	{ value: "dark", labelKey: "settings.theme.dark" },
];

function subscribeThemePreference(onChange: () => void) {
	window.addEventListener(THEME_CHANGED_EVENT, onChange);
	return () => window.removeEventListener(THEME_CHANGED_EVENT, onChange);
}

function subscribeAppearance(onChange:()=>void){window.addEventListener(APPEARANCE_CHANGED_EVENT,onChange);window.addEventListener("storage",onChange);return()=>{window.removeEventListener(APPEARANCE_CHANGED_EVENT,onChange);window.removeEventListener("storage",onChange);};}
const serverThemePreference = (): ThemePreference => "system";

export function AppearanceSettings() {
	const { t } = useLanguage();
	const preference = useSyncExternalStore(subscribeThemePreference, readThemePreference, serverThemePreference);

	const accent=useSyncExternalStore(subscribeAppearance,readAccent,()=>"blue" as AccentPreference);
	const density=useSyncExternalStore(subscribeAppearance,readDensity,()=>"comfortable" as DensityPreference);
	return (
		<div className="space-y-3"><label className="flex items-start gap-3 rounded-xl border border-line bg-surface-subtle p-4">
			<span className="flex-1">
				<span className="block text-sm font-medium text-fg">{t("settings.theme.label")}</span>
				<span className="mt-1 block text-sm text-fg-muted">
					{t("settings.theme.description")}
				</span>
			</span>
			<Select
				value={preference}
				aria-label={t("settings.theme.label")}
				className="py-1.5 text-sm text-fg"
				onChange={(event) => {
					const next = event.target.value;
					if (!isThemePreference(next)) return;
					saveThemePreference(next);
				}}
			>
				{OPTIONS.map((option) => (
					<option key={option.value} value={option.value}>
						{t(option.labelKey)}
					</option>
				))}
			</Select>
		</label><section className="space-y-3 rounded-xl border border-line bg-surface-subtle p-4"><label className="flex flex-wrap items-center justify-between gap-3 text-sm text-fg">Accent colour<Select value={accent} onChange={e=>saveAppearance(e.target.value as AccentPreference,density)}>{["blue","violet","teal","rose"].map(value=><option key={value} value={value}>{value}</option>)}</Select></label><label className="flex flex-wrap items-center justify-between gap-3 text-sm text-fg">Inbox density<Select value={density} onChange={e=>saveAppearance(accent,e.target.value as DensityPreference)}><option value="comfortable">Comfortable</option><option value="compact">Compact</option></Select></label><p className="text-xs text-fg-muted">Appearance preferences are saved in this browser.</p></section></div>
	);
}
