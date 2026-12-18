"use client";

import { mobilePrimaryActionClass } from "@/components/page-header-utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { Toaster } from "react-hot-toast";
import { useLanguage } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import { alertDialog, confirmDestructive } from "@/components/ui/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { List } from "@/components/ui/list";
import { AdminWorkspaceOverview } from "@/components/admin-workspace-overview";
import { domainOverview, filterDomains, type DomainFilter, type DomainSort } from "@/lib/admin/workspace-overview";
import { CheckCircle2, LoaderCircle, Plus, Globe2, ShieldCheck, Mail, AlertTriangle, Search, RefreshCw } from "@/components/icons";
import { authFetch } from "@/lib/auth/client";
import type { DnsAuthRecord, DnsStatusSummary, Domain, DomainDnsCache, DomainDnsView, DomainPreflight, ReceivingProvider, SendingProvider, LoginEmailOffer, SetPrimaryOffer, SetPrimaryPreview, DomainPlatform } from "./types";
import { canReceiveByDefault, canSendByDefault, defaultPlatform, defaultReceivingCopy, defaultReceivingHint, defaultSendingCopy, defaultSendingHint, sendsThroughCloudflare } from "./platform-utils";
import DomainItemCard from "./DomainItemCard";
import SetPrimaryDialog from "./SetPrimaryDialog";
import RemoveDomainDialog from "./RemoveDomainDialog";
import type { MailboxRemovalChoice } from "@/lib/domains/deletion-types";
import { SectionRowSkeleton } from "@/components/page-skeletons";
import { checkDomain } from "./utils";
import { confirmMxReplacement, createDomain, isMxConflictError, requestJson } from "./api";
import { StepUpDialog } from "@/components/settings/step-up-dialog";
import { useSecurityStatus } from "@/components/settings/security-status-store";
import { Select } from "@/components/ui/select";

