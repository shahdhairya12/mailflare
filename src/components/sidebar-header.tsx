"use client";

import Link from "next/link";
import { Menu } from "@/components/icons";
import { useBranding } from "./branding-provider";
import { useSidebar } from "./sidebar-state";
import type { SidebarHeaderProps } from "./sidebar-state-types";
import { Button, Tooltip } from "@/design-system";
import { useLanguage } from "./language-provider";

export function SidebarHeader({ href, label }: SidebarHeaderProps) {
	const { t } = useLanguage();
	const branding = useBranding();
	const { minimal, toggle } = useSidebar();
	const toggleButton = <Button type="button" variant="ghost" size="icon" onClick={toggle} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-fg-secondary hover:bg-surface-strong" aria-label={minimal ? t("navigation.expandMenu") : t("navigation.collapseMenu")}>
		{minimal ? <img src={branding.iconUrl} height={32} width={32} alt="" /> : <Menu size={20} />}
	</Button>;
	return (
		<div className={`flex h-12 items-center ${minimal ? "" : "gap-2 px-1"}`}>
			{minimal ? <Tooltip label={t("navigation.expandMenu")} placement="right">{toggleButton}</Tooltip> : toggleButton}
			{!minimal && <Link href={href} className="flex min-w-0 items-center gap-2 rounded-xl focus-visible:outline-2 focus-visible:outline-focus"><img src={branding.iconUrl} height={32} width={32} alt="" /><span className="min-w-0"><span className="block truncate text-lg font-semibold tracking-tight text-fg">{label ?? branding.appName}</span>{!label && <span className="block truncate text-xs text-fg-muted">By Shah Dhairya</span>}</span></Link>}
		</div>
	);
}
