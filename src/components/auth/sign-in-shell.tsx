"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Globe2, KeyRound, Mail, ShieldCheck } from "@/components/icons";
import { useBranding } from "@/components/branding-provider";
import { LanguageSelector } from "@/components/language-selector";
import { SiteFooter } from "@/components/site-footer";
import type { AuthShellProps } from "./types";

export function SignInShell({ icon: Icon, title, description, children }: AuthShellProps) {
  const branding = useBranding();
  const [failedLogo, setFailedLogo] = useState<string | null>(null);
  const [failedArtwork, setFailedArtwork] = useState<string | null>(null);
  const art = branding.hasCustomIcon ? branding.iconUrl : "/mail-brand-artwork.webp";
  return (
    <div className="safe-area flex min-h-dvh flex-col bg-canvas text-fg">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-8">
          <Link href="/" className="flex min-w-0 items-center gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-focus">
            {failedLogo === branding.iconUrl ? <Mail className="h-10 w-10 shrink-0 text-accent" /> : <img src={branding.iconUrl} width={40} height={40} alt="" className="shrink-0 rounded-xl object-contain" onError={() => setFailedLogo(branding.iconUrl)} />}
            <span className="min-w-0"><span className="block truncate text-xl font-semibold tracking-tight">{branding.appName}</span><span className="block text-xs text-fg-muted">By Shah Dhairya</span></span>
          </Link>
          <div className="flex items-center gap-4">
            <Link href="/" className="inline-flex items-center gap-2 rounded-lg text-sm font-medium text-fg-secondary hover:text-fg focus-visible:outline-2 focus-visible:outline-focus"><ArrowLeft className="h-4 w-4" />Home</Link>
            <LanguageSelector variant="text" />
          </div>
        </div>
      </header>
      <main className="mx-auto grid w-full max-w-7xl flex-1 items-center gap-6 px-4 py-8 sm:px-8 lg:grid-cols-2 lg:gap-12 lg:py-12">
        <section className="mx-auto w-full max-w-md">
          <div className="rounded-3xl border border-line bg-surface p-5 shadow-lg sm:p-8">
            <div className="mb-5 flex items-center justify-between gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent-tint text-accent"><Icon className="h-6 w-6" /></span>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-fg-muted"><ShieldCheck className="h-4 w-4 text-accent" />Account access</span>
            </div>
            <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
            {description && <p className="mt-2 text-sm leading-6 text-fg-secondary">{description}</p>}
            <div className="mt-6">{children}</div>
          </div>
          <p className="mt-4 text-center text-xs leading-5 text-fg-muted">Need assistance? Contact your workspace administrator. <Link href="/legal" className="font-medium text-accent-strong hover:underline">Privacy &amp; legal</Link></p>
        </section>
        <section aria-label="Mail brand experience" className="relative isolate hidden min-w-0 overflow-hidden rounded-3xl border border-line bg-accent-surface p-10 lg:block">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 flex items-center justify-center overflow-hidden">
            <div className="absolute aspect-square w-full rounded-full border border-line-strong opacity-50" />
            <div className="absolute aspect-square w-3/4 rounded-full border border-line bg-accent-tint opacity-60" />
            <div className="absolute aspect-square w-1/2 rounded-full border border-line-strong opacity-70" />
          </div>
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-accent-strong">Your personal workspace</p>
            <span className="rounded-full border border-line bg-surface px-3 py-1 text-xs text-fg-muted">Self-hosted</span>
          </div>
          <div className="flex flex-col items-center gap-4 py-10">
            <div className="rounded-3xl border border-line bg-surface p-3 shadow-xl">
              {failedArtwork === art ? <div className="flex h-48 w-48 items-center justify-center rounded-2xl bg-accent-tint"><Mail className="h-16 w-16 text-accent" /></div> : <img src={art} width={192} height={192} alt="" onError={() => setFailedArtwork(art)} className="h-48 w-48 rounded-2xl object-contain" />}
            </div>
            <div className="flex flex-wrap justify-center gap-2 text-xs font-medium text-fg-secondary">
              <span className="flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-2"><Globe2 className="h-4 w-4 text-accent" />Your identity</span>
              <span className="flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-2"><KeyRound className="h-4 w-4 text-accent" />Your access</span>
            </div>
          </div>
          <div className="border-t border-line pt-6">
            <p className="text-3xl font-semibold leading-tight tracking-tight">Come back to<br />what matters.</p>
            <p className="mt-3 max-w-sm text-sm leading-6 text-fg-secondary">One familiar place for your conversations, your domain and your everyday work.</p>
          </div>
        </section>
      </main>
      <SiteFooter compact />
    </div>
  );
}
