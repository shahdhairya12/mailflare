"use client";

import { use, useEffect, useState } from "react";
import { ChevronRight, Download, Folder, File, LoaderCircle } from "@/components/icons";
import { Button, Input } from "@/design-system";
import { MailWordmark } from "@/components/mail-wordmark";
import { useLanguage } from "@/components/language-provider";
import { formatDriveSize } from "@/lib/drive/utils";
import { DrivePreviewBody } from "@/app/(drive)/drive-preview";
import { driveIconFor, publicContentUrl, sortDriveItems } from "@/app/(drive)/drive-utils";
import type { PublicDriveItem, PublicDriveListing } from "./types";

type LoadState = { key: string; listing?: PublicDriveListing; error?: "missing" | "unavailable" };

export default function PublicDrivePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const { t } = useLanguage();
  const [itemId, setItemId] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<LoadState | null>(null);
  const [query, setQuery] = useState("");
  const [editBusy, setEditBusy] = useState(false);
  const [editError, setEditError] = useState("");
  const [editName, setEditName] = useState("");
  const key = JSON.stringify([token, itemId, attempt]);
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const search = itemId ? `?item=${encodeURIComponent(itemId)}` : "";
    void fetch(`/api/drive/public/${encodeURIComponent(token)}${search}`, { signal: controller.signal, cache: "no-store", credentials: "omit", redirect: "error", referrerPolicy: "no-referrer" })
      .then(async response => {
        if (response.status === 404 || response.status === 410) { if (active) setState({ key, error: "missing" }); return; }
        if (!response.ok) throw new Error("Unable to load share");
        const listing = await response.json() as PublicDriveListing;
        if (!listing.item || !Array.isArray(listing.items) || !Array.isArray(listing.path)) throw new Error("Invalid share response");
        if (active) setState({ key, listing });
      }).catch(() => { if (active) setState({ key, error: "unavailable" }); });
    return () => { active = false; controller.abort(); };
  }, [token, itemId, attempt, key]);

  const current = state?.key === key ? state : null;
  const listing = current?.listing;
  const navigate = (id: string | null) => { setQuery(""); setEditName(""); setEditError(""); setItemId(id); };
  async function mutate(method: "PATCH" | "POST" | "PUT", file?: globalThis.File) {
    if (!listing || listing.role !== "edit" || editBusy) return;
    if (method !== "PUT" && !editName.trim()) return;
    if (method === "PUT" && (!file || file.size > 10 * 1024 * 1024)) { setEditError("Choose a file up to 10 MB."); return; }
    setEditBusy(true); setEditError("");
    try {
      const params = new URLSearchParams({ item: listing.item.id });
      if (file) { params.set("name", file.name); params.set("size", String(file.size)); }
      const response = await fetch("/api/drive/public/" + encodeURIComponent(token) + "?" + params, { method, credentials: "omit", referrerPolicy: "no-referrer", headers: { "Content-Type": file?.type || (file ? "application/octet-stream" : "application/json") }, body: file ?? JSON.stringify({ name: editName }) });
      if (!response.ok) { const data = await response.json().catch(() => ({})) as { error?: unknown }; throw new Error(typeof data.error === "string" ? data.error : "Update failed"); }
      setEditName(""); setAttempt(n => n + 1);
    } catch (error) { setEditError(error instanceof Error ? error.message : "Update failed"); }
    finally { setEditBusy(false); }
  }
  const filtered = listing ? sortDriveItems(listing.items.filter(entry => entry.name.toLowerCase().includes(query.trim().toLowerCase())), "name", true) : [];
  return (
    <main className="safe-area min-h-dvh bg-canvas text-fg">
      <header className="border-b border-line bg-surface"><div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-8"><MailWordmark /><span className="rounded-full border border-line bg-accent-tint px-3 py-1.5 text-xs font-medium text-accent-strong">Shared via Mail Drive</span></div></header>
      <div className="mx-auto max-w-6xl space-y-5 px-4 py-8 sm:px-8">
        {!current && <div role="status" className="flex min-h-64 items-center justify-center gap-3 rounded-3xl border border-line bg-surface text-fg-secondary"><LoaderCircle className="h-5 w-5 animate-spin motion-reduce:animate-none" />Loading shared item…</div>}
        {current?.error && <section role="alert" className="rounded-3xl border border-line bg-surface p-8 text-center"><h1 className="text-xl font-semibold">{current.error === "missing" ? t("drive.publicNotFound") : "Unable to open this shared link"}</h1><p className="mx-auto mt-3 max-w-md text-sm leading-6 text-fg-secondary">{current.error === "missing" ? "The link may have been disabled, or the item is no longer available. Ask the sender for a current link." : "The service or connection may be temporarily unavailable. Retry before requesting a new link."}</p><div className="mt-5 flex flex-wrap justify-center gap-2"><Button onClick={() => setAttempt(n => n + 1)}>Try again</Button>{itemId && <Button variant="outline" onClick={() => navigate(null)}>Back to shared root</Button>}</div></section>}
        {listing && <><section className="rounded-3xl border border-line bg-surface p-5 sm:p-6">
          <nav aria-label="Shared folder path" className="mb-4 flex flex-wrap items-center gap-1 text-sm text-fg-muted">{listing.path.map((crumb, index) => <span key={crumb.id} className="flex min-w-0 items-center gap-1">{index > 0 && <ChevronRight className="h-4 w-4 shrink-0" />}{index === listing.path.length - 1 ? <span className="break-all" aria-current="page">{crumb.name}</span> : <button type="button" onClick={() => navigate(crumb.id)} className="rounded-lg px-2 py-1 hover:bg-surface-muted">{crumb.name}</button>}</span>)}</nav>
          <div className="flex flex-wrap items-center justify-between gap-4"><div className="flex min-w-0 items-center gap-4"><span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-accent-tint text-accent">{listing.item.kind === "folder" ? <Folder className="h-7 w-7" /> : <File className="h-7 w-7" />}</span><div className="min-w-0"><h1 className="break-all text-xl font-semibold sm:text-2xl">{listing.item.name}</h1><p className="mt-1 text-xs text-fg-muted">{listing.item.kind === "file" ? formatDriveSize(listing.item.size) + " · " + listing.item.contentType : listing.items.length + " items"} · Modified {new Date(listing.item.updatedAt).toLocaleDateString()}</p></div></div>{listing.item.kind === "file" && <Button asChild><a href={publicContentUrl(token, listing.item.id, true)}><Download className="h-4 w-4" />{t("drive.download")}</a></Button>}</div>
        </section>
        {listing.role === "edit" && <section className="space-y-3 rounded-2xl border border-line bg-surface p-4"><h2 className="font-medium">Editor access</h2><p className="text-sm text-fg-muted">Rename this item, create folders or upload files inside shared folders. Keep your invitation link private.</p><div className="flex flex-wrap gap-2"><Input value={editName} onChange={event => setEditName(event.target.value)} placeholder="Enter a name" aria-label="Name for rename or new folder" /><Button disabled={editBusy || !editName.trim()} onClick={() => void mutate("PATCH")}>Rename</Button>{listing.item.kind === "folder" && <Button variant="outline" disabled={editBusy || !editName.trim()} onClick={() => void mutate("POST")}>Create folder</Button>}</div>{listing.item.kind === "folder" && <label className="block text-sm">Upload file (max 10 MB)<input type="file" disabled={editBusy} className="block mt-2" onChange={event => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ""; if (file) void mutate("PUT", file); }} /></label>}{editError && <p role="alert" className="text-sm text-red-600">{editError}</p>}</section>}
        {listing.item.kind === "file" ? <div className="flex h-[min(72vh,800px)] min-h-64 flex-col overflow-hidden rounded-2xl bg-[#202124] p-3"><DrivePreviewBody key={listing.item.id} src={publicContentUrl(token, listing.item.id)} downloadHref={publicContentUrl(token, listing.item.id, true)} contentType={listing.item.contentType} name={listing.item.name} /></div> :
          <section className="rounded-2xl border border-line bg-surface p-3"><Input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search this shared folder" aria-label="Search shared folder" className="mb-3" /><div className="divide-y divide-line">{filtered.length === 0 ? <p className="p-10 text-center text-sm text-fg-muted">{query ? "No matching files" : t("drive.empty")}</p> : filtered.map(entry => <PublicRow key={entry.id} entry={entry} token={token} onOpen={navigate} />)}</div></section>}</>}
      </div>
    </main>
  );
}

function PublicRow({ entry, token, onOpen }: { entry: PublicDriveItem; token: string; onOpen: (id: string) => void }) {
  const { Icon, className } = driveIconFor(entry);
  return <div className="flex items-center gap-3 px-2 text-sm hover:bg-surface-muted"><button type="button" onClick={() => onOpen(entry.id)} className="flex min-w-0 flex-1 items-center gap-3 py-4 text-start"><Icon size={20} className={className} /><span className="truncate">{entry.name}</span></button>{entry.kind === "file" && <><span className="hidden text-xs text-fg-muted sm:block">{formatDriveSize(entry.size)}</span><Button variant="ghost" size="icon" asChild><a href={publicContentUrl(token, entry.id, true)} aria-label={"Download " + entry.name}><Download size={16} /></a></Button></>}</div>;
}
