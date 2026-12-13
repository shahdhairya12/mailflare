"use client";

import Link from "next/link";
import { ArrowLeft, Globe2, KeyRound, ShieldCheck } from "@/components/icons";
import { useBranding } from "@/components/branding-provider";
import { LanguageSelector } from "@/components/language-selector";
import { SiteFooter } from "@/components/site-footer";
import { MailWordmark } from "@/components/mail-wordmark";
import type { AuthShellProps } from "./types";

export function SignInShell({ icon: Icon, title, description, children }: AuthShellProps) {
  const branding = useBranding();
  return (
    <div className="safe-area flex min-h-dvh flex-col bg-canvas text-fg">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-8">
          <MailWordmark appName={branding.appName} iconUrl={branding.iconUrl} />
          <div className="flex items-center gap-3"><Link href="/" className="inline-flex items-center gap-2 rounded-lg text-sm font-medium text-fg-secondary hover:text-fg focus-visible:outline-2 focus-visible:outline-focus"><ArrowLeft className="h-4 w-4" />Home</Link><LanguageSelector variant="text" /></div>
        </div>
      </header>
      <main className="relative isolate flex flex-1 flex-col items-center justify-center overflow-hidden px-4 py-8 sm:px-8 sm:py-12">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"><div className="absolute -start-24 top-0 h-96 w-96 rounded-full border border-line bg-accent-tint opacity-50" /><div className="absolute -end-24 bottom-0 h-96 w-96 rounded-full border border-line-strong opacity-40" /></div>
        <section className="w-full max-w-md">
          <div className="overflow-hidden rounded-3xl border border-line bg-surface shadow-lg">
            <div className="border-b border-line bg-accent-surface px-5 py-5 sm:px-8">
              <div className="flex items-center gap-3"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-accent"><Icon className="h-6 w-6" /></span><div><p className="text-xs font-semibold uppercase tracking-wide text-accent-strong">Mail workspace</p><p className="mt-1 text-xs text-fg-secondary">Account access</p></div></div>
            </div>
            <div className="p-5 sm:p-8">
              <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
              {description && <p className="mt-2 text-sm leading-6 text-fg-secondary">{description}</p>}
              <div className="mt-6">{children}</div>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs font-medium text-fg-secondary"><span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-accent" />Account protection</span><span className="inline-flex items-center gap-1.5"><KeyRound className="h-4 w-4 text-accent" />Passkey support</span><span className="inline-flex items-center gap-1.5"><Globe2 className="h-4 w-4 text-accent" />Self-hosted</span></div>
          <p className="mt-4 text-center text-xs leading-5 text-fg-muted">Need assistance? Contact your workspace administrator. <Link href="/legal" className="font-medium text-accent-strong hover:underline">Privacy &amp; legal</Link></p>
        </section>
      </main>
      <SiteFooter compact />
    </div>
  );
}
