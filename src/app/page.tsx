import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { HomeMailOrbit } from "./home-mail-orbit";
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
    { icon: Inbox, title: "Email, organized.", body: "Keep messages and folders together in a dedicated mail workspace." },
    { icon: Globe2, title: "Own your identity.", body: "Use your own domain and configure inbound and outbound delivery." },
    { icon: Users, title: "Work together.", body: "Give authorized teammates access to shared mailboxes." },
    { icon: KeyRound, title: "Sign in your way.", body: "Use a password or enrolled passkey, with additional verification when configured." },
  ];
  return (
    <HomeAuthProvider initialUser={initialUser}>
      <div className="safe-area min-h-dvh flex flex-col bg-canvas text-fg">
        <header className="border-b border-line bg-surface">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-8">
            <Link href="/" aria-label={t("home.homeLabel", { app: branding.appName })} className="flex min-w-0 items-center gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-focus">
              <img src={iconUrl} width={44} height={44} alt="" className="shrink-0 rounded-xl object-contain" />
              <span className="min-w-0"><span className="block truncate text-xl font-semibold tracking-tight">{branding.appName}</span><span className="block text-xs text-fg-muted">By Shah Dhairya</span></span>
            </Link>
            <nav aria-label="Main navigation" className="hidden items-center gap-6 text-sm font-medium text-fg-secondary lg:flex">
              <a href="#features" className="hover:text-fg focus-visible:outline-2 focus-visible:outline-focus">Features</a>
              <a href="#how-it-works" className="hover:text-fg focus-visible:outline-2 focus-visible:outline-focus">How it works</a>
              <a href="#faq" className="hover:text-fg focus-visible:outline-2 focus-visible:outline-focus">FAQ</a>
              <Link href="/legal" className="hover:text-fg focus-visible:outline-2 focus-visible:outline-focus">Legal</Link>
            </nav>
            <div className="flex flex-wrap items-center gap-2"><LanguageSelector variant="text" /><HomeHeaderActions /></div>
          </div>
        </header>
        <main className="flex-1">
          <section className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-10 sm:px-8 lg:grid-cols-2 lg:gap-12 lg:py-12">
            <div className="min-w-0">
              <p className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-2 text-xs font-medium text-accent-strong"><ShieldCheck className="h-4 w-4 shrink-0" />Independent self-hosted email</p>
              <h1 className="mt-6 text-4xl font-semibold leading-tight tracking-tight sm:text-5xl lg:text-6xl">A better way to <span className="text-accent-strong">stay connected.</span></h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-fg-secondary sm:text-lg">Your email, your domain, your workspace. Bring your conversations and team communication together with Mail by Shah Dhairya.</p>
              <HomeHeroActions />
              <p className="mt-4 text-xs leading-5 text-fg-muted">Accounts are provisioned by your workspace administrator. First-time installation setup is available when needed.</p>
              <div className="mt-6 flex flex-wrap gap-x-4 gap-y-2 border-t border-line pt-5 text-xs font-medium text-fg-secondary">
                <span className="inline-flex items-center gap-2"><Globe2 className="h-4 w-4 text-accent" />Custom domains</span>
                <span className="inline-flex items-center gap-2"><Users className="h-4 w-4 text-accent" />Shared access</span>
                <span className="inline-flex items-center gap-2"><KeyRound className="h-4 w-4 text-accent" />Passkeys</span>
              </div>
            </div>
            <div id="workspace" className="min-w-0 scroll-mt-6">
              <HomeMailOrbit appName={branding.appName} artworkUrl={branding.hasCustomIcon ? iconUrl : "/mail-brand-artwork.webp"} />
            </div>
          </section>
          <section id="features" className="border-y border-line bg-surface">
            <div className="mx-auto max-w-7xl scroll-mt-6 px-4 py-10 sm:px-8 lg:py-12">
              <p className="text-xs font-semibold uppercase tracking-wide text-accent-strong">Built for everyday communication</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight">Everything you need to make email yours.</h2>
              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {features.map(({ icon: Icon, title, body }) => (
                  <article key={title} className="rounded-2xl border border-line bg-canvas p-5">
                    <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-accent-tint text-accent"><Icon className="h-6 w-6" /></span>
                    <h3 className="font-semibold">{title}</h3><p className="mt-2 text-sm leading-6 text-fg-secondary">{body}</p>
                  </article>
                ))}
              </div>
            </div>
          </section>
          <section id="how-it-works" className="mx-auto max-w-7xl scroll-mt-6 px-4 py-10 sm:px-8 lg:py-12">
            <div className="grid gap-6 lg:grid-cols-2 lg:items-center">
              <div><p className="text-xs font-semibold uppercase tracking-wide text-accent-strong">Getting started</p><h2 className="mt-2 text-3xl font-semibold tracking-tight">From your first account to your next conversation.</h2><p className="mt-3 max-w-lg text-sm leading-6 text-fg-secondary">Whether your organization already uses Mail or you are configuring a new installation, follow the appropriate account setup path.</p><Button asChild className="mt-5 rounded-xl"><Link href="/register">{t("home.createAccount")}<ArrowRight className="h-4 w-4" /></Link></Button></div>
              <ol className="space-y-3">
                {[["Get an account","Your administrator provisions a mailbox, or you complete the first-run setup on a new installation."],["Sign in","Use your issued credentials or an enrolled passkey."],["Make it your workspace","Organize mail and use the features your administrator has enabled."]].map(([title,body],index)=><li key={title} className="flex items-start gap-4 rounded-2xl border border-line bg-surface p-4"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-tint font-semibold text-accent-strong">{index+1}</span><div><h3 className="font-semibold">{title}</h3><p className="mt-1 text-sm leading-6 text-fg-secondary">{body}</p></div></li>)}
              </ol>
            </div>
          </section>
          <section id="faq" className="mx-auto max-w-7xl scroll-mt-6 px-4 pb-10 sm:px-8">
            <div className="rounded-3xl border border-line bg-surface p-6 sm:p-8">
              <h2 className="text-2xl font-semibold tracking-tight">Frequently asked questions</h2>
              <div className="mt-4 divide-y divide-line">
                {[["Can I create an account?","For an existing installation, a workspace administrator must create your account. The Create Account page explains the available options."],["Can I use a custom domain?","Yes, a workspace administrator can configure supported domains and email delivery providers."],["What if I forget my password?","Use the password recovery option on the sign-in page. If recovery is unavailable, contact your administrator."],["Where can I find legal information?","See the dedicated Legal page for service information, privacy notes and open-source licensing."]].map(([q,a])=><details key={q} className="py-4"><summary className="cursor-pointer font-medium text-fg focus-visible:outline-2 focus-visible:outline-focus">{q}</summary><p className="mt-2 text-sm leading-6 text-fg-secondary">{a}</p></details>)}
              </div>
            </div>
          </section>
          <section className="mx-auto max-w-7xl px-4 pb-10 sm:px-8">
            <div className="flex flex-col justify-between gap-6 rounded-3xl border border-line bg-accent-surface p-6 sm:flex-row sm:items-center sm:p-8">
              <div className="flex min-w-0 items-center gap-4"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-surface text-accent"><Mail className="h-6 w-6" /></span><div><h2 className="text-xl font-semibold tracking-tight">Your next conversation starts here.</h2><p className="mt-1 text-sm leading-6 text-fg-secondary">Open your Mail workspace.</p></div></div>
              <div className="flex flex-wrap gap-3"><Button variant="outline" asChild><Link href="/register">{t("home.createAccount")}</Link></Button><Button asChild><Link href="/login">{t("home.logIn")}<ArrowRight className="h-4 w-4" /></Link></Button></div>
            </div>
          </section>
        </main>
        <SiteFooter />
      </div>
    </HomeAuthProvider>
  );
}
