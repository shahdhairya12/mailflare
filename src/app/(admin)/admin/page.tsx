"use client";

import Link from "next/link";
import { BadgeDollarSign, Bot, Globe2, KeyRound, Mail, Palette, Users, Activity, DatabaseBackup, ShieldCheck, ShieldAlert, Settings, Route, Webhook } from "@/components/icons";
import { useLanguage } from "@/components/language-provider";
import type { TranslationKey } from "@/lib/i18n/types";
import { AdminUpdateCard } from "@/components/admin-update-card";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { useCurrentUser } from "@/hooks/use-current-user";

type AdminSection = {
	href: string;
	titleKey: TranslationKey;
	descriptionKey: TranslationKey;
	icon: typeof Bot;
	permission?: "primary" | "domains" | "users";
};

const sections: AdminSection[] = [
	{href:'/activity',titleKey:'admin.nav.activity',descriptionKey:'admin.nav.activity',icon:Activity,permission:'primary'},
	{href:'/audit-logs',titleKey:'admin.nav.activity',descriptionKey:'admin.nav.administration',icon:ShieldCheck,permission:'primary'},
	{href:'/deliverability',titleKey:'admin.nav.deliverability',descriptionKey:'admin.nav.deliverability',icon:ShieldAlert,permission:'domains'},
	{href:'/backups',titleKey:'admin.nav.backups',descriptionKey:'admin.nav.backups',icon:DatabaseBackup,permission:'primary'},
	{href:'/general',titleKey:'admin.nav.general',descriptionKey:'admin.nav.general',icon:Settings,permission:'primary'},
	{href:'/routing',titleKey:'admin.nav.routing',descriptionKey:'admin.nav.routing',icon:Route,permission:'domains'},
	{href:'/webhooks',titleKey:'admin.nav.webhooks',descriptionKey:'admin.nav.webhooks',icon:Webhook,permission:'primary'},
	{
		href: "/agent",
		titleKey: "admin.nav.agent",
		descriptionKey: "admin.section.agent",
		icon: Bot,
		permission: "primary",
	},
	{
		href: "/mailboxes",
		titleKey: "admin.nav.mailboxes",
		descriptionKey: "admin.section.mailboxes",
		icon: Mail,
	},
	{
		href: "/domains",
		titleKey: "admin.nav.domains",
		descriptionKey: "admin.section.domains",
		icon: Globe2,
		permission: "domains",
	},
	{
		href: "/branding",
		titleKey: "admin.nav.branding",
		descriptionKey: "admin.section.branding",
		icon: Palette,
		permission: "primary",
	},
	{
		href: "/licenses",
		titleKey: "admin.nav.licenses",
		descriptionKey: "admin.section.licenses",
		icon: BadgeDollarSign,
		permission: "primary",
	},
	{
		href: "/accounts",
		titleKey: "admin.nav.accounts",
		descriptionKey: "admin.section.accounts",
		icon: Users,
	},
	{
		href: "/api-keys",
		titleKey: "admin.section.apiKeysTitle",
		descriptionKey: "admin.section.apiKeys",
		icon: KeyRound,
		permission: "primary",
	},
	// {
	// 	href: "/webhooks",
	// 	title: "Webhooks",
	// 	description: "Send mail events to external systems.",
	// 	icon: Webhook,
	// },
	// {
	// 	href: "/settings/account",
	// 	title: "Account",
	// 	description: "View personal account and platform configuration.",
	// 	icon: Settings,
	// },
];

export default function AdminSettingsPage() {
	const { t } = useLanguage();
	const user = useCurrentUser();

	function canSee(section: AdminSection): boolean {
		if (!user) return false;
		if (!section.permission) return true;
		if (section.permission === "primary") return user.isPrimaryAdmin;
		if (section.permission === "domains") return user.isPrimaryAdmin || user.canManageDomains;
		return user.isPrimaryAdmin || user.canManageUsers;
	}

	return (
		<div>
			<div className="mb-5 rounded-2xl border border-line bg-surface p-5"><p className="text-xs font-semibold uppercase tracking-wider text-accent-strong">MAIL · Administration</p>
				<h1 className="mt-2 text-2xl md:text-3xl font-semibold text-fg">{t("admin.title")}</h1>
				<p className="mt-2 text-sm text-fg-muted">
					{t("admin.description")}
				</p>
			</div>
			<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
				{sections.filter(canSee).map((section) => {
					const Icon = section.icon;

					return (
						<Link key={section.href} href={section.href}>
							<Card className="h-full rounded-2xl border border-line bg-surface p-4 transition-colors hover:bg-surface-muted">
								<CardHeader className="flex-row items-center gap-4 space-y-0 py-0">
									<div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-tint text-accent-strong">
										<Icon className="h-5 w-5" />
									</div>
									<h2 className="text-base font-semibold leading-none">{section.href==="/audit-logs"?"Security audit logs":t(section.titleKey)}</h2>
								</CardHeader>
								<CardContent className="pt-4">
									<p className="text-sm text-fg-muted">{t(section.descriptionKey)}</p>
								</CardContent>
							</Card>
						</Link>
					);
				})}
			</div>
			{user?.isPrimaryAdmin && (
				<div className="mt-8">
					<AdminUpdateCard />
				</div>
			)}
		</div>
	);
}
