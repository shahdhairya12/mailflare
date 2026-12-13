"use client";

import { useState } from "react";
import { Inbox, Mail, ArrowRight } from "@/components/icons";
import { Button } from "@/design-system";
import Link from "next/link";

type SampleMessage = { sender: string; subject: string; preview: string; label: string };

export function HomeWorkspacePreview({ appName, iconUrl, inboxLabel, messages }: {
  appName: string; iconUrl: string; inboxLabel: string; messages: SampleMessage[];
}) {
  const [selected, setSelected] = useState(0);
  const message = messages[selected];
  return (
    <section aria-label="Illustrative workspace preview" className="min-w-0 overflow-hidden rounded-3xl border border-line bg-surface shadow-xl">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
        <div className="flex min-w-0 items-center gap-2"><img src={iconUrl} width={28} height={28} alt="" className="shrink-0 rounded-lg" /><span className="truncate text-sm font-semibold">{appName} Workspace</span></div>
        <span className="rounded-full bg-accent-tint px-2 py-1 text-xs font-medium text-accent-strong">Interactive demo</span>
      </header>
      <div className="grid min-w-0 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        <div className="min-w-0 border-b border-line sm:border-e sm:border-b-0 lg:border-e-0 lg:border-b xl:border-e xl:border-b-0">
          <div className="flex items-center gap-2 border-b border-line px-4 py-3"><Inbox className="h-5 w-5 shrink-0 text-accent" /><h2 className="min-w-0 flex-1 text-sm font-semibold">{inboxLabel}</h2><span className="rounded-full bg-surface-muted px-2 py-1 text-xs text-fg-secondary">{messages.length}</span></div>
          <div className="divide-y divide-line-subtle">
            {messages.map((item, index) => (
              <Button key={index} type="button" variant="ghost" aria-pressed={index === selected} onClick={() => setSelected(index)} className={`h-auto w-full justify-start gap-3 rounded-none px-3 py-3 text-start font-normal whitespace-normal ${index === selected ? "bg-accent-selected text-fg" : "text-fg-secondary"}`}>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-xs font-semibold text-accent-strong">{item.sender.slice(0, 2).toUpperCase()}</span>
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{item.subject}</span><span className="mt-1 block truncate text-xs text-fg-muted">{item.sender}</span></span>
              </Button>
            ))}
          </div>
        </div>
        <div className="min-w-0 bg-surface-subtle p-4" aria-live="polite">
          {message && <article>
            <span className="inline-flex items-center gap-2 text-xs font-medium text-accent-strong"><Mail className="h-4 w-4" />Message preview</span>
            <h3 className="mt-4 break-words text-lg font-semibold">{message.subject}</h3>
            <p className="mt-2 break-all text-xs text-fg-muted">{message.sender}</p>
            <div className="mt-4 border-t border-line pt-4 text-sm leading-6 text-fg-secondary">{message.preview}</div>
            <span className="mt-5 inline-block rounded-full bg-accent-tint px-3 py-1 text-xs font-medium text-accent-strong">{message.label}</span>
          </article>}
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-3">
        <p className="text-xs text-fg-muted">Sample messages only · No personal email data</p>
        <Button asChild size="sm" variant="ghost"><Link href="/login">Open your inbox <ArrowRight className="h-4 w-4" /></Link></Button>
      </div>
    </section>
  );
}
