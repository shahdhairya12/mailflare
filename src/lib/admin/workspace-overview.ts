import type { Mailbox } from "@/app/(admin)/mailboxes/types";
import type { Domain, DnsStatusSummary } from "@/app/(admin)/domains/types";

export type MailboxFilter = "all" | "active" | "disabled" | "pendingDeletion" | "shared" | "personal";
export type MailboxSort = "name" | "email" | "activity";
export type DomainFilter = "all" | "active" | "attention" | "sending" | "receiving";
export type DomainSort = "primary" | "name" | "attention";
const normalized = (value: string) => value.trim().toLowerCase();
const mailboxStatus = (item: Mailbox) => item.status ?? "active";
const mailboxType = (item: Mailbox) => item.type ?? "personal";

export function mailboxOverview(items: Mailbox[]) {
 return { total: items.length, active: items.filter(i => mailboxStatus(i) === "active").length, disabled: items.filter(i => mailboxStatus(i) === "disabled").length, shared: items.filter(i => mailboxType(i) === "shared").length, pending: items.filter(i => mailboxStatus(i) === "pendingDeletion").length };
}

export function filterMailboxes(items: Mailbox[], query: string, filter: MailboxFilter, domainId: string, sort: MailboxSort) {
 const q = normalized(query);
 const address = (i: Mailbox) => i.localPart + "@" + i.hostname;
 return items.filter(i => (!q || normalized([i.displayName ?? "", address(i)].join(" ")).includes(q)) &&
   (filter === "all" || filter === mailboxStatus(i) || filter === mailboxType(i)) && (!domainId || i.domainId === domainId))
 .sort((a,b) => sort === "activity" ? (Date.parse(b.lastSignInAt ?? "") || 0) - (Date.parse(a.lastSignInAt ?? "") || 0) || address(a).localeCompare(address(b)) : sort === "email" ? address(a).localeCompare(address(b)) : (a.displayName?.trim() || a.localPart).localeCompare(b.displayName?.trim() || b.localPart) || address(a).localeCompare(address(b)));
}

/** Only count observed failures as DNS issues; absent or unknown checks are not failures. */
export function domainNeedsAttention(item: Domain, dns?: DnsStatusSummary) {
 return item.status !== "active" || !!item.pendingDeletion || (item.receivingProvider === "cloudflare" && !item.routingEnabled) || (item.sendingProvider === "cloudflare" && !item.sendingEnabled) || Object.values(dns?.auth ?? {}).some(status => status === "missing");
}

export function domainOverview(items: Domain[], dns: Record<string,DnsStatusSummary> = {}) {
 return {total:items.length, active:items.filter(i=>i.status==="active").length, attention:items.filter(i=>domainNeedsAttention(i,dns[i.id])).length, sending:items.filter(i=>i.sendingProvider!=="none").length, receiving:items.filter(i=>i.receivingProvider!=="none").length};
}
export function filterDomains(items: Domain[], dns: Record<string,DnsStatusSummary>, query: string, filter: DomainFilter, sort: DomainSort) {
 const q=normalized(query);
 return items.filter(i=>(!q||normalized(i.hostname).includes(q))&&(filter==="all"||(filter==="active"&&i.status==="active")||(filter==="attention"&&domainNeedsAttention(i,dns[i.id]))||(filter==="sending"&&i.sendingProvider!=="none")||(filter==="receiving"&&i.receivingProvider!=="none")))
 .sort((a,b)=>(sort==="primary"?Number(!!b.isPrimary)-Number(!!a.isPrimary):sort==="attention"?Number(domainNeedsAttention(b,dns[b.id]))-Number(domainNeedsAttention(a,dns[a.id])):0)||a.hostname.localeCompare(b.hostname));
}
