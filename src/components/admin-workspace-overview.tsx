"use client";

import type { ComponentType } from "react";

type Metric = { label: string; value: number | string; detail: string; icon: ComponentType<{ className?: string }> };

export function AdminWorkspaceOverview({ metrics, loading, unavailable }: { metrics: Metric[]; loading: boolean; unavailable: boolean }) {
  return (
    <section aria-label="Workspace overview" aria-busy={loading} className="grid grid-cols-2 gap-3 lg:flex lg:gap-4">
      {metrics.map(({ label, value, detail, icon: Icon }) => (
        <div key={label} className="relative min-w-0 flex-1 rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-5">
          <div className="mb-4 flex items-center gap-2">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent-tint text-accent-strong">
              <Icon className="h-5 w-5" />
            </span>
            <p className="min-w-0 break-words text-xs font-medium text-fg-muted sm:text-sm">{label}</p>
          </div>
          <p className="break-words text-2xl font-semibold tracking-tight tabular-nums text-fg sm:text-3xl">{loading || unavailable ? "—" : value}</p>
          <p className="mt-2 border-t border-line pt-2 text-xs leading-5 text-fg-muted">{detail}</p>
        </div>
      ))}
    </section>
  );
}
