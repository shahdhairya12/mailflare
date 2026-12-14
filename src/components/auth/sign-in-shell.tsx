"use client";

import Link from "next/link";
import { ArrowLeft, Globe2, KeyRound, Mail, ShieldCheck } from "@/components/icons";
import { useBranding } from "@/components/branding-provider";
import { LanguageSelector } from "@/components/language-selector";
import { SiteFooter } from "@/components/site-footer";
import { MailWordmark } from "@/components/mail-wordmark";
import type { AuthShellProps } from "./types";

export function SignInShell({ icon: Icon, title, description, children, footer, steps }: AuthShellProps) {
  const branding = useBranding();
  return (
    <div className="safe-area flex min-h-dvh flex-col bg-canvas text-fg" data-auth-workspace="v2">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-8">
          <MailWordmark appName={branding.appName} iconUrl={branding.iconUrl} />
          <div className="flex items-center gap-3"><Link href="/" className="inline-flex items-center gap-2 rounded-lg text-sm font-medium text-fg-secondary hover:text-fg focus-visible:outline-2 focus-visible:outline-focus"><ArrowLeft className="h-4 w-4" />Home</Link><LanguageSelector variant="text" /></div>
        </div>
      </header>
      <main className="mx-auto grid w-full max-w-7xl flex-1 items-center gap-8 px-4 py-8 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-14 lg:py-12">
        <section className="relative isolate hidden min-w-0 overflow-hidden rounded-3xl border border-line bg-linear-to-br from-accent-tint via-accent-surface to-surface p-10 lg:block">
          <div aria-hidden="true" className="absolute -end-24 -top-24 -z-10 h-96 w-96 rounded-full border border-line-strong opacity-40"/>
          <div className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-2 text-xs font-semibold text-accent-strong"><ShieldCheck className="h-4 w-4"/>Independent email workspace</div>
          <p className="mt-8 max-w-lg text-4xl font-semibold leading-tight tracking-tight">A simpler way to stay connected.</p>
          <p className="mt-4 max-w-sm text-sm leading-6 text-fg-secondary">Access your conversations and the workspace tools your administrator has enabled.</p>
          <div className="my-8 flex items-center justify-center rounded-3xl border border-line bg-surface/60 p-8"><img src={branding.hasCustomIcon ? branding.iconUrl : "/mail-brand-artwork.webp"} width={160} height={160} alt="" className="h-40 w-40 rounded-3xl object-contain shadow-lg"/></div>
          <div className="grid gap-3 sm:grid-cols-2"><div className="rounded-2xl border border-line bg-surface p-4"><Mail className="mb-3 h-5 w-5 text-accent"/><p className="text-sm font-semibold">Connected inbox</p><p className="mt-1 text-xs text-fg-muted">Your mail in one place.</p></div><div className="rounded-2xl border border-line bg-surface p-4"><KeyRound className="mb-3 h-5 w-5 text-accent"/><p className="text-sm font-semibold">Account access</p><p className="mt-1 text-xs text-fg-muted">Password and passkey support.</p></div></div>
        </section>
        <section className="mx-auto w-full max-w-md">
          <div className="overflow-hidden rounded-3xl border border-line bg-surface shadow-xl">
            <div className="flex items-center gap-3 border-b border-line bg-linear-to-r from-accent-tint to-surface px-5 py-5 sm:px-8"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-line bg-surface text-accent-strong"><Icon className="h-6 w-6"/></span><div><p className="text-xs font-semibold uppercase tracking-wide text-accent-strong">Account access</p><p className="mt-1 text-xs text-fg-muted">{branding.appName} workspace</p></div></div>
            <div className="p-5 sm:p-8">
              <h1 className="text-3xl font-semibold leading-tight tracking-tight">{title}</h1>
              {description && <p className="mt-3 text-sm leading-6 text-fg-secondary">{description}</p>}
              {steps && <ol className="mt-6 grid grid-cols-3 gap-2">{steps.map((step,index)=><li key={step.label} aria-current={step.active?"step":undefined} className={`min-w-0 rounded-xl border px-2 py-2 text-xs font-medium ${step.active?"border-line-strong bg-accent-tint text-accent-strong":"border-line bg-surface-subtle text-fg-muted"}`}><span className="block text-[10px] font-semibold">0{index+1}</span>{step.label}</li>)}</ol>}
              <div className="mt-6">{children}</div>
              {footer && <div className="mt-6 border-t border-line pt-5">{footer}</div>}
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-fg-secondary"><span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-accent"/>Account protection</span><span className="inline-flex items-center gap-1.5"><Globe2 className="h-4 w-4 text-accent"/>Self-hosted</span></div>
          <p className="mt-4 text-center text-xs leading-5 text-fg-muted">Need assistance? Contact your workspace administrator. <Link href="/legal" className="font-medium text-accent-strong hover:underline">Privacy &amp; legal</Link></p>
        </section>
      </main>
      <SiteFooter compact />
    </div>
  );
}
