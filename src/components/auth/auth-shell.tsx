"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckCircle2, ShieldCheck } from "@/components/icons";
import { useBranding } from "@/components/branding-provider";
import { LanguageSelector } from "@/components/language-selector";
import { SiteFooter } from "@/components/site-footer";
import type { AuthShellProps } from "./types";

export function AuthShell({ icon: Icon, title, description, children, footer, steps }: AuthShellProps) {
  const branding = useBranding();
  const [iconUrl, setIconUrl] = useState(branding.iconUrl);
  const [iconFailed, setIconFailed] = useState(false);
  const [brandingIconUrl, setBrandingIconUrl] = useState(branding.iconUrl);
  if (brandingIconUrl !== branding.iconUrl) {
    setBrandingIconUrl(branding.iconUrl);
    setIconUrl(branding.iconUrl);
    setIconFailed(false);
  }

  return (
    <div className="flex min-h-dvh flex-col bg-canvas pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)] pb-[env(safe-area-inset-bottom)] text-fg">
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <Link href="/" className="flex min-w-0 items-center gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-focus">
          {iconFailed ? <Icon className="h-10 w-10 shrink-0 text-accent" /> : <img src={iconUrl} width={40} height={40} className="shrink-0 rounded-xl object-contain" alt="" onError={() => { if (iconUrl !== "/mail-brand-icon.webp") setIconUrl("/mail-brand-icon.webp"); else setIconFailed(true); }} />}
          <span className="min-w-0"><span className="block truncate text-xl font-semibold tracking-tight">{branding.appName}</span><span className="block text-xs text-fg-muted">By Shah Dhairya</span></span>
        </Link>
        <LanguageSelector variant="text" />
      </header>
      <main className="mx-auto flex w-full max-w-6xl flex-1 items-center px-4 py-6 sm:px-6 lg:py-10">
        <div className="grid w-full overflow-hidden rounded-3xl border border-line bg-surface shadow-lg lg:grid-cols-2">
          <section className="hidden min-w-0 flex-col justify-center gap-6 border-e border-line bg-accent-surface p-10 lg:flex">
            <img src={branding.hasCustomIcon ? branding.iconUrl : "/mail-brand-artwork.webp"} width={224} height={224} alt={branding.appName} className="mx-auto h-auto w-full max-w-56 rounded-3xl object-contain shadow-xl" />
            <div className="text-center"><p className="text-3xl font-semibold tracking-tight">{branding.appName}</p><p className="mt-2 text-sm text-fg-secondary">By Shah Dhairya</p></div>
            <p className="text-center text-sm text-fg-muted">Your email. Your workspace.</p>
            <div className="mx-auto w-full max-w-sm space-y-3 border-t border-line pt-6 text-sm text-fg-secondary"><p className="flex items-center gap-2"><ShieldCheck className="h-5 w-5 shrink-0 text-accent" />Password and passkey authentication</p><p className="flex items-center gap-2"><CheckCircle2 className="h-5 w-5 shrink-0 text-success-accent" />Self-hosted email workspace</p></div>
          </section>
          <section className="flex min-w-0 flex-col justify-center p-6 sm:p-10 lg:p-12">
            <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-accent-tint text-accent"><Icon className="h-6 w-6" /></span>
            <h1 className="text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{title}</h1>
            {description && <p className="mt-3 text-sm leading-6 text-fg-secondary">{description}</p>}
            {steps && <div className="mt-6 flex flex-wrap gap-2 text-xs font-semibold">{steps.map((step, index) => <span key={step.label} className={step.active ? "rounded-full bg-accent-tint px-3 py-1 text-accent-strong" : "rounded-full bg-surface-muted px-3 py-1 text-fg-muted"}>{index + 1} {step.label}</span>)}</div>}
            <div className="mt-8 w-full">{children}</div>
            {footer && <div className="mt-6 border-t border-line pt-6 text-sm font-medium text-accent-strong">{footer}</div>}
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
