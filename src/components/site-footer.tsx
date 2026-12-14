"use client";

import Link from "next/link";
import { ArrowRight, Globe2, ShieldCheck } from "@/components/icons";
import { useBranding } from "./branding-provider";
import { MailWordmark } from "./mail-wordmark";

export function SiteFooter({ compact = false }: { compact?: boolean }) {
  const branding = useBranding();
  const credit = <span>Built and deployed by <a href="https://shahdhairyah.in" target="_blank" rel="noopener noreferrer" className="font-semibold text-fg hover:underline focus-visible:outline-2 focus-visible:outline-focus">Shah Dhairya</a> <span className="text-fg-muted">(shahdhairyah.in)</span></span>;
  const linkClass = "rounded-md text-fg-secondary hover:text-accent-strong hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-focus";
  if (compact) return <footer data-site-footer="compact" className="shrink-0 border-t border-line bg-surface px-3 py-2.5 text-xs text-fg-muted"><div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-center"><span className="inline-flex items-center gap-1.5 font-medium text-fg-secondary"><Globe2 className="h-3.5 w-3.5 text-accent"/>{branding.appName}</span>{credit}<nav aria-label="Footer information" className="flex flex-wrap justify-center gap-3"><Link href="/about" className={linkClass}>About</Link><Link href="/legal" className={linkClass}>Legal</Link><Link href="/legal#privacy" className={linkClass}>Privacy</Link></nav></div></footer>;
  return (
    <footer data-site-footer="public" className="shrink-0 border-t border-line bg-surface text-sm text-fg-muted">
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-linear-to-r from-accent-tint to-surface-subtle px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-line bg-surface text-accent-strong"><ShieldCheck className="h-5 w-5"/></span><div><p className="font-semibold text-fg">Your identity. Your workspace.</p><p className="mt-1 text-xs text-fg-muted">Independent email and collaboration.</p></div></div>
          <Link href="/login" className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-on-fill hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-focus">Open workspace <ArrowRight className="h-4 w-4"/></Link>
        </div>
        <div className="grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.5fr)_repeat(3,minmax(0,1fr))]">
          <div className="min-w-0"><MailWordmark appName={branding.appName} iconUrl={branding.iconUrl}/><p className="mt-4 max-w-xs text-sm leading-6">Your own domain, conversations and connected tools. An independently hosted workspace with administrator-managed access.</p><span className="mt-4 inline-flex items-center gap-2 rounded-full border border-line bg-surface-subtle px-3 py-1.5 text-xs font-medium text-fg-secondary"><Globe2 className="h-4 w-4 text-accent"/>Self-hosted edition</span></div>
          <nav aria-label="Workspace links" className="flex flex-col items-start gap-3"><p className="font-semibold text-fg">Workspace</p><Link href="/" className={linkClass}>Home</Link><Link href="/#features" className={linkClass}>Features</Link><Link href="/#how-it-works" className={linkClass}>Experience</Link><Link href="/login" className={linkClass}>Sign in</Link></nav>
          <nav aria-label="Support links" className="flex flex-col items-start gap-3"><p className="font-semibold text-fg">Help &amp; support</p><Link href="/#faq" className={linkClass}>Common questions</Link><Link href="/forgot-password" className={linkClass}>Recover account</Link><Link href="/legal#contact" className={linkClass}>Contact &amp; support</Link></nav>
          <nav aria-label="Legal links" className="flex flex-col items-start gap-3"><p className="font-semibold text-fg">Trust &amp; information</p><Link href="/about" className={linkClass}>About</Link><Link href="/legal" className={linkClass}>Legal Center</Link><Link href="/legal#privacy" className={linkClass}>Privacy</Link><Link href="/legal#use" className={linkClass}>Acceptable use</Link><Link href="/legal#license" className={linkClass}>Open-source notices</Link></nav>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-4 text-xs">{credit}<span>Independent self-hosted edition</span></div>
      </div>
    </footer>
  );
}
