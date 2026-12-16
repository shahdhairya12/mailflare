import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { HomeMailOrbit } from "./home-mail-orbit";
import { Inbox, Mail, ShieldCheck, KeyRound, Globe2, Users, ArrowRight, CalendarDays, Folder } from "@/components/icons";
import { getServerTranslator } from "@/lib/i18n/server";
import { getCurrentUser } from "@/lib/auth/cookies";
import { getEnv } from "@/lib/cloudflare";
import { LanguageSelector } from "@/components/language-selector";
import { SiteFooter } from "@/components/site-footer";
import { PublicHeader } from "@/components/public-header";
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
    description: "A self-hosted workspace for email, custom domains and team communication.",
    icons: { icon: branding.hasCustomIcon ? "/api/branding/icon?v=2" : "/mail-brand-icon.webp?v=2" },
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
  const iconUrl = branding.hasCustomIcon ? "/api/branding/icon?v=2" : "/mail-brand-icon.webp?v=2";
  const features = [
    { icon: Inbox, title: "Email without the clutter", body: "Organize conversations, folders and accounts in one focused workspace." },
    { icon: Globe2, title: "Make your domain yours", body: "Connect your own domain and configure incoming and outgoing email." },
    { icon: Users, title: "Better together", body: "Share mailboxes with authorized teammates and manage access." },
    { icon: KeyRound, title: "Flexible authentication", body: "Sign in with your password or enrolled passkey, with additional verification when configured." },
    { icon: CalendarDays, title: "Plan your day", body: "Manage your calendar when the workspace administrator enables access." },
    { icon: Folder, title: "Keep files close", body: "Access the integrated Drive workspace when enabled for your account." },
  ];
  const questions = [
    ["How do I access my mailbox?", "Use the credentials issued by your workspace administrator, or an enrolled passkey."],
    ["Can I use my own domain?", "Yes. Administrators can connect supported domains and configure mail delivery."],
    ["What if I forget my password?", "Use password recovery on the sign-in page, or contact your administrator if recovery is unavailable."],
    ["Where is my legal information?", "The Legal Center explains the service, privacy notices, acceptable use and open-source licensing."],
  ];
  return (
    <HomeAuthProvider initialUser={initialUser}>
      <div className="safe-area min-h-dvh flex flex-col bg-canvas text-fg">
        <PublicHeader appName={branding.appName} iconUrl={iconUrl} homeLabel={t("home.homeLabel", { app: branding.appName })} actions={<><LanguageSelector variant="text" /><HomeHeaderActions /></>} />
        <main className="flex-1" data-public-home="v2">
          <section className="relative isolate overflow-hidden border-b border-line bg-linear-to-br from-surface via-surface to-accent-surface"><div aria-hidden="true" className="pointer-events-none absolute -end-40 -top-56 -z-10 h-[42rem] w-[42rem] rounded-full border border-line bg-accent-tint opacity-40" />
            <div className="mx-auto grid max-w-7xl items-center gap-6 px-4 py-8 sm:gap-10 sm:px-8 sm:py-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16 lg:py-24">
              <div className="min-w-0">
                <p className="inline-flex items-center gap-2 rounded-full border border-line bg-accent-tint px-3 py-2 text-xs font-semibold text-accent-strong"><ShieldCheck className="h-4 w-4" />Your independent email workspace</p>
                <h1 className="mt-6 max-w-xl text-[clamp(2.25rem,8vw,3.5rem)] font-semibold leading-[1.08] tracking-tight sm:text-6xl lg:text-7xl">Your mail.<br /><span className="text-accent-strong">Your workspace.</span></h1>
                <p className="mt-5 max-w-xl text-base leading-7 text-fg-secondary sm:text-lg">One connected home for your email, calendar and files. Built for your own domain, your team and the way you work.</p>
                <HomeHeroActions />
                <p className="mt-4 text-xs text-fg-muted">Accounts are managed by your workspace administrator. <Link href="/forgot-password" className="font-medium text-accent-strong hover:underline">Need help signing in?</Link></p>
                <div className="mt-6 grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 border-t border-line pt-5 text-sm text-fg-secondary">
                  <span className="flex min-w-0 items-center gap-2"><Globe2 className="h-4 w-4 text-accent" />Custom domains</span>
                  <span className="flex min-w-0 items-center gap-2"><KeyRound className="h-4 w-4 text-accent" />Passkey access</span>
                </div>
              </div>
              <div id="workspace" className="min-w-0 scroll-mt-6">
                <HomeMailOrbit appName={branding.appName} artworkUrl={branding.hasCustomIcon ? iconUrl : "/mail-brand-artwork.webp?v=2"} />
              </div>
            </div>
          </section>
          <section id="features" className="mx-auto max-w-7xl scroll-mt-6 px-4 py-10 sm:px-8 sm:py-16 lg:py-20">
            <div className="mb-8 max-w-2xl"><p className="text-xs font-semibold uppercase tracking-wide text-accent-strong">The essentials, elevated</p><h2 className="mt-3 text-3xl font-semibold tracking-tight">A workspace built around your day.</h2><p className="mt-3 text-sm leading-6 text-fg-secondary">Tools for individuals and teams, with the flexibility of your own infrastructure.</p></div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {features.map(({ icon: Icon, title, body }, index) => <article key={title} className={`rounded-3xl border border-line p-6 shadow-sm ${index === 0 || index === 4 ? "bg-accent-surface lg:col-span-2" : "bg-surface"}`}><div className="mb-5 flex items-center justify-between"><span className="flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-surface text-accent"><Icon className="h-6 w-6" /></span><span className="text-xs font-medium text-fg-muted">0{index + 1}</span></div><h3 className="text-lg font-semibold">{title}</h3><p className="mt-2 text-sm leading-6 text-fg-secondary">{body}</p></article>)}
            </div>
          </section>
          <section id="how-it-works" className="border-y border-line bg-linear-to-br from-surface to-accent-surface">
            <div className="mx-auto grid max-w-7xl items-start gap-8 px-4 py-12 sm:px-8 lg:grid-cols-2">
              <div><p className="text-xs font-semibold uppercase tracking-wide text-accent-strong">A simpler experience</p><h2 className="mt-3 text-3xl font-semibold tracking-tight">From sign-in to staying in touch.</h2><p className="mt-4 max-w-md text-sm leading-6 text-fg-secondary">Your administrator takes care of provisioning. You can focus on the conversations that matter.</p><Button asChild className="mt-6 rounded-xl"><Link href="/login">{t("home.logIn")}<ArrowRight className="h-4 w-4" /></Link></Button></div>
              <ol className="divide-y divide-line rounded-3xl border border-line bg-canvas px-5">
                {[["Get your credentials","Your administrator provisions your account and provides sign-in details."],["Access your workspace","Use your password or enrolled passkey."],["Make it yours","Organize mail and use the tools enabled for your account."]].map(([title,body],index)=><li key={title} className="flex items-start gap-4 py-5"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-tint font-semibold text-accent-strong">{index+1}</span><div><h3 className="font-semibold">{title}</h3><p className="mt-1 text-sm leading-6 text-fg-secondary">{body}</p></div></li>)}
              </ol>
            </div>
          </section>
          <section id="faq" className="mx-auto max-w-7xl scroll-mt-6 px-4 py-12 sm:px-8">
            <div className="grid gap-6 lg:grid-cols-3"><div><p className="text-xs font-semibold uppercase tracking-wide text-accent-strong">Help &amp; information</p><h2 className="mt-3 text-3xl font-semibold tracking-tight">Good to know.</h2><p className="mt-3 text-sm leading-6 text-fg-secondary">Find answers to common questions before signing in.</p></div><div className="divide-y divide-line rounded-2xl border border-line bg-surface px-5 lg:col-span-2">{questions.map(([q,a])=><details key={q} className="py-5"><summary className="cursor-pointer font-medium focus-visible:outline-2 focus-visible:outline-focus">{q}</summary><p className="mt-3 text-sm leading-6 text-fg-secondary">{a}</p></details>)}</div></div>
          </section>
          <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-8">
            <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-primary p-6 text-on-fill sm:flex-row sm:items-center sm:p-10">
              <div className="flex min-w-0 items-center gap-4"><Mail className="h-10 w-10 shrink-0" /><div><h2 className="text-2xl font-semibold tracking-tight">Ready to reconnect?</h2><p className="mt-2 text-sm">Open your Mail workspace.</p></div></div>
              <Button asChild variant="outline" className="shrink-0 rounded-xl bg-surface text-fg hover:bg-surface-muted"><Link href="/login">{t("home.logIn")}<ArrowRight className="h-4 w-4" /></Link></Button>
            </div>
          </section>
        </main>
        <SiteFooter />
      </div>
    </HomeAuthProvider>
  );
}
