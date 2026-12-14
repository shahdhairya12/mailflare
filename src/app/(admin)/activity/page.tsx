"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Activity, LogIn, LogOut, RefreshCw } from "@/components/icons";
import { AdminWorkspaceOverview } from "@/components/admin-workspace-overview";
import { useLanguage } from "@/components/language-provider";
import { Badge, Panel, Skeleton } from "@/design-system";
import {
  fetchActivity,
  formatActivityDate,
  getActivityLabel,
  getActivityMetadata,
} from "./utils";

export default function ActivityPage() {
  const { t } = useLanguage();
  const activity = useQuery({
    queryKey: ["activity"],
    queryFn: fetchActivity,
  });

  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("all");
  const logs = activity.data ?? [];
  const visible = logs.filter(log => { const metadata = getActivityMetadata(log); return (actionFilter === "all" || log.action === actionFilter) && [log.actorEmail, log.action, metadata.device, metadata.platform, metadata.city, metadata.country, metadata.ipAddress].some(value=>value?.toLowerCase().includes(search.trim().toLowerCase())); });
  return (
    <div data-admin-workspace="activity" className="min-w-0 space-y-6 pb-6">
      <header className="flex flex-wrap items-center justify-between gap-5 rounded-3xl border border-line bg-linear-to-br from-accent-tint via-surface to-surface px-5 py-6 sm:px-8 sm:py-8"><div className="min-w-0 flex-1"><p className="mb-3 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-accent-strong"><Activity className="h-4 w-4" aria-hidden="true" />Security activity</p><h1 className="text-3xl font-semibold tracking-tight text-fg md:text-4xl">{t("activity.title")}</h1><p className="mt-2 text-sm text-fg-muted">{t("activity.description")}</p></div><Button type="button" variant="outline" disabled={activity.isFetching} onClick={()=>void activity.refetch()}><RefreshCw className={`h-4 w-4 ${activity.isFetching ? "animate-spin" : ""}`}/>Refresh</Button></header>
      <AdminWorkspaceOverview loading={activity.isLoading} unavailable={activity.isError} metrics={[{label:"Recorded events",value:logs.length,detail:"Events returned by the server",icon:Activity},{label:"Sign-ins",value:logs.filter(log=>log.action==="auth.login").length,detail:"Recorded login events",icon:LogIn},{label:"Sign-outs",value:logs.filter(log=>log.action==="auth.logout").length,detail:"Recorded logout events",icon:LogOut}]}/>
      <div className="space-y-3 min-w-0 rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-6"><div><h2 className="text-lg font-semibold text-fg">Event history</h2><p className="text-xs text-fg-muted">{activity.isLoading || activity.isError ? "Activity records" : `${visible.length} of ${logs.length} events`}</p></div><div className="flex flex-wrap gap-2"><Input className="min-w-0 flex-1" aria-label="Search activity" placeholder="Search user, device or IP" value={search} onChange={e=>setSearch(e.target.value)}/><Select aria-label="Filter activity" value={actionFilter} onChange={e=>setActionFilter(e.target.value)}><option value="all">All events</option><option value="auth.login">Sign-ins</option><option value="auth.logout">Sign-outs</option></Select></div>{activity.isError && <p role="alert" className="rounded-xl bg-danger-tint p-4 text-sm text-danger-strong">{activity.error.message}</p>}</div>

      <Panel asChild padding="none" className="overflow-x-auto">
        <section role="region" tabIndex={0} aria-label={t("activity.title")}>
          <table className="w-full min-w-[760px] table-fixed text-left">
            <thead className="border-b border-line-subtle bg-surface-subtle text-xs font-semibold uppercase tracking-wide text-fg-muted">
              <tr>
                <th scope="col" className="w-32 px-5 py-3">{t("activity.col.activity")}</th>
                <th scope="col" className="px-5 py-3">{t("activity.col.user")}</th>
                <th scope="col" className="w-64 px-5 py-3">{t("activity.col.device")}</th>
                <th scope="col" className="w-48 px-5 py-3">{t("activity.col.time")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-subtle">
              {activity.isLoading &&
                Array.from({ length: 7 }, (_, index) => (
                  <tr key={index}>
                    <td className="px-5 py-4">
                      <Skeleton className="h-6 w-20" />
                    </td>
                    <td className="px-5 py-4">
                      <Skeleton className="h-9 w-48" />
                    </td>
                    <td className="px-5 py-4">
                      <Skeleton className="h-9 w-40" />
                    </td>
                    <td className="px-5 py-4">
                      <Skeleton className="h-4 w-32" />
                    </td>
                  </tr>
                ))}
              {!activity.isLoading && !activity.isError && visible.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-5 py-4 text-sm text-fg-muted">
                    {logs.length === 0 ? t("activity.none") : "No matching events."}
                  </td>
                </tr>
              )}
              {(!activity.isError ? visible : []).map((log) => {
                const metadata = getActivityMetadata(log);
                const Icon = log.action === "auth.logout" ? LogOut : LogIn;
                return (
                  <tr key={log.id} className="align-top hover:bg-surface-subtle/70">
                    <td className="px-5 py-4">
                      <Badge variant="outline" className="gap-1">
                        <Icon className="h-3 w-3" />
                        {getActivityLabel(log.action, t)}
                      </Badge>
                    </td>
                    <td className="px-5 py-4">
                      <p className="flex flex-col truncate no-font-mono">
                        <span>{log.actorEmail ?? t("activity.unknownEmail")}</span>
                      </p>
                      <small className="text-fg-muted">
                        {metadata.city || t("activity.unknownCity")} •{" "}
                        {metadata.country || t("activity.unknownCountry")}
                      </small>
                    </td>
                    <td className="px-5 py-4">
                      <p className="flex flex-col truncate no-font-mono">
                        {metadata.device ?? t("activity.unknownDevice")}
                      </p>

                      <small className="text-fg-muted">
                        {metadata.platform || t("activity.unknownPlatform")} •{" "}
                        {metadata.ipAddress ?? t("activity.unknownIp")}
                      </small>
                    </td>
                    <td className="px-5 py-4 text-sm text-fg-muted">
                      {formatActivityDate(log.createdAt)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      </Panel>
    </div>
  );
}
