import type { ReactNode } from "react";
import Link from "next/link";
import { MailWordmark } from "./mail-wordmark";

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
        <MailWordmark appName={appName} iconUrl={iconUrl} homeLabel={homeLabel} />
        <nav aria-label="Main navigation" className="order-3 flex w-full flex-wrap items-center justify-center gap-1 border-t border-line pt-3 lg:order-none lg:w-auto lg:border-0 lg:pt-0">
          {links.map(link => <Link key={link.href} href={link.href} aria-current={current === "legal" && link.href === "/legal" ? "page" : undefined} className={`rounded-xl px-3 py-2 text-sm font-medium transition-colors duration-200 hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-focus ${current === "legal" && link.href === "/legal" ? "bg-accent-tint text-accent-strong" : "text-fg-secondary"}`}>{link.label}</Link>)}
        </nav>
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      </div>
    </header>
  );
}
