"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "@/components/icons";
import { useBranding } from "./branding-provider";
import { MailWordmark } from "./mail-wordmark";

type PublicHeaderProps = {
  appName?: string;
  iconUrl?: string;
  homeLabel?: string;
  current?: "home" | "about" | "legal" | "auth";
  actions?: ReactNode;
};

const links = [
  { href: "/#features", label: "Features" },
  { href: "/#how-it-works", label: "Experience" },
  { href: "/#faq", label: "Help" },
  { href: "/about", label: "About" },
  { href: "/legal", label: "Legal" },
];

export function PublicHeader({ appName, iconUrl, homeLabel, current = "home", actions }: PublicHeaderProps) {
  const branding = useBranding();
  const auth = current === "auth";
  return (
    <header data-public-header="v2" className="relative z-20 shrink-0 border-b border-line bg-surface">
      <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-3 px-4 py-4 sm:px-8 xl:flex xl:justify-between xl:gap-6">
        <MailWordmark appName={appName ?? branding.appName} iconUrl={iconUrl ?? branding.iconUrl} homeLabel={homeLabel} />
        {!auth && <nav aria-label="Main navigation" className="hidden min-w-0 items-center justify-center gap-1 rounded-2xl border border-line bg-surface-subtle p-1.5 xl:flex xl:flex-nowrap">
          {links.map(link => {
            const active = (current === "legal" && link.href === "/legal") || (current === "about" && link.href === "/about");
            return <Link key={link.href} href={link.href} aria-current={active ? "page" : undefined} className={`whitespace-nowrap rounded-xl px-3 py-2.5 text-xs font-semibold transition-colors hover:bg-surface hover:text-fg focus-visible:outline-2 focus-visible:outline-focus sm:text-sm ${active ? "bg-surface text-accent-strong shadow-sm" : "text-fg-secondary"}`}>{link.label}</Link>;
          })}
        </nav>}
        {!auth && <details className="order-3 col-span-2 min-w-0 rounded-xl border border-line bg-surface-subtle xl:hidden"><summary className="flex min-h-11 cursor-pointer items-center justify-between px-3 text-sm font-semibold text-fg focus-visible:outline-2 focus-visible:outline-focus">Explore Mail <span aria-hidden="true" className="text-fg-muted">☰</span></summary><nav aria-label="Mobile navigation" className="grid grid-cols-2 gap-1 border-t border-line p-2 sm:grid-cols-5">{links.map(link => <Link key={link.href} href={link.href} onClick={event => { event.currentTarget.closest("details")?.removeAttribute("open"); }} className="flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-fg-secondary hover:bg-surface focus-visible:outline-2 focus-visible:outline-focus">{link.label}</Link>)}</nav></details>}
        {auth && <div className="hidden items-center gap-2 text-xs font-medium text-fg-muted xl:flex"><ShieldCheck className="h-4 w-4 text-accent"/>Account access</div>}
        <div className="flex min-w-0 max-w-[56vw] flex-wrap items-center justify-end gap-1.5 sm:max-w-none sm:gap-2">
          {auth && <Link href="/" aria-label="Back to home" className="inline-flex items-center gap-2 rounded-xl border border-line px-3 py-2 text-sm font-medium text-fg-secondary hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-focus"><ArrowLeft className="h-4 w-4"/><span className="hidden sm:inline">Home</span></Link>}
          {actions}
        </div>
      </div>
    </header>
  );
}