export default function DomainsPage() {
  const { t } = useLanguage();
  const qc = useQueryClient();
  const [hostname, setHostname] = useState("");
  const [domainCheck, setDomainCheck] = useState<DomainPreflight | null>(null);
  const [domainChecking, setDomainChecking] = useState(false);
  const [skipDns, setSkipDns] = useState(false);
  const [sendingProvider, setSendingProvider] = useState<SendingProvider>("cloudflare");
  const [receivingProvider, setReceivingProvider] = useState<ReceivingProvider>("cloudflare");
  const [domainCheckError, setDomainCheckError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [search,setSearch]=useState("");
  const [filter,setFilter]=useState<DomainFilter>("all");
  const [sort,setSort]=useState<DomainSort>("primary");
  const [setupRecord, setSetupRecord] = useState<DnsAuthRecord | null>(null);
  const [setupMessage, setSetupMessage] = useState<string | null>(null);
  const [expandedDomainId, setExpandedDomainId] = useState<string | null>(null);
  const expandedIdRef = useRef<string | null>(null);
  const [dnsLoading, setDnsLoading] = useState(false);
  const [dnsError, setDnsError] = useState<string | null>(null);
  const [dnsViews, setDnsViews] = useState<DomainDnsCache>({});

  const { data, isLoading, isError, isFetching, refetch } = useQuery({
    queryKey: ["domains"],
    queryFn: async () => {
      const res = await authFetch("/api/domains?includeDns=true");
      if (!res.ok) throw new Error("Unable to load domains");
      return (await res.json()) as {
        domains: Domain[];
        dns: Record<string, DnsStatusSummary>;
        canSetPrimary?: boolean;
        platform?: DomainPlatform;
      };
    },
  });
  const platform = data?.platform ?? defaultPlatform;
  const managesDns = platform.managesDns;
  // The default choice is dropped where nothing can serve it.
  const sendingChoice = sendingProvider === "cloudflare" && !canSendByDefault(platform) ? "none" : sendingProvider;
  const receivingChoice = receivingProvider === "cloudflare" && !canReceiveByDefault(platform) ? "none" : receivingProvider;

  const create = useMutation({
    mutationFn: async () => {
      const normalized = hostname.toLowerCase().trim();
      let checkedDomain = domainCheck;
      if (skipDns) {
        checkedDomain = { hostname: normalized, zone: { id: "manual", name: normalized } };
      } else if (checkedDomain?.hostname !== normalized) {
        const result = await checkDomain(normalized);
        if (!result.ok || !result.domain) {
          throw new Error(result.error ?? t("onboarding.domainCheckFailed"));
        }
        checkedDomain = result.domain;
        setDomainCheck(result.domain);
      }
      if (!checkedDomain) throw new Error(t("onboarding.domainCheckFailed"));

      return createDomain({
        hostname: checkedDomain.hostname,
        enableRouting: true,
        skipDns,
        sendingProvider: sendingChoice,
        receivingProvider: receivingChoice,
      });
    },
    onSuccess: () => {
      setHostname("");
      setDomainCheck(null);
      setSkipDns(false);
      setSendingProvider("cloudflare");
      setReceivingProvider("cloudflare");
      setDomainCheckError(null);
      setCreateOpen(false);
      qc.invalidateQueries({ queryKey: ["domains"] });
    },
  });

  // Immediate removal starts only after explicit mailbox choices and typed confirmation.
  const [removeTarget, setRemoveTarget] = useState<Domain | null>(null);
  // A policy or TLS reports still published for the domain make the server answer 409; an admin can then force the
  // removal by typing the host name.
  const remove = useMutation({
    mutationFn: async ({ domain, mailboxes, confirm }: { domain: Domain; mailboxes: Record<string, MailboxRemovalChoice>; confirm: string }) => {
      const send = (force: boolean) =>
        authFetch(`/api/domains/${domain.id}`, {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mailboxes, force, confirm, immediate: true }),
        });
      let res = await send(false);
      let json = (await res.json().catch(() => null)) as { error?: string; code?: string; deleted?: boolean; cleanupPending?: boolean } | null;
      if (res.status === 409 && (json?.code === "MTA_STS_PUBLISHED" || json?.code === "TLS_RPT_ENABLED")) {
        const forced = await confirmDestructive({
          title: t("domains.forceRemove"),
          message: `${json.error ?? ""}\n\nForce remove ${domain.hostname} now? Cached MTA-STS policies may still affect delivery. DNS cleanup may need manual follow-up. Type the hostname to confirm.`,
          requireText: domain.hostname,
          confirmLabel: t("domains.forceRemove"),
        });
        if (!forced) return null;
        res = await send(true);
        json = (await res.json().catch(() => null)) as typeof json;
      }
      if (!res.ok) throw new Error(json?.error ?? t("domains.removeFailed"));
      if (json?.deleted === true) return { status: "deleted" as const, id: domain.id };
      if (json?.cleanupPending === true) return { status: "pending" as const, id: domain.id };
      throw new Error("Unexpected removal response. Refresh Domains to check its status.");
    },
    onSuccess: (result) => {
      if (result === null) return;
      setRemoveTarget(null);
      if (result.status === "deleted") {
        setDnsViews(current => { const next = { ...current }; delete next[result.id]; return next; });
        if (expandedIdRef.current === result.id) { expandedIdRef.current = null; setExpandedDomainId(null); setDnsError(null); setSetupMessage(null); }
      }
      if (result.status === "pending") void alertDialog("Removal started immediately. Remaining mailbox cleanup will continue automatically; the domain is not yet fully deleted.");
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["domains"] }),
    onError: (error) => void alertDialog(error.message),
  });

  const keep = useMutation({
    mutationFn: (domain: Domain) => requestJson(`/api/domains/${domain.id}/deletion`, "DELETE"),
    onSettled: () => qc.invalidateQueries({ queryKey: ["domains"] }),
    onError: (error) => void alertDialog(error.message),
  });

  // Bumped after an explicit recheck so the open provider setup loads again.
  const [recheckVersions, setRecheckVersions] = useState<Record<string, number>>({});
  const loadDns = async (id: string, recheck = false, providers = false) => {
    const res = await authFetch(`/api/domains/${id}/dns${recheck ? "?recheck=true" : ""}${providers ? "&providers=recheck" : ""}`);
    const json = (await res.json()) as {
      domain?: Domain;
      dns?: DomainDnsView;
      error?: string;
    };
    if (!res.ok || !json.domain || !json.dns) {
      throw new Error(json.error ?? t("domains.dnsLoadFailed"));
    }
    const loadedView = { domain: json.domain, dns: json.dns };
    setDnsViews((current) => ({ ...current, [id]: loadedView }));
    if (expandedIdRef.current === id) setSetupMessage(null);
  };

  const toggleDns = async (id: string) => {
    if (expandedDomainId === id) {
      expandedIdRef.current = null;
      setExpandedDomainId(null);
      setSetupMessage(null);
      setDnsLoading(false);
      setDnsError(null);
      return;
    }
    // Expand immediately and show a skeleton while the audit is fetched, rather
    // than leaving the card unchanged until the request resolves.
    expandedIdRef.current = id;
    setExpandedDomainId(id);
    setSetupMessage(null);
    setDnsError(null);
    if (dnsViews[id]) {
      setDnsLoading(false);
      return;
    }
    setDnsLoading(true);
    try {
      await loadDns(id);
    } catch (error) {
      if (expandedIdRef.current === id) {
        setDnsError(error instanceof Error ? error.message : t("domains.dnsLoadFailed"));
      }
    } finally {
      if (expandedIdRef.current === id) setDnsLoading(false);
    }
  };

  const [sendingBusy, setSendingBusy] = useState(false);
  const [sendingMessage, setSendingMessage] = useState<string | null>(null);

  const changeSendingProvider = async (provider: SendingProvider) => {
    if (!expandedDomainId) return;
    const id = expandedDomainId;
    setSendingBusy(true);
    setSendingMessage(null);
    try {
      const put = async (replaceMx: boolean) => {
        const res = await authFetch(`/api/domains/${id}/sending`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ provider, replaceMx }),
        });
        return { res, json: (await res.json()) as { warning?: string; error?: string; code?: string; records?: { content: string; priority: number }[] } };
      };
      let { res, json } = await put(false);
      // Cloudflare sending refuses while another service's MX records exist.
      if (await confirmMxReplacement(res, json)) ({ res, json } = await put(true));
      if (!res.ok) throw new Error(json.error ?? t("domains.sendingChangeFailed"));
      if (json.warning) setSendingMessage(json.warning);
      await loadDns(id, true);
      qc.invalidateQueries({ queryKey: ["domains"] });
    } catch (error) {
      setSendingMessage(error instanceof Error ? error.message : t("domains.sendingChangeFailed"));
    } finally {
      setSendingBusy(false);
    }
  };

  const [receivingBusy, setReceivingBusy] = useState(false);
  const [receivingMessage, setReceivingMessage] = useState<string | null>(null);

  const changeReceivingProvider = async (provider: ReceivingProvider) => {
    if (!expandedDomainId) return;
    const id = expandedDomainId;
    setReceivingBusy(true);
    setReceivingMessage(null);
    try {
      const res = await authFetch(`/api/domains/${id}/receiving`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error ?? t("domains.receivingChangeFailed"));
      await loadDns(id, true);
      qc.invalidateQueries({ queryKey: ["domains"] });
    } catch (error) {
      setReceivingMessage(error instanceof Error ? error.message : t("domains.receivingChangeFailed"));
    } finally {
      setReceivingBusy(false);
    }
  };

  const refreshExpandedDns = async () => {
    if (!expandedDomainId) return;
    try {
      await loadDns(expandedDomainId, true);
    } catch (error) {
      setSetupMessage(error instanceof Error ? error.message : t("domains.dnsLoadFailed"));
    }
    qc.invalidateQueries({ queryKey: ["domains"] });
  };

  const recheck = useMutation({
    mutationFn: (id: string) => loadDns(id, true, true),
    onSuccess: (_, id) => {
      setRecheckVersions((current) => ({ ...current, [id]: (current[id] ?? 0) + 1 }));
      qc.invalidateQueries({ queryKey: ["domains"] });
      qc.invalidateQueries({ queryKey: ["receiving-status", id] });
      qc.invalidateQueries({ queryKey: ["sending-status", id] });
    },
    onError: (error) => void alertDialog(error.message),
  });

  const { status: securityStatus } = useSecurityStatus();
  // The login email offered after a primary domain change, waiting for the admin to prove it is them.
  const [loginChange, setLoginChange] = useState<LoginEmailOffer | null>(null);

  // Choosing a primary domain only opens the dialog; nothing changes until it is confirmed there.
  const [primaryOffer, setPrimaryOffer] = useState<SetPrimaryOffer | null>(null);
  const previewPrimary = useMutation({
    mutationFn: async (domain: Domain) => ({
      domain,
      ...(await requestJson<SetPrimaryPreview>(`/api/domains/${domain.id}/primary`, "GET")),
    }),
    onSuccess: setPrimaryOffer,
    onError: (error) => void alertDialog(error.message),
  });

  const makePrimary = useMutation({
    mutationFn: async ({ offer, changeEmail }: { offer: SetPrimaryOffer; changeEmail: boolean }) => {
      await requestJson(`/api/domains/${offer.domain.id}/primary`, "PUT");
      return changeEmail ? offer.loginEmail : null;
    },
    onSuccess: (emailChange) => {
      qc.invalidateQueries({ queryKey: ["domains"] });
      setPrimaryOffer(null);
      setLoginChange(emailChange);
    },
    onError: (error) => void alertDialog(error.message),
  });

  const changeLoginEmail = async (stepUpToken: string) => {
    if (!loginChange) return;
    // A 401 here means the proof was refused, not that the session ended.
    const res = await authFetch("/api/settings/login-email", {
      method: "PATCH",
      redirectOnUnauthorized: false,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: loginChange.next, stepUpToken }),
    }).catch(() => null);
    if (!res?.ok) {
      await alertDialog(t("domains.loginEmailFailed"));
      return;
    }
    // Reload so everything that shows the account's address picks up the new one.
    window.location.reload();
  };

  const setupDns = async (record: DnsAuthRecord) => {
    if (!expandedDomainId) return;
    const dnsView = dnsViews[expandedDomainId];
    if (!dnsView) return;
    setSetupRecord(record);
    setSetupMessage(null);
    try {
      const post = async (replaceMx: boolean) => {
        const res = await authFetch(`/api/domains/${dnsView.domain.id}/dns/setup`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ record, replaceMx }),
        });
        return {
          res,
          json: (await res.json()) as {
            domain?: Domain;
            dns?: DomainDnsView;
            error?: string;
            code?: string;
            records?: { content: string; priority: number }[];
          },
        };
      };
      let { res, json } = await post(false);
      if (await confirmMxReplacement(res, json)) ({ res, json } = await post(true));
      if (!res.ok) throw new Error(json.error ?? t("domains.dnsSetupFailed"));
      if (json.domain && json.dns) {
        const updatedView = { domain: json.domain, dns: json.dns };
        setDnsViews((current) => ({
          ...current,
          [dnsView.domain.id]: { ...updatedView, dns: { ...updatedView.dns, setup: current[dnsView.domain.id]?.dns.setup } },
        }));
      } else await loadDns(dnsView.domain.id, true);
      qc.invalidateQueries({ queryKey: ["domains"] });
    } catch (error) {
      setSetupMessage(error instanceof Error ? error.message : t("domains.dnsSetupFailed"));
    } finally {
      setSetupRecord(null);
    }
  };

  const inspectDomain = async () => {
    const normalized = hostname.toLowerCase().trim();
    if (!managesDns || skipDns || normalized.length < 3 || domainCheck?.hostname === normalized) return;

    setDomainChecking(true);
    setDomainCheckError(null);
    const result = await checkDomain(normalized);
    setDomainChecking(false);
    if (!result.ok || !result.domain) {
      setDomainCheck(null);
      setDomainCheckError(result.error ?? t("onboarding.domainCheckFailed"));
      return;
    }

    setDomainCheck(result.domain);
  };

  const items=data?.domains??[];
  const stats=domainOverview(items,data?.dns??{});
  const visible=filterDomains(items,data?.dns??{},search,filter,sort);
  return (
    <div data-admin-workspace="domains" className="min-w-0 space-y-6 pb-6">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-5"><div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-wider text-fg-muted">Transactional email</p><h2 className="mt-1 text-lg font-semibold text-fg">Zoho CPaaS (ZeptoMail)</h2><p className="mt-1 text-sm text-fg-muted">Select Zoho alongside Cloudflare, Resend and Amazon SES for outgoing transactional mail. Incoming mail routing stays unchanged.</p></div><span className="rounded-xl border border-line bg-surface-subtle px-4 py-2 text-sm font-semibold text-fg">Select Zoho in the domain Sending settings below</span></section>
      <div className="flex flex-wrap items-center justify-between gap-5 rounded-3xl border border-line bg-linear-to-br from-accent-tint via-surface to-surface px-5 py-6 sm:px-8 sm:py-8">
        <div className="min-w-0 flex-1">
          <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-accent-strong"><Globe2 className="h-4 w-4" aria-hidden="true" />Domain infrastructure</p>
          <h1 className="text-3xl font-semibold tracking-tight text-fg md:text-4xl">{t("domains.title")}</h1>
          <p className="mt-1 text-sm text-fg-muted">
            {platform.runtime === "vercel" && !managesDns
              ? t("domains.addDescriptionServer")
              : managesDns
                ? t("domains.descriptionManaged")
                : t("domains.descriptionManual")}
          </p>
        </div>
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button className={mobilePrimaryActionClass}>
              <Plus className="h-4 w-4" />
              {t("domains.new")}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
            <DialogHeader>
              <DialogTitle>{t("domains.addTitle")}</DialogTitle>
              <DialogDescription>
                {managesDns ? t("domains.addDescription") : t("domains.addDescriptionServer")}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="hostname">{t("domains.hostname")}</Label>
                <Input
                  id="hostname"
                  value={hostname}
                  onChange={(e) => {
                    setHostname(e.target.value);
                    if (domainCheck?.hostname !== e.target.value.toLowerCase().trim()) {
                      setDomainCheck(null);
                    }
                  }}
                  onBlur={() => void inspectDomain()}
                  placeholder="example.com"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-surface-subtle px-4 py-3">
                <div>
                  <Label htmlFor="skip-dns">{t("setup.skipDns")}</Label>
                  <p className="mt-1 text-xs leading-5 text-fg-muted">
                    {skipDns ? t("setup.skipDnsOn") : t("setup.skipDnsHint")}
                  </p>
                </div>
                <Switch
                  id="skip-dns"
                  checked={skipDns}
                  onCheckedChange={(checked) => {
                    setSkipDns(checked);
                    setDomainCheckError(null);
                  }}
                />
              </div>
              {!skipDns && (
                <>
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-surface-subtle px-4 py-3">
                <div>
                  <Label htmlFor="receiving-provider">{t("domains.receiveWith")}</Label>
                  <p className="mt-1 text-xs leading-5 text-fg-muted">
                    {receivingChoice === "cloudflare"
                      ? t(defaultReceivingHint(platform))
                      : receivingChoice === "none"
                        ? t("domains.receiveHintNone")
                        : t("domains.providerHintLater")}
                  </p>
                </div>
                <Select
                  id="receiving-provider"
                  value={receivingChoice}
                  onChange={(e) => setReceivingProvider(e.target.value as ReceivingProvider)}
                  containerClassName="h-9 shrink-0 rounded-md bg-surface px-0"
                  className="px-3 text-sm"
                >
                  {canReceiveByDefault(platform) && (
                    <option value="cloudflare">{platform.runtime === "cloudflare" ? t("domains.cloudflareRouting") : t(defaultReceivingCopy(platform).titleKey)}</option>
                  )}
                  <option value="resend">Resend</option>
                  <option value="ses">Amazon SES</option>
                  <option value="none">{t("domains.notSelected")}</option>
                </Select>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-surface-subtle px-4 py-3">
                <div>
                  <Label htmlFor="sending-provider">{t("domains.sendWith")}</Label>
                  <p className="mt-1 text-xs leading-5 text-fg-muted">
                    {domainChecking
                      ? t("setup.checkingCloudflare")
                      : sendingChoice === "cloudflare"
                        ? t(defaultSendingHint(platform))
                        : sendingChoice === "none"
                          ? t("domains.sendHintNone")
                          : t("domains.providerHintLater")}
                  </p>
                </div>
                {domainChecking && <LoaderCircle className="h-4 w-4 shrink-0 animate-spin text-fg-muted" />}
                <Select
                  id="sending-provider"
                  value={sendingChoice}
                  onChange={(e) => setSendingProvider(e.target.value as SendingProvider)}
                  containerClassName="h-9 shrink-0 rounded-md bg-surface px-0"
                  className="px-3 text-sm"
                >
                  {canSendByDefault(platform) && (
                    <option value="cloudflare">{sendsThroughCloudflare(platform) ? t("domains.cloudflareSending") : t(defaultSendingCopy(platform).titleKey)}</option>
                  )}
                  <option value="resend">Resend</option>
                  <option value="ses">Amazon SES</option>
                  <option value="zoho">Zoho CPaaS (ZeptoMail)</option>
                  <option value="none">{t("domains.notSelected")}</option>
                </Select>
              </div>
                </>
              )}
              {managesDns && domainCheck && !skipDns && (
                <div className="flex items-center gap-3 rounded-xl bg-success-tint px-4 py-3 text-sm text-success">
                  <CheckCircle2 className="h-4 w-4" />
                  {t("setup.domainFound", { zone: domainCheck.zone.name })}
                </div>
              )}
              {domainCheckError && (
                <p className="rounded-xl bg-danger-tint px-4 py-3 text-sm text-danger-strong">
                  {domainCheckError}
                </p>
              )}
              {create.isError && (
                <div className="space-y-3 rounded-xl bg-danger-tint px-4 py-3 text-sm text-danger-strong">
                  <p>{(create.error as Error).message}</p>
                  {managesDns && !isMxConflictError(create.error) && (
                    <div className="space-y-2">
                      <p className="font-medium">
                        {t("domains.tokenPermissions")}
                      </p>
                      <ul className="list-disc space-y-1 pl-5">
                        <li>
                          {t("domains.tokenAccounts")}
                        </li>
                        <li>
                          {t("domains.tokenZones")}
                        </li>
                      </ul>
                    </div>
                  )}
                </div>
              )}
              <Button
                onClick={() => create.mutate()}
                disabled={!hostname || domainChecking || create.isPending}
              >
                {create.isPending ? t("onboarding.adding") : t("domains.addTitle")}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      <AdminWorkspaceOverview loading={isLoading} unavailable={isError} metrics={[
        {label:"Domains",value:stats.total,detail:"Connected identities",icon:Globe2},
        {label:"Active",value:stats.active,detail:"Registered as active",icon:ShieldCheck},
        {label:"Sending",value:stats.sending,detail:"Provider selected",icon:Mail},
        {label:"Needs attention",value:stats.attention,detail:"Known setup issues",icon:AlertTriangle}
      ]}/>
      <section className="space-y-4">
        <div className="rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-lg font-semibold tracking-tight text-fg">Domain directory</h2><p className="text-xs text-fg-muted">{isLoading||isError?"Domain records":visible.length+" of "+stats.total+" domains · "+stats.receiving+" receiving providers selected"}</p></div><Button type="button" size="sm" variant="outline" disabled={isFetching} onClick={()=>void refetch()}><RefreshCw className={`h-4 w-4 ${isFetching?"animate-spin":""}`}/>Refresh</Button></div>
          <div className="flex flex-wrap items-center gap-2"><div className="relative min-w-[12rem] flex-1"><Search className="pointer-events-none absolute start-3 top-3 h-4 w-4 text-fg-muted"/><Input aria-label="Search domains" placeholder="Search domain name" className="ps-9" value={search} onChange={e=>setSearch(e.target.value)}/></div>
          <Select aria-label="Filter domains" value={filter} onChange={e=>setFilter(e.target.value as DomainFilter)}><option value="all">All domains</option><option value="active">Active</option><option value="attention">Needs attention</option><option value="sending">Sending provider selected</option><option value="receiving">Receiving provider selected</option></Select>
          <Select aria-label="Sort domains" value={sort} onChange={e=>setSort(e.target.value as DomainSort)}><option value="primary">Primary first</option><option value="name">Name A–Z</option><option value="attention">Needs attention first</option></Select></div>
        </div>
        {isLoading?<SectionRowSkeleton/>:isError?<div role="alert" className="rounded-xl border border-danger-line bg-danger-tint p-4 text-sm text-danger-strong">Unable to load domains. <Button type="button" variant="outline" size="sm" onClick={()=>void refetch()}>Retry</Button></div>:visible.length===0?<div className="rounded-2xl border border-dashed border-line bg-surface p-8 text-center"><Globe2 className="mx-auto mb-3 h-8 w-8 text-fg-muted"/><p className="font-medium text-fg">{stats.total===0?t("domains.none"):"No matching domains"}</p><p className="mt-1 text-sm text-fg-muted">{stats.total===0?"Connect a domain to configure mail delivery.":"Try a different search or reset your filters."}</p><Button type="button" variant="outline" className="mt-4" onClick={()=>{if(stats.total===0)setCreateOpen(true);else{setSearch("");setFilter("all");setSort("primary");}}}>{stats.total===0?t("domains.new"):"Reset filters"}</Button></div>:null}
        {!isLoading&&!isError&&visible.length>0&&<List className="gap-4">
          {visible.map((d) => {
            const dns = data?.dns?.[d.id];
            return (
              <DomainItemCard
                key={d.id}
                platform={platform}
                dns={dns}
                dnsDetails={dnsViews[d.id]?.dns}
                onSendingProviderChange={changeSendingProvider}
                sendingProviderBusy={sendingBusy}
                sendingProviderMessage={expandedDomainId === d.id ? sendingMessage : null}
                onReceivingProviderChange={changeReceivingProvider}
                receivingProviderBusy={receivingBusy}
                receivingProviderMessage={expandedDomainId === d.id ? receivingMessage : null}
                onDnsChanged={refreshExpandedDns}
                dnsLoading={expandedDomainId === d.id && dnsLoading}
                dnsError={expandedDomainId === d.id ? dnsError : null}
                expanded={expandedDomainId === d.id}
                onToggleDns={toggleDns}
                onRecheckDns={recheck.mutate}
                onRecheckAll={(id) => recheck.mutateAsync(id)}
                recheckVersion={recheckVersions[d.id] ?? 0}
                rechecking={recheck.isPending && recheck.variables === d.id}
                canSetPrimary={data?.canSetPrimary}
                onSetPrimary={previewPrimary.mutate}
                settingPrimary={previewPrimary.isPending || makePrimary.isPending}
                onSetup={setupDns}
                setupRecord={setupRecord}
                setupMessage={setupMessage}
                item={d}
                removing={remove.isPending || keep.isPending}
                onRemove={setRemoveTarget}
                onKeep={keep.mutate}
              />
            );
          })}
        </List>}
      </section>
      {removeTarget && (
        <RemoveDomainDialog
          key={removeTarget.id}
          domain={removeTarget}
          busy={remove.isPending}
          onClose={() => { if (!remove.isPending) setRemoveTarget(null); }}
          onConfirm={(mailboxes, confirm) => remove.mutate({ domain: removeTarget, mailboxes, confirm })}
        />
      )}
      <SetPrimaryDialog
        offer={primaryOffer}
        busy={makePrimary.isPending}
        onClose={() => setPrimaryOffer(null)}
        onConfirm={(changeEmail) => {
          if (primaryOffer) makePrimary.mutate({ offer: primaryOffer, changeEmail });
        }}
      />
      <StepUpDialog
        open={!!loginChange}
        hasPassword={securityStatus?.passwordSet ?? true}
        hasPasskey={(securityStatus?.passkeys.length ?? 0) > 0}
        requireSecondFactor={securityStatus?.requireSecondFactor ?? false}
        totpEnabled={securityStatus?.totpEnabled ?? false}
        action="account.login_email"
        onOpenChange={(open) => { if (!open) setLoginChange(null); }}
        onAuthorized={changeLoginEmail}
      />
      <Toaster position="bottom-left" containerClassName="text-sm" />
    </div>
  );
}
