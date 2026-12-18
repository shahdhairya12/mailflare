import { Fragment } from "react";
import { useLanguage } from "@/components/language-provider";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ListRow } from "@/components/ui/list";
import { cn } from "@/lib/utils";
import DomainDnsDetails from "./DomainDnsDetails";
import DomainDnsSkeleton from "./DomainDnsSkeleton";
import { domainSummaryRecords, getDnsAuthStatusLabel } from "./utils";
import {
  Check,
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Globe2,
  MoreVertical,
  RefreshCw,
  Star,
  Trash2,
} from "@/components/icons";
import type { DomainItemCardProps } from "./types";
import { defaultReceivingCopy } from "./platform-utils";
import { useProviderChecks } from "./use-provider-checks";

const menuItemClass = "flex cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-fg-body outline-none hover:bg-surface-muted focus:bg-surface-muted data-[disabled]:pointer-events-none data-[disabled]:opacity-50";

/** Badge colour for a provider status; neutral while it is unknown. */
function statusVariant(ready: boolean | null) {
  return ready === null ? "secondary" : ready ? "success" : "warning";
}

function StatusIcon({ ok, className }: { ok: boolean; className?: string }) {
  if (ok) return <Check className={cn(className, "text-success")} />;
  return <AlertTriangle className={cn(className, "text-warning")} />;
}

