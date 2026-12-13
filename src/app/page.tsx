import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { heroMessages, sidebarItems } from "./utils";
import { Inbox, Mail, Search, ShieldCheck, Send, KeyRound } from "@/components/icons";
import { getServerTranslator } from "@/lib/i18n/server";
import { getCurrentUser } from "@/lib/auth/cookies";
import { getEnv } from "@/lib/cloudflare";
import { LanguageSelector } from "@/components/language-selector";
import { SiteFooter } from "@/components/site-footer";
import { getHomeBranding } from "./home-server-utils";
import { HomeAuthProvider } from "./home-auth";
import { HomeHeaderActions } from "./home-header-actions";
import { HomeHeroActions } from "./home-hero-actions";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const branding = await getHomeBranding();
  return {
    title: branding.appName === "Mail" ? "Mail | By Shah Dhairya" : branding.appName,
    icons: { icon: branding.hasCustomIcon ? "/api/branding/icon" : "/mail-brand-icon.webp" },
  };
}

export default async function HomePage() {
  const [branding, t, sessionUser] = await Promise.all([
    getHomeBranding(), getServerTranslator(),
    getCurrentUser(getEnv()).catch(() => null),
  ]);
  // Keep the existing signed-in redirect and server-resolved account.
  if (sessionUser && !sessionUser.disabled) redirect("/inbox");
  const initialUser = sessionUser ? {
    id: sessionUser.id, email: sessionUser.email, name: sessionUser.name,
    role: sessionUser.role, hasAvatar: !!sessionUser.avatarKey,
    calendarEnabled: sessionUser.calendarEnabled, driveEnabled: sessionUser.driveEnabled,
  } : null;
  const iconUrl = branding.hasCustomIcon ? "/api/branding/icon" : "/mail-brand-icon.webp";
  const features = [
    { icon: Inbox, title: "One organized workspace", body: "Manage messages, folders and mailboxes from one place." },
    { icon: Send, title: "Built for your own domain", body: "Connect domains and manage inbound and outbound email." },
    { icon: KeyRound, title: "Sign in your way", body: "Use your password or an enrolled passkey to access your account." },
  ];
  return (
    <HomeAuthProvider initialUser={initialUser}>
      <div className="safe-area min-h-dvh flex flex-col bg-canvas text-fg">
        <header className="border-b border-line bg-surface">
          <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <Link href="/" aria-label={t("home.homeLabel", { app: branding.appName })} className="flex min-w-0 items-center gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-focus">
              <img src={iconUrl} width={48} height={48} alt="" className="shrink-0 rounded-xl object-contain" />
              <span className="min-w-0"><span className="block truncate text-xl font-semibold tracking-tight">{branding.appName}</span><span className="block text-xs text-fg-muted">By Shah Dhairya</span></span>
            </Link>
            <div className="flex flex-wrap items-center gap-2"><LanguageSelector variant="text" /><HomeHeaderActions /></div>
          </div>
        </header>
        <main className="flex-1">
          <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:py-12">
            <div className="grid items-center gap-8 overflow-hidden rounded-3xl border border-line bg-surface p-6 shadow-sm sm:p-10 lg:grid-cols-2 lg:p-12">
              <div className="min-w-0">
                <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-accent-tint px-4 py-2 text-xs font-semibold text-accent-strong"><ShieldCheck className="h-4 w-4" />{t("home.badge")}</div>
                <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-accent-strong">{branding.appName} / By Shah Dhairya</p>
                <h1 className="text-4xl font-semibold leading-tight tracking-tight sm:text-5xl lg:text-6xl">{t("home.headline")}</h1>
                <p className="mt-5 max-w-xl text-base leading-7 text-fg-secondary sm:text-lg">{t("home.subheadline")}</p>
                <HomeHeroActions />
              </div>
              <div className="flex min-w-0 flex-col items-center justify-center gap-4 rounded-3xl border border-line bg-accent-surface p-6 sm:p-10">
                <img src={branding.hasCustomIcon ? iconUrl : "/mail-brand-artwork.webp"} width={224} height={224} alt={branding.appName + " by Shah Dhairya"} className="h-auto w-full max-w-56 rounded-3xl object-contain shadow-xl" />
                <p className="text-center text-sm font-medium text-fg-secondary">Your email. Your workspace.</p>
              </div>
            </div>
          </section>
          <section aria-label="Mail features" className="mx-auto grid max-w-7xl gap-4 px-4 pb-10 sm:px-6 md:grid-cols-3">
            {features.map(({ icon: Icon, title, body }) => (
              <article key={title} className="rounded-2xl border border-line bg-surface p-6">
                <span className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent-tint text-accent"><Icon className="h-5 w-5" /></span>
                <h2 className="text-lg font-semibold">{title}</h2><p className="mt-2 text-sm leading-6 text-fg-secondary">{body}</p>
              </article>
            ))}
          </section>
          <section aria-label="Illustrative inbox preview" className="mx-auto max-w-7xl px-4 pb-12 sm:px-6">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-2"><h2 className="text-2xl font-semibold tracking-tight">{t("home.mockPriority")}</h2><span className="text-xs font-medium text-fg-muted">Illustrative preview · Sample messages</span></div>
            <div className="grid overflow-hidden rounded-3xl border border-line bg-surface shadow-sm md:grid-cols-4">
              <aside className="hidden border-e border-line bg-surface-subtle p-4 md:block">
                <div className="mb-4 flex items-center gap-2 font-semibold"><Mail className="h-5 w-5 text-accent" />{branding.appName}</div>
                <div className="mb-4 flex items-center gap-2 rounded-xl bg-primary px-3 py-3 text-sm font-semibold text-on-fill"><Mail className="h-4 w-4" />{t("navigation.compose")}</div>
                {sidebarItems.map(({ labelKey, icon: Icon, active, count }) => <div key={labelKey} className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm ${active ? "bg-accent-selected font-semibold text-accent-strong" : "text-fg-secondary"}`}><Icon className="h-4 w-4 shrink-0" /><span className="min-w-0 flex-1 truncate">{t(labelKey)}</span>{count && <span>{count}</span>}</div>)}
              </aside>
              <div className="min-w-0 md:col-span-3">
                <div className="border-b border-line p-4"><div className="flex items-center gap-3 rounded-xl bg-surface-muted px-4 py-3 text-sm text-fg-muted"><Search className="h-5 w-5 shrink-0" />{t("search.mail")}</div></div>
                <div className="divide-y divide-line-subtle">
                  {heroMessages.map((message) => <div key={message.sender} className="flex min-w-0 items-center gap-3 p-4"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-tint text-accent"><message.icon className="h-5 w-5" /></span><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{t(message.subjectKey)}</p><p className="truncate text-xs text-fg-muted">{message.sender} · {t(message.previewKey)}</p></div><span className="max-w-24 truncate rounded-full bg-accent-tint px-3 py-1 text-xs font-semibold text-accent-strong">{t(message.badgeKey)}</span></div>)}
                </div>
              </div>
            </div>
          </section>
        </main>
        <SiteFooter />
      </div>
    </HomeAuthProvider>
  );
}
