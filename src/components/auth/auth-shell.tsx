"use client";

import { useState } from "react";
import { Mail, ShieldCheck, KeyRound } from "@/components/icons";
import { useBranding } from "@/components/branding-provider";
import { LanguageSelector } from "@/components/language-selector";
import { SiteFooter } from "@/components/site-footer";
import { PublicHeader } from "@/components/public-header";
import type { AuthShellProps } from "./types";

export function AuthShell({ icon: Icon, title, description, children, footer, steps }: AuthShellProps) {
  const branding = useBranding();
  const [failedIcon, setFailedIcon] = useState<string | null>(null);
  const art = branding.hasCustomIcon ? branding.iconUrl : "/mail-brand-wordmark.webp";

  return (
    <div className="safe-area flex min-h-dvh flex-col bg-canvas text-fg">
      <PublicHeader current="auth" appName={branding.appName} iconUrl={branding.iconUrl} actions={<LanguageSelector variant="text" />} />
      <main className="mx-auto grid w-full max-w-7xl flex-1 items-stretch gap-6 px-4 pb-8 pt-2 sm:px-8 lg:grid-cols-2 lg:gap-10 lg:pb-12">
        <section aria-label="Mail workspace" className="relative hidden min-w-0 flex-col justify-between overflow-hidden rounded-3xl border border-line bg-accent-surface p-10 lg:order-2 lg:flex">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute -end-24 -top-24 h-80 w-80 rounded-full border border-line-strong bg-accent-tint opacity-50" />
            <div className="absolute -bottom-24 -start-20 h-80 w-80 rounded-full border border-line-strong opacity-60" />
          </div>
          <div className="relative">
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-2 text-xs font-medium text-fg-secondary"><ShieldCheck className="h-4 w-4 text-accent" /> Independent email workspace</span>
            <p className="mt-6 text-3xl font-semibold leading-tight tracking-tight">A space for every<br />conversation.</p>
            <p className="mt-3 max-w-sm text-sm leading-6 text-fg-secondary">One place to connect with the people and projects that matter.</p>
          </div>
          <div className="relative flex items-center justify-center py-10">
            <div className="w-full max-w-sm rounded-3xl border border-line bg-surface p-3 shadow-xl">
              {failedIcon === art ? <div className="flex aspect-square items-center justify-center rounded-2xl bg-accent-tint"><Mail className="h-16 w-16 text-accent" /></div> : <img src={art} alt={branding.appName + " by Shah Dhairya"} width={branding.hasCustomIcon ? 288 : 384} height={branding.hasCustomIcon ? 288 : 165} className="h-auto w-full rounded-2xl object-contain" onError={() => setFailedIcon(art)} />}
            </div>
          </div>
          <div className="relative grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-line bg-surface p-4"><Mail className="mb-3 h-5 w-5 text-accent" /><p className="text-sm font-semibold">Connected inbox</p><p className="mt-1 text-xs text-fg-muted">All your mail in one place.</p></div>
            <div className="rounded-2xl border border-line bg-surface p-4"><KeyRound className="mb-3 h-5 w-5 text-accent" /><p className="text-sm font-semibold">Flexible sign-in</p><p className="mt-1 text-xs text-fg-muted">Password and passkey support.</p></div>
          </div>
        </section>
        <section className="flex min-w-0 items-center justify-center py-2 sm:py-6 lg:order-1">
          <div className="w-full max-w-md rounded-3xl border border-line bg-surface p-6 shadow-lg sm:p-8">
            <div className="mb-5 flex items-center justify-between gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-accent-tint text-accent"><Icon className="h-6 w-6" /></span>
              <span className="flex items-center gap-1.5 text-xs text-fg-muted"><ShieldCheck className="h-4 w-4 text-accent" />Account access</span>
            </div>
            <h1 className="text-3xl font-semibold leading-tight tracking-tight">{title}</h1>
            {description && <p className="mt-3 text-sm leading-6 text-fg-secondary">{description}</p>}
            {steps && <ol className="mt-6 grid gap-2 sm:grid-cols-3">{steps.map((step, index) => <li key={step.label} aria-current={step.active ? "step" : undefined} className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${step.active ? "border-line-strong bg-accent-tint text-accent-strong" : "border-line bg-surface-subtle text-fg-muted"}`}><span className="font-semibold">{index + 1}.</span>{step.label}</li>)}</ol>}
            <div className="mt-6 w-full">{children}</div>
            {footer && <div className="mt-6 border-t border-line pt-5 text-sm font-medium text-accent-strong">{footer}</div>}
          </div>
        </section>
      </main>
      <SiteFooter compact />
    </div>
  );
}
