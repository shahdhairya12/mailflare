import type { ReactNode } from "react";
import Link from "next/link";

type PublicHeaderProps = {
  appName: string;
  iconUrl: string;
  homeLabel?: string;
  current?: "home" | "legal";
  actions?: ReactNode;
};

export function PublicHeader({ appName, iconUrl, homeLabel, current = "home", actions }: PublicHeaderProps) {
  const links = [
    { href: "/#features", label: "Features" },
    { href: "/#how-it-works", label: "Experience" },
    { href: "/#faq", label: "Help" },
    { href: "/legal", label: "Legal" },
  ];
  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-8">
        <Link href="/" aria-label={homeLabel ?? appName + " home"} className="flex min-w-0 items-center gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-focus">
          <img src={iconUrl} width={44} height={44} alt="" className="shrink-0 rounded-xl object-contain" />
          <span className="min-w-0"><span className="block truncate text-xl font-semibold tracking-tight">{appName}</span><span className="block text-xs text-fg-muted">By Shah Dhairya</span></span>
        </Link>
        <nav aria-label="Main navigation" className="order-3 flex w-full flex-wrap items-center justify-center gap-1 border-t border-line pt-3 lg:order-none lg:w-auto lg:border-0 lg:pt-0">
          {links.map(link => <Link key={link.href} href={link.href} aria-current={current === "legal" && link.href === "/legal" ? "page" : undefined} className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-focus ${current === "legal" && link.href === "/legal" ? "bg-accent-tint text-accent-strong" : "text-fg-secondary"}`}>{link.label}</Link>)}
        </nav>
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      </div>
    </header>
  );
}