export default function DomainItemCard({
  item,
  dns,
  dnsDetails,
  platform,
  onSendingProviderChange,
  sendingProviderBusy,
  sendingProviderMessage,
  onReceivingProviderChange,
  receivingProviderBusy,
  receivingProviderMessage,
  onDnsChanged,
  dnsLoading = false,
  dnsError,
  expanded = false,
  removing,
  onRemove,
  onKeep,
  onToggleDns,
  onRecheckDns,
  onRecheckAll,
  recheckVersion,
  rechecking = false,
  canSetPrimary = false,
  onSetPrimary,
  settingPrimary = false,
  onSetup,
  setupRecord,
  setupMessage,
}: DomainItemCardProps) {
  const { t } = useLanguage();
  const auth = dns?.auth;
  const provider = useProviderChecks(item);
  // Off Workers, or on a manual zone, only the published MX says whether mail can arrive.
  const byMx = platform.runtime !== "cloudflare" || item.zoneId === "manual";
  const routingOk = byMx ? auth?.mx === "ok" : item.routingEnabled;
  const rowChecks = [
    ...provider.checks,
    ...(auth ? domainSummaryRecords(item, platform).map((record) => ({
      id: `dns-${record}`,
      label: record.toUpperCase(),
      title: `${record.toUpperCase()} · ${getDnsAuthStatusLabel(auth[record], t)}`,
      ok: auth[record] === "ok",
    })) : []),
  ];

  return (
    <ListRow className="group relative flex-col items-stretch gap-5 rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-6">
      <div className="flex items-start gap-3 sm:gap-4">
        <span className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-accent-tint text-accent-strong">
          <Globe2 className="h-5 w-5" />
          <img
            src={`https://${item.hostname}/favicon.ico`}
            alt=""
            className="absolute inset-0 h-full w-full object-contain p-1"
            onError={(event) => event.currentTarget.remove()}
          />
        </span>

        <div className="flex w-full min-w-0 flex-1 flex-col gap-2">
          <div className="flex min-w-0 items-center gap-2 pr-10">
            <span className="min-w-0 break-all text-base font-semibold text-fg sm:text-lg">
              {item.hostname}
            </span>
            {item.isPrimary && <Badge variant="outline" className="shrink-0 px-1.5 py-0">{t("domains.badge.primary")}</Badge>}
          </div>

          {item.pendingDeletion && (
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="warning">{t("domains.badge.pendingDelete")}</Badge>
              <span className="text-xs text-fg-muted">
                {item.pendingDeletion.started
                  ? t("domains.removalRunning")
                  : t("domains.removalDate", { date: new Date(item.pendingDeletion.deleteAfter).toLocaleDateString() })}
              </span>
              {(!item.pendingDeletion.started || item.pendingDeletion.error) && (
                <Button type="button" variant="outline" size="sm" disabled={removing} onClick={() => onKeep(item)}>
                  {t("domains.keepDomain")}
                </Button>
              )}
              {item.pendingDeletion.error && <p className="w-full text-xs text-danger">{item.pendingDeletion.error}</p>}
            </div>
          )}

          <p className="text-xs text-fg-muted">{item.zoneId==="manual"?"Manual DNS": "Cloudflare-managed zone"}</p>
          <div className="flex flex-wrap gap-2">
            <Badge
              variant={item.status === "active" ? "success" : "warning"}
              className="gap-1"
            >
              <StatusIcon ok={item.status === "active"} className="h-3 w-3" />
              {item.status === "active" ? t("dns.status.active") : item.status === "pending" ? t("dns.status.pending") : item.status}
            </Badge>
            {item.receivingProvider === "cloudflare" ? (
              <Badge
                variant={routingOk ? "success" : "warning"}
                className="gap-1"
              >
                <StatusIcon ok={routingOk} className="h-3 w-3" />
                {platform.runtime === "cloudflare" ? t("domains.badge.routing") : t("domains.badge.receivingVia", { provider: t(defaultReceivingCopy(platform).titleKey) })}
              </Badge>
            ) : item.receivingProvider === "none" ? (
              <Badge variant="secondary" className="gap-1 opacity-50">
                {t("domains.badge.sendingOnly")}
              </Badge>
            ) : (
              <Badge variant={statusVariant(provider.receivingReady)} className="gap-1">
                {provider.receivingReady !== null && <StatusIcon ok={provider.receivingReady} className="h-3 w-3" />}
                {t("domains.badge.receivingVia", { provider: item.receivingProvider === "ses" ? "Amazon SES" : "Resend" })}
              </Badge>
            )}
            {item.sendingProvider === "resend" || item.sendingProvider === "ses" || item.sendingProvider === "zoho" ? (
              <Badge variant={statusVariant(provider.sendingReady)} className="gap-1">
                {provider.sendingReady !== null && <StatusIcon ok={provider.sendingReady} className="h-3 w-3" />}
                {t("domains.badge.sendingVia", { provider: item.sendingProvider === "ses" ? "Amazon SES" : item.sendingProvider === "zoho" ? "Zoho CPaaS" : "Resend" })}
              </Badge>
            ) : item.sendingProvider === "none" ? (
              <Badge variant="secondary" className="gap-1 opacity-50">
                {t("domains.badge.receivingOnly")}
              </Badge>
            ) : (
              <Badge
                variant={item.sendingEnabled ? "success" : "warning"}
                className="gap-1"
              >
                <StatusIcon ok={item.sendingEnabled} className="h-3 w-3" />
                {t("domains.badge.sending")}
              </Badge>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-surface-subtle p-3 text-xs">
            {rowChecks.map((check) => (
              <Fragment key={check.id}>
                <span className="flex items-center gap-1 rounded-md border border-line bg-surface-subtle px-2 py-1 text-fg-muted" title={check.title}>
                  <span>{check.label}</span>
                  <StatusIcon ok={check.ok} className="h-3.5 w-3.5" />
                </span>
              </Fragment>
            ))}
            <span className="flex-1" />
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() => onToggleDns(item.id)}
              className="flex cursor-pointer items-center gap-1 rounded-lg border border-line px-3 py-2 text-xs font-medium text-accent-strong hover:bg-accent-tint focus-visible:outline-focus"
            >
              {expanded ? (
                <>
                  {t("domains.hideDetails")} <ChevronRight className="h-3 w-3" />
                </>
              ) : (
                <>
                  {t("domains.showDetails")} <ChevronDown className="h-3 w-3" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {expanded &&
        (dnsDetails ? (
          <DomainDnsDetails
            domain={item}
            dns={dnsDetails}
            platform={platform}
            onRecheck={() => onRecheckAll(item.id)}
            recheckVersion={recheckVersion}
            onSendingProviderChange={onSendingProviderChange}
            sendingProviderBusy={sendingProviderBusy}
            sendingProviderMessage={sendingProviderMessage}
            onReceivingProviderChange={onReceivingProviderChange}
            receivingProviderBusy={receivingProviderBusy}
            receivingProviderMessage={receivingProviderMessage}
            onDnsChanged={onDnsChanged}
            onSetup={onSetup}
            setupRecord={setupRecord}
            setupMessage={setupMessage}
          />
        ) : dnsError ? (
          <div role="alert" className="space-y-2 rounded-xl border border-danger-line bg-danger-tint p-4 text-sm text-danger-strong"><p className="font-semibold">Could not verify domain configuration</p><p className="break-words">{dnsError}</p><Button variant="outline" size="sm" disabled={rechecking} onClick={()=>onRecheckDns(item.id)}>{t("domains.recheckDns")}</Button></div>
        ) : dnsLoading ? (
          <DomainDnsSkeleton />
        ) : null)}

      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="absolute right-4 top-4 h-8 w-8 p-0"
            disabled={removing}
            aria-label={t("domains.actionsFor", { host: item.hostname })}
          >
            <MoreVertical className="h-4 w-4" />
          </Button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align="end"
            sideOffset={6}
            className="z-50 min-w-40 rounded-lg border border-line bg-surface p-1 text-sm shadow-lg"
          >
            <DropdownMenu.Item
              disabled={rechecking}
              onSelect={() => onRecheckDns(item.id)}
              className={menuItemClass}
            >
              <RefreshCw className={cn("h-4 w-4", rechecking && "animate-spin")} />
              {t("domains.recheckDns")}
            </DropdownMenu.Item>
            {canSetPrimary && !item.pendingDeletion && (
              <DropdownMenu.Item
                disabled={item.isPrimary || settingPrimary}
                onSelect={() => onSetPrimary(item)}
                className={menuItemClass}
              >
                <Star className="h-4 w-4" />
                {t("domains.setPrimary")}
              </DropdownMenu.Item>
            )}
            {!item.pendingDeletion && (
              <DropdownMenu.Item
                disabled={removing}
                onSelect={() => onRemove(item)}
                className="flex cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-danger-strong outline-none hover:bg-danger-tint focus:bg-danger-tint data-[disabled]:pointer-events-none data-[disabled]:opacity-50"
              >
                <Trash2 className="h-4 w-4" />
                {t("domains.removeDomain")}
              </DropdownMenu.Item>
            )}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </ListRow>
  );
}
