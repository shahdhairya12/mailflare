import type { ContactListItem } from "./contacts-page-types";

export type ContactSort = "name" | "recent";
export function sortContacts(items: ContactListItem[], sort: ContactSort): ContactListItem[] {
  return [...items].sort((a, b) => (sort === "recent" ? (b.lastSeenAt ?? "").localeCompare(a.lastSeenAt ?? "") : 0) || (a.displayName || a.email).localeCompare(b.displayName || b.email, undefined, { sensitivity: "base" }));
}
const escapeVCard = (value: string) => value.replace(/\\/g, "\\\\").replace(/\r\n|\n|\r/g, "\\n").replace(/;/g, "\\;").replace(/,/g, "\\,");
export function exportVisibleContacts(items: ContactListItem[]): string {
  return items.map(item => ["BEGIN:VCARD", "VERSION:3.0", "FN:" + escapeVCard(item.displayName || item.email), "N:" + escapeVCard(item.displayName || item.email) + ";;;;", "EMAIL;TYPE=INTERNET:" + escapeVCard(item.email), "END:VCARD"].join("\r\n")).join("\r\n") + "\r\n";
}

/** Counts describe only the current fetched result set (which may be filtered or capped). */
export function summarizeContactResults(items: readonly Pick<ContactListItem,"blocked"|"lastSeenAt">[]) {
 return items.reduce((summary,item)=>({total:summary.total+1,blocked:summary.blocked+Number(item.blocked),seen:summary.seen+Number(!!item.lastSeenAt)}),{total:0,blocked:0,seen:0});
}
