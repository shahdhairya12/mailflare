import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { heroMessages } from "./utils";
import { HomeWorkspacePreview } from "./home-workspace-preview";
import { Inbox, Mail, ShieldCheck, KeyRound, Globe2, Users, ArrowRight } from "@/components/icons";
import { getServerTranslator } from "@/lib/i18n/server";
import { getCurrentUser } from "@/lib/auth/cookies";
import { getEnv } from "@/lib/cloudflare";
import { LanguageSelector } from "@/components/language-selector";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/design-system";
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
    { icon: Inbox, title: "A place for every conversation", body: "Manage mail, organize folders and switch between your accounts." },
    { icon: Globe2, title: "Your domain, your identity", body: "Connect your own domains and manage inbound and outbound email." },
    { icon: Users, title: "Built for collaboration", body: "Share mailboxes with authorized teammates and manage account access." },
    { icon: KeyRound, title: "Flexible account access", body: "Sign in with your password or an enrolled passkey." },
  ];
  const sampleMessages = heroMessages.map((message) => ({
    sender: message.sender.replace("admin@mailflare.dev", "admin@example.com"),
    subject: t(message.subjectKey), preview: t(message.previewKey), label: t(message.badgeKey),
  }));
  return (
    <HomeAuthProvider initialUser={initialUser}>
      <div className="safe-area min-h-dvh flex flex-col bg-canvas text-fg">
        <header className="border-b border-line bg-surface">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-8">
            <Link href="/" aria-label={t("home.homeLabel", { app: branding.appName })} className="flex min-w-0 items-center gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-focus">
              <img src={iconUrl} width={44} height={44} alt="" className="shrink-0 rounded-xl object-contain" />
              <span className="min-w-0"><span className="block truncate text-xl font-semibold tracking-tight">{branding.appName}</span><span className="block text-xs text-fg-muted">By Shah Dhairya</span></span>
            </Link>
            <nav aria-label="Explore Mail" className="hidden items-center gap-6 text-sm font-medium text-fg-secondary lg:flex">
              <a href="#workspace" className="hover:text-fg focus-visible:outline-2 focus-visible:outline-focus">Workspace</a>
              <a href="#features" className="hover:text-fg focus-visible:outline-2 focus-visible:outline-focus">Features</a>
              <Link href="/about" className="hover:text-fg focus-visible:outline-2 focus-visible:outline-focus">About</Link>
            </nav>
            <div className="flex flex-wrap items-center gap-2"><LanguageSelector variant="text" /><HomeHeaderActions /></div>
          </div>
        </header>
        <main className="flex-1">
          <section className="mx-auto max-w-7xl px-4 py-8 sm:px-8 lg:py-12">
            <div className="relative isolate overflow-hidden rounded-3xl border border-line bg-accent-surface px-5 py-8 sm:p-10 lg:p-12">
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
                <div className="absolute -end-24 -top-24 h-96 w-96 rounded-full border border-line-strong bg-accent-tint opacity-50" />
                <div className="absolute -bottom-40 -start-20 h-96 w-96 rounded-full border border-line-strong opacity-50" />
              </div>
              <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-10">
                <div className="min-w-0">
                  <div className="mb-6 flex items-center gap-3">
                    <img src={branding.hasCustomIcon ? iconUrl : "/mail-brand-artwork.webp"} width={80} height={80} alt="" className="h-20 w-20 shrink-0 rounded-2xl object-contain shadow-sm" />
                    <div><p className="text-sm font-semibold">{branding.appName} · By Shah Dhairya</p><p className="mt-1 text-xs text-fg-muted">Independent self-hosted workspace</p></div>
                  </div>
                  <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-2 text-xs font-medium text-accent-strong"><ShieldCheck className="h-4 w-4 shrink-0" />{t("home.badge")}</span>
                  <h1 className="mt-5 text-4xl font-semibold leading-tight tracking-tight sm:text-5xl lg:text-6xl">Make room for<br className="hidden sm:block" /> <span className="text-accent-strong">better email.</span></h1>
                  <p className="mt-5 max-w-xl text-base leading-7 text-fg-secondary">{t("home.subheadline")}</p>
                  <HomeHeroActions />
                  <div className="mt-6 flex flex-wrap gap-x-4 gap-y-2 text-xs text-fg-muted">
                    <span className="inline-flex items-center gap-1.5"><Globe2 className="h-4 w-4" />Custom domains</span>
                    <span className="inline-flex items-center gap-1.5"><Users className="h-4 w-4" />Shared mailboxes</span>
                    <span className="inline-flex items-center gap-1.5"><KeyRound className="h-4 w-4" />Passkey support</span>
                  </div>
                </div>
                <div id="workspace" className="min-w-0 scroll-mt-6">
                  <HomeWorkspacePreview appName={branding.appName} iconUrl={iconUrl} inboxLabel={t("home.mockPriority")} messages={sampleMessages} />
                </div>
              </div>
            </div>
          </section>
          <section id="features" className="mx-auto max-w-7xl scroll-mt-6 px-4 pb-10 sm:px-8 lg:pb-12">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
              <div><p className="text-xs font-semibold uppercase tracking-wide text-accent-strong">Designed around your day</p><h2 className="mt-2 text-3xl font-semibold tracking-tight">One workspace. More possibilities.</h2></div>
              <p className="max-w-sm text-sm leading-6 text-fg-secondary">From individual inboxes to team communication, keep the essentials together.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {features.map(({ icon: Icon, title, body }) => (
                <article key={title} className="flex flex-col rounded-2xl border border-line bg-surface p-5 transition-colors hover:bg-surface-subtle motion-reduce:transition-none">
                  <span className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-accent-tint text-accent"><Icon className="h-6 w-6" /></span>
                  <h3 className="font-semibold">{title}</h3><p className="mt-2 text-sm leading-6 text-fg-secondary">{body}</p>
                </article>
              ))}
            </div>
          </section>
          <section className="mx-auto max-w-7xl px-4 pb-10 sm:px-8">
            <div className="flex flex-col justify-between gap-5 rounded-3xl border border-line bg-surface p-6 sm:flex-row sm:items-center sm:p-8">
              <div className="flex min-w-0 items-start gap-4"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent-tint text-accent"><Mail className="h-6 w-6" /></span><div><h2 className="text-xl font-semibold tracking-tight">Your next conversation starts here.</h2><p className="mt-1 text-sm leading-6 text-fg-secondary">Sign in to your account and get back to what matters.</p></div></div>
              <Button asChild size="lg" className="shrink-0 rounded-xl"><Link href="/login">{t("home.logIn")}<ArrowRight className="h-4 w-4" /></Link></Button>
            </div>
          </section>
        </main>
        <SiteFooter />
      </div>
    </HomeAuthProvider>
  );
}
