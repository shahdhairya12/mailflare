"use client";
import type { ComponentType } from "react";

type Metric = { label: string; value: number; detail: string; icon: ComponentType<{ className?: string }> };
export function AdminWorkspaceOverview({ metrics, loading, unavailable }: { metrics: Metric[]; loading: boolean; unavailable: boolean }) {
 return <section aria-label="Workspace overview" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
 {metrics.map(({label,value,detail,icon:Icon})=><div key={label} className="min-w-0 rounded-2xl border border-line bg-surface p-3 sm:p-4">
 <div className="flex items-center justify-between gap-2"><p className="text-xs font-medium text-fg-muted">{label}</p><span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-accent-tint text-accent-strong"><Icon className="h-4 w-4"/></span></div>
 <p className="mt-2 text-2xl font-semibold tabular-nums text-fg sm:text-3xl">{loading||unavailable?"—":value}</p>
 <p className="mt-1 text-xs leading-4 text-fg-muted">{detail}</p>
 </div>)}
 </section>;
}
