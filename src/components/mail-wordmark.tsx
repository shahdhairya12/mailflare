"use client";

import Link from "next/link";
import { useState } from "react";
import { Mail } from "@/components/icons";

export function MailWordmark({ appName = "Mail", iconUrl = "/mail-brand-icon.webp?v=2", homeLabel }: { appName?: string; iconUrl?: string; homeLabel?: string }) {
  const [failed, setFailed] = useState<string | null>(null);
  return (
    <Link href="/" aria-label={homeLabel ?? appName + " home"} className="inline-flex min-w-0 items-center gap-2.5 rounded-xl focus-visible:outline-2 focus-visible:outline-focus">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line bg-accent-tint shadow-sm sm:h-12 sm:w-12">
        {failed === iconUrl ? <Mail className="h-6 w-6 text-accent" /> : <img src={iconUrl} width={44} height={44} alt="" className="h-full w-full object-contain" onError={() => setFailed(iconUrl)} />}
      </span>
      <span className="min-w-0"><span className="block truncate text-lg font-semibold leading-tight sm:text-xl tracking-tight text-fg">{appName}</span><span className="block truncate text-xs leading-5 text-fg-muted">By Shah Dhairya</span></span>
    </Link>
  );
}
