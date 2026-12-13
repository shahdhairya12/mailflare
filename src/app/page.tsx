import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { heroMessages, sidebarItems } from "./utils";
import { Inbox, Mail, Search, ShieldCheck } from "@/components/icons";
import { getServerTranslator } from "@/lib/i18n/server";
import { getCurrentUser } from "@/lib/auth/cookies";
import { getEnv } from "@/lib/cloudflare";
import { LanguageSelector } from "@/components/language-selector";
import { getHomeBranding } from "./home-server-utils";
import { HomeAuthProvider } from "./home-auth";
import { HomeHeaderActions } from "./home-header-actions";
import { HomeHeroActions } from "./home-hero-actions";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const branding = await getHomeBranding();
  return {
    title: branding.appName,
    icons: { icon: branding.hasCustomIcon ? "/api/branding/icon" : "/icon-96.png" },
  };
}

export default async function HomePage() {
  const [branding, t, sessionUser] = await Promise.all([
    getHomeBranding(),
    getServerTranslator(),
    // A session lookup failure must not take down the public landing page.
    getCurrentUser(getEnv()).catch(() => null),
  ]);
  // Signed-in users skip the landing page; the inbox restores their last-used mailbox.
  if (sessionUser && !sessionUser.disabled) redirect("/inbox");

  // Render the signed-in account from the server response so the header does not
  // wait for hydration and an /api/auth/me round trip before showing it.
  const initialUser = sessionUser
    ? {
        id: sessionUser.id,
        email: sessionUser.email,
        name: sessionUser.name,
        role: sessionUser.role,
        hasAvatar: !!sessionUser.avatarKey,
        calendarEnabled: sessionUser.calendarEnabled,
        driveEnabled: sessionUser.driveEnabled,
      }
    : null;

  return (
    <HomeAuthProvider initialUser={initialUser}>
    <div className="safe-area min-h-dvh bg-canvas text-fg">
      <header className="mx-auto flex h-20 w-full max-w-7xl items-center justify-between gap-3 border-b border-line px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-3"
          aria-label={t("home.homeLabel", { app: branding.appName })}
        >
          <img src={branding.hasCustomIcon ? "/api/branding/icon" : "/icon-96.png"} height={32} width={32} alt="" />
          <span className="hidden text-lg font-semibold tracking-tight sm:inline">
            {branding.appName}
          </span>
        </Link>

        {/* <nav className="hidden items-center gap-6 text-sm font-medium text-neutral-600 md:flex">
					{landingNavItems.map((item) => (
						<a key={item.href} href={item.href} className="transition-colors hover:text-neutral-950">
							{item.label}
						</a>
					))}
				</nav> */}

        <div className="flex items-center gap-2">
          <div className="hidden sm:block">
            <LanguageSelector variant="text" />
          </div>
          <HomeHeaderActions />
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-12 sm:px-6 md:py-16 lg:grid-cols-2 lg:gap-12 lg:px-8">
          <div className="flex max-w-2xl flex-col justify-center">
            <div className="mb-6 flex w-fit items-center gap-2 rounded-full border border-line bg-accent-tint px-4 py-2 text-sm font-semibold text-accent-strong">
              <ShieldCheck className="h-4 w-4" />
              {t("home.badge")}
            </div>
            <h1 className="max-w-xl text-4xl font-semibold leading-tight tracking-tight text-fg sm:text-5xl lg:text-6xl">
              {t("home.headline")}
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-fg-secondary">
              {t("home.subheadline")}
            </p>
            <HomeHeroActions />
          </div>

          <div className="relative min-w-0 overflow-hidden rounded-3xl border border-line bg-surface p-2 shadow-xl">
            <div className="grid min-h-96 grid-cols-1 overflow-hidden rounded-2xl border border-line bg-surface sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
              <aside className="hidden min-w-0 flex-col gap-2 border-e border-line bg-surface-subtle px-3 py-5 sm:flex">
                <div className="mb-4 flex items-center gap-3 px-3 text-fg-body">
                  <Inbox className="h-5 w-5" />
                  <span className="font-semibold">{t("home.mockMail")}</span>
                </div>
                <div className="mb-3 flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-3 text-sm font-semibold text-on-fill shadow-sm">
                  <Mail className="h-4 w-4" />
                  {t("navigation.compose")}
                </div>
                {sidebarItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.labelKey}
                      className={`flex h-9 items-center justify-between rounded-xl px-3 text-sm font-medium ${
                        item.active
                          ? "bg-accent-selected text-accent-strong"
                          : "text-fg-secondary"
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <Icon className="h-4 w-4" />
                        {t(item.labelKey)}
                      </span>
                      {item.count && (
                        <span className="text-xs text-accent-strong">
                          {item.count}
                        </span>
                      )}
                    </div>
                  );
                })}
              </aside>

              <div className="flex min-w-0 flex-col">
                <div className="flex h-16 items-center gap-3 border-b border-line bg-surface px-4">
                  <div className="flex h-10 min-w-0 flex-1 items-center gap-3 rounded-xl bg-surface-muted px-3 text-fg-secondary">
                    <Search className="h-5 w-5" />
                    <span className="truncate text-sm">{t("search.mail")}</span>
                  </div>
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-on-fill">
                    <Mail className="h-4 w-4" />
                  </div>
                </div>

                <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-surface">
                  <div className="flex h-14 items-center justify-between border-b border-line px-4">
                    <div className="flex items-center gap-3">
                      <h2 className="text-lg font-semibold text-fg">
                        {t("home.mockPriority")}
                      </h2>
                      <span className="rounded-full bg-accent-tint px-2.5 py-1 text-xs font-medium text-accent-strong">
                        18
                      </span>
                    </div>
                    <span className="hidden text-sm font-medium text-fg-muted md:inline">
                      {t("home.mockUpdated")}
                    </span>
                  </div>
                  <div className="divide-y divide-line-subtle">
                    {heroMessages.map((message) => (
                      <div
                        key={message.sender}
                        className="grid min-h-16 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-3 py-3 text-sm hover:bg-canvas-hover"
                      >
                        <message.icon className="h-5 w-5 text-accent" />
                        <div className="min-w-0"><span className="block truncate font-semibold text-fg">
                          {message.sender}
                        </span>
                        <span className="block truncate text-fg-secondary">
                          <span className="font-medium text-fg">
                            {t(message.subjectKey)}
                          </span>
                          <span className="hidden text-neutral-500 md:inline">
                            {" "}
                            - {t(message.previewKey)}
                          </span>
                        </span></div>
                        <span className="max-w-24 truncate rounded-full bg-accent-tint px-2.5 py-1 text-xs font-semibold text-accent-strong">
                          {t(message.badgeKey)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* <section id="workflow" className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 pb-16 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:px-8">
					<div id="api" className="rounded-[1.75rem] bg-white p-6 shadow-sm shadow-neutral-200/50">
						<div className="mb-6 flex items-center justify-between gap-4">
							<div>
								<p className="text-sm font-semibold text-blue-700">Operational view</p>
								<h2 className="mt-1 text-2xl font-semibold tracking-tight">From DNS to delivery in one place.</h2>
							</div>
							<Clock3 className="hidden h-6 w-6 text-neutral-400 sm:block" />
						</div>
						<div className="grid gap-4 sm:grid-cols-3">
							{inboxStats.map((stat) => (
								<div key={stat.label} className="border-t border-neutral-200 pt-4">
									<p className="no-font-mono text-2xl font-semibold text-neutral-950">{stat.value}</p>
									<p className="mt-1 text-sm text-neutral-500">{stat.label}</p>
								</div>
							))}
						</div>
					</div>

					<div id="domains" className="rounded-[1.75rem] bg-white p-6 shadow-sm shadow-neutral-200/50">
						<p className="text-sm font-semibold text-blue-700">Delivery signals</p>
						<div className="mt-5 space-y-4">
							{deliverySignals.map((signal) => (
								<div key={signal} className="flex items-center gap-3 text-sm font-medium text-neutral-700">
									<CheckCircle2 className="h-5 w-5 text-blue-600" />
									<span>{signal}</span>
								</div>
							))}
						</div>
					</div>
				</section> */}
      </main>
    </div>
    </HomeAuthProvider>
  );
}
