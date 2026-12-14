"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { confirmDestructive } from "@/components/ui/confirm-dialog";
import type { DragEvent, MouseEvent } from "react";
import { createPortal } from "react-dom";
import { HeaderSearch } from "@/components/header-search";
import { useRouter, useSearchParams } from "next/navigation";
import toast, { Toaster } from "react-hot-toast";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import clsx from "clsx";
import { ArrowDown, ArrowUp, ChevronRight, Download, ExternalLink, Mail, MoreVertical, Pencil, Plus, RotateCcw, HardDrive, Folder, File, UsersRound, Refresh01, ListFilter, Share2, Trash2, UploadCloud, X } from "@/components/icons";
import { useLanguage } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { authFetch } from "@/lib/auth/client";
import { canEditDrive, DRIVE_MAX_FILE_BYTES, formatDriveSize } from "@/lib/drive/utils";
import type { DriveItemDto } from "@/lib/drive/types";
import { DRIVE_FOLDERS_EVENT, DRIVE_NEW_FOLDER_EVENT, DRIVE_REFRESH_EVENT, DRIVE_STORAGE_EVENT, DRIVE_UPLOAD_EVENT } from "../drive-events";
import { DrivePreviewBody } from "../drive-preview";
import { DriveShareDialog } from "../drive-share-dialog";
import { driveFileUrl, driveIconFor, emailUrl, sortDriveItems } from "../drive-utils";
import type { DriveSortKey } from "../drive-utils";
import { DriveBulkActions } from "../drive-bulk-actions";
import { Checkbox } from "@/components/ui/checkbox";
import { DriveOwnerAvatar } from "../drive-owner-avatar";
import { ColumnResizeHandle, useDriveColumns } from "../drive-columns";
import { DriveTypeFilter } from "../drive-type-filter";
import { recentDriveFiles, summarizeDriveView } from "../drive-workspace-utils";
import { isDriveCategory } from "@/lib/drive/category-names";
import type { DriveCategory } from "@/lib/drive/category-names";
import { uploadDriveFile } from "../drive-upload";
import type { DriveUploadEntry } from "../drive-upload-types";
import { DriveUploadPanel } from "../drive-upload-panel";
import { DrivePendingUploads } from "../drive-pending-uploads";
import { clearDriveListings, readDriveListing, saveDriveListing } from "../drive-cache";
import type { DriveListing } from "../drive-cache";
import { Skeleton } from "@/components/ui/skeleton";
import { canDropDrive, driveDropHandlers, endDriveDrag, isDriveDraggable, startDriveDrag } from "../drive-drag";

const menuItemClass = "flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm text-fg-body outline-none data-[highlighted]:bg-surface-muted";
const dateFormat = new Intl.DateTimeFormat(undefined, { year: "numeric", month: "short", day: "numeric" });
// The header slot is a node in the layout; it never changes once mounted, so there is nothing to subscribe to.
const subscribeToHeaderSlot = () => () => {};
const getHeaderSlot = () => document.getElementById("drive-header-slot");
const getServerHeaderSlot = () => null;

export default function DrivePage() {
	const { t, locale } = useLanguage();
	const words = locale === "gu" ? {files:"ફાઇલો",recent:"તાજેતરમાં બદલાયેલ",view:"આ દૃશ્યમાં",list:"યાદી",grid:"ગ્રીડ",sort:"ક્રમ",size:"ફાઇલનું કુલ કદ",layout:"ફાઇલ લેઆઉટ"} : locale === "hi" ? {files:"फ़ाइलें",recent:"हाल में संशोधित",view:"इस दृश्य में",list:"सूची",grid:"ग्रिड",sort:"क्रम",size:"कुल फ़ाइल आकार",layout:"फ़ाइल लेआउट"} : {files:"Files",recent:"Recently modified",view:"In this view",list:"List",grid:"Grid",sort:"Sort",size:"Total file size",layout:"File layout"};
	const router = useRouter();
	const params = useSearchParams();
	const view = params.get("view") ?? "my";
	const folder = params.get("folder");
	const query = params.get("q") ?? "";
	const typesParam = params.get("types") ?? "";
	const types = useMemo(() => typesParam.split(",").filter((entry): entry is DriveCategory => isDriveCategory(entry)), [typesParam]);
	const [listing, setListing] = useState<{ key: string; data: DriveListing } | null>(null);
	const [failedKey, setFailedKey] = useState<string | null>(null);
	const [uploads, setUploads] = useState<DriveUploadEntry[]>([]);
	const uploadSeq = useRef(0);
	const [sortKey, setSortKey] = useState<DriveSortKey>("name");
	const columns = useDriveColumns();
	const [ascending, setAscending] = useState(true);
	const [displayMode, setDisplayMode] = useState<"list" | "grid">("list");
	const [dragging, setDragging] = useState(false);
	const [search, setSearch] = useState(query);
	const headerTarget = useSyncExternalStore(subscribeToHeaderSlot, getHeaderSlot, getServerHeaderSlot);
	const [preview, setPreview] = useState<DriveItemDto | null>(null);
	const [sharing, setSharing] = useState<DriveItemDto | null>(null);
	const [naming, setNaming] = useState<{ mode: "create" | "rename"; item?: DriveItemDto; value: string } | null>(null);
	const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
	const selectAllRef = useRef<HTMLInputElement | null>(null);
	const fileInput = useRef<HTMLInputElement | null>(null);
	const dragDepth = useRef(0);
	// Rows being dragged to another folder or the trash, and the folder row under the pointer.
	const [movingIds, setMovingIds] = useState<Set<string>>(new Set());
	const [dropFolder, setDropFolder] = useState<string | null>(null);

	const requestKey = `${view}|${folder ?? ""}|${query}|${typesParam}`;
	// A listing seen before renders straight from memory while it is refetched; only a new one shows the skeleton.
	const current = listing?.key === requestKey ? listing.data : readDriveListing(requestKey);
	const items = useMemo(() => current?.items ?? [], [current]);
	const path = current?.path ?? [];
	const role = current?.role ?? "owner";
	const loading = !current;
	const failed = failedKey === requestKey && !current;
	const canWrite = Boolean(current) && !failed && view !== "trash" && (folder ? canEditDrive(role) : view === "my");
	// The key of the listing the page currently wants, so a slow response for a folder we already left is dropped.
	const requestRef = useRef(requestKey);
	useEffect(() => { requestRef.current = requestKey; }, [requestKey]);

	const load = useCallback(() => {
		const key = requestKey;
		const search = new URLSearchParams({ view });
		if (folder) search.set("parent", folder);
		if (query) search.set("q", query);
		if (typesParam) search.set("types", typesParam);
		return authFetch(`/api/drive/items?${search}`).then(async (response) => {
			if (!response.ok) throw new Error();
			const data = await response.json() as DriveListing;
			saveDriveListing(key, data);
			if (key !== requestRef.current) return;
			setListing({ key, data }); setFailedKey(null);
			window.dispatchEvent(new CustomEvent(DRIVE_STORAGE_EVENT, { detail: { used: data.storageUsed, limit: data.storageLimit } }));
			window.dispatchEvent(new Event(DRIVE_FOLDERS_EVENT));
		}).catch(() => {
			if (key === requestRef.current) setFailedKey(key);
		});
	}, [view, folder, query, typesParam, requestKey]);
	// Reload after a change; other cached listings may be stale now, so they are dropped.
	const refresh = useCallback(() => { clearDriveListings(); return load(); }, [load]);

	useEffect(() => { void load(); }, [load]);
	// The search box follows the URL whenever the query in it changes.
	const [syncedQuery, setSyncedQuery] = useState(query);
	if (syncedQuery !== query) { setSyncedQuery(query); setSearch(query); }
	useEffect(() => {
		const onRefresh = () => void refresh();
		window.addEventListener(DRIVE_REFRESH_EVENT, onRefresh);
		return () => window.removeEventListener(DRIVE_REFRESH_EVENT, onRefresh);
	}, [refresh]);
	// A new listing starts with nothing selected; otherwise keep only selected items that are still listed (after a move, trash, upload or reload).
	const [selectionFor, setSelectionFor] = useState({ requestKey, items });
	if (selectionFor.requestKey !== requestKey) {
		setSelectionFor({ requestKey, items });
		setSelectedIds(new Set());
	} else if (selectionFor.items !== items) {
		setSelectionFor({ requestKey, items });
		setSelectedIds((current) => { const present = new Set(items.map((item) => item.id)); const next = new Set([...current].filter((id) => present.has(id))); return next.size === current.size ? current : next; });
	}

	const patchUpload = useCallback((id: string, patch: Partial<DriveUploadEntry>) => setUploads((list) => list.map((entry) => (entry.id === id ? { ...entry, ...patch } : entry))), []);

	const upload = useCallback(async (files: File[]) => {
		if (!canWrite || !files.length) return;
		const accepted: { id: string; file: File }[] = [];
		for (const file of files) {
			if (file.size > DRIVE_MAX_FILE_BYTES) toast.error(t("drive.tooLarge", { name: file.name, size: formatDriveSize(DRIVE_MAX_FILE_BYTES) }));
			else accepted.push({ id: `upload-${(uploadSeq.current += 1)}`, file });
		}
		if (!accepted.length) return;
		setUploads((list) => [...list, ...accepted.map(({ id, file }) => ({ id, name: file.name, percent: 0, resumed: false, status: "queued" as const }))]);
		let done = 0;
		for (const { id, file } of accepted) {
			patchUpload(id, { status: "uploading" });
			try {
				await uploadDriveFile(file, folder, (percent, resumed) => patchUpload(id, { percent, resumed }));
				done += 1;
				patchUpload(id, { status: "done", percent: 100 });
			} catch (error) {
				patchUpload(id, { status: "failed", error: error instanceof Error && error.message ? error.message : t("drive.uploadFailed", { name: file.name }) });
			}
		}
		if (done) await refresh();
	}, [canWrite, folder, refresh, patchUpload, t]);

	const canWriteRef = useRef(canWrite);
	useEffect(() => { canWriteRef.current = canWrite; }, [canWrite]);
	useEffect(() => {
		const onUpload = () => { if (canWriteRef.current) fileInput.current?.click(); };
		const onFolder = () => { if (canWriteRef.current) setNaming({ mode: "create", value: t("drive.untitledFolder") }); };
		window.addEventListener(DRIVE_UPLOAD_EVENT, onUpload);
		window.addEventListener(DRIVE_NEW_FOLDER_EVENT, onFolder);
		return () => { window.removeEventListener(DRIVE_UPLOAD_EVENT, onUpload); window.removeEventListener(DRIVE_NEW_FOLDER_EVENT, onFolder); };
	}, [t]);

	async function mutate(url: string, init: RequestInit, successMessage?: string) {
		try {
			const response = await authFetch(url, init);
			if (!response.ok) {
				const data = await response.json().catch(() => ({})) as { error?: string };
				throw new Error(data.error);
			}
			if (successMessage) toast.success(successMessage);
			await refresh();
			return true;
		} catch (error) {
			toast.error(error instanceof Error && error.message ? error.message : t("drive.actionFailed"));
			return false;
		}
	}

	const json = (method: string, body: unknown): RequestInit => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

	async function submitName(event: React.FormEvent) {
		event.preventDefault();
		if (!naming || !naming.value.trim() || (naming.mode === "create" && !canWrite)) return;
		const ok = naming.mode === "create"
			? await mutate("/api/drive/items", json("POST", { name: naming.value, parentId: folder }))
			: await mutate(`/api/drive/items/${naming.item!.id}`, json("PATCH", { name: naming.value }));
		if (ok) setNaming(null);
	}

	function open(item: DriveItemDto) {
		if (item.trashedAt) return;
		if (item.kind === "folder") router.push(`/drive?folder=${encodeURIComponent(item.id)}${view === "shared" ? "&view=shared" : ""}`);
		else setPreview(item);
	}

	/** An email attachment that is flagged downloads only after a confirmation. */
	async function downloadAttachment(event: MouseEvent, item: DriveItemDto) {
		if (!item.source) return;
		event.preventDefault();
		const url = driveFileUrl(item, true);
		try {
			const response = await authFetch(url, { method: "HEAD" });
			if (response.status === 409 && !await confirmDestructive(t("attachment.risk.blocked"))) return;
			window.location.assign(response.status === 409 ? `${url}&acknowledge=1` : url);
		} catch {
			window.location.assign(url);
		}
	}

	function onDragEnter(event: DragEvent) {
		if (!canWrite || !event.dataTransfer.types.includes("Files")) return;
		event.preventDefault();
		dragDepth.current += 1;
		setDragging(true);
	}
	function onDragLeave() {
		dragDepth.current = Math.max(0, dragDepth.current - 1);
		if (dragDepth.current === 0) setDragging(false);
	}
	function onDrop(event: DragEvent) {
		if (!canWrite || !event.dataTransfer.types.includes("Files")) return;
		event.preventDefault();
		dragDepth.current = 0;
		setDragging(false);
		void upload([...event.dataTransfer.files]);
	}

	// Dragging a selected row carries the whole selection; any other row goes alone.
	function onItemDragStart(event: DragEvent, item: DriveItemDto) {
		const group = selectedIds.has(item.id) ? selectedItems.filter(isDriveDraggable) : [item];
		startDriveDrag(event, group, t("drive.selected", { count: group.length }));
		setMovingIds(new Set(group.map((entry) => entry.id)));
	}
	function onItemDragEnd() {
		endDriveDrag();
		setMovingIds(new Set());
		setDropFolder(null);
	}

	function setTypes(next: DriveCategory[]) {
		const search = new URLSearchParams(params.toString());
		if (next.length) search.set("types", next.join(",")); else search.delete("types");
		router.push(`/drive${search.size ? `?${search}` : ""}`);
	}

	const sorted = useMemo(() => sortDriveItems(items, sortKey, ascending), [items, sortKey, ascending]);
	const summary = useMemo(() => summarizeDriveView(items), [items]);
	const recent = useMemo(() => recentDriveFiles(items), [items]);
	const showRecent = view === "my" && !folder && !query && types.length === 0 && !loading && !failed && recent.length > 0;
	// Attachments can only be selected when the user may delete them.
	const selectable = useMemo(() => sorted.filter((item) => (item.source ? item.source.canDelete : canEditDrive(item.role))), [sorted]);
	const selectableIds = useMemo(() => new Set(selectable.map((item) => item.id)), [selectable]);
	const selectedItems = selectable.filter((item) => selectedIds.has(item.id));
	const allSelected = selectable.length > 0 && selectedItems.length === selectable.length;
	useEffect(() => { if (selectAllRef.current) selectAllRef.current.indeterminate = selectedItems.length > 0 && !allSelected; }, [selectedItems.length, allSelected]);
	const toggleItem = (id: string) => setSelectedIds((current) => { const next = new Set(current); if (!next.delete(id)) next.add(id); return next; });
	const attachmentsView = view === "attachments" && !folder;
	const title = view === "attachments" ? t("drive.attachments") : view === "trash" ? t("drive.trash") : view === "shared" ? t("drive.sharedWithMe") : query ? t("drive.search") : t("drive.myDrive");
	const rootHref = view === "shared" ? "/drive?view=shared" : "/drive";
	const emptyText = view === "attachments" ? t("drive.emptyAttachments") : view === "trash" ? t("drive.emptyTrash") : view === "shared" ? t("drive.emptyShared") : query ? t("drive.emptySearch") : t("drive.empty");

	function toggleSort(key: DriveSortKey) {
		if (key === sortKey) setAscending((value) => !value);
		else { setSortKey(key); setAscending(true); }
	}
	const SortIcon = ascending ? ArrowUp : ArrowDown;
	const headerButton = (key: DriveSortKey, label: string) => (
		<button type="button" onClick={() => toggleSort(key)} className="flex min-w-0 items-center gap-1 font-medium text-fg-secondary hover:text-fg"><span className="truncate">{label}</span>{sortKey === key && <SortIcon size={12} className="shrink-0" />}</button>
	);
	const gridStyle = { "--drive-columns": columns.template } as React.CSSProperties;

	return (
		<div className="relative flex h-full min-h-0 flex-col" onDragEnter={onDragEnter} onDragOver={(event) => { if (canWrite && event.dataTransfer.types.includes("Files")) event.preventDefault(); }} onDragLeave={onDragLeave} onDrop={onDrop}>
			<Toaster position="bottom-left" containerClassName="text-sm" />
			
			{headerTarget && createPortal(
				<HeaderSearch value={search} onChange={setSearch} label={t("drive.search")} onSubmit={() => router.push(search.trim() ? `/drive?q=${encodeURIComponent(search.trim())}` : "/drive")} />,
				headerTarget,
			)}
			<input ref={fileInput} type="file" multiple hidden onChange={(event) => { void upload([...(event.target.files ?? [])]); event.target.value = ""; }} />
			<div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
				<div className="flex min-h-[4.25rem] shrink-0 flex-wrap items-center justify-between gap-3 border-b border-line px-3 py-3 sm:px-5">
				<div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
					<span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent-tint text-accent-strong"><HardDrive size={23}/></span><nav aria-label={title} className="flex min-w-0 flex-wrap items-center gap-1 text-xl text-fg max-md:text-lg">
					{loading && folder ? <Skeleton className="h-7 w-48" /> : path.length === 0 ? <h1 className="font-semibold tracking-tight text-fg">{title}</h1> : (
						<>
							<button type="button" onClick={() => router.push(rootHref)} className="rounded-full px-2 py-1 hover:bg-surface-muted">{view === "shared" || role !== "owner" ? t("drive.sharedWithMe") : t("drive.myDrive")}</button>
							{path.map((crumb, index) => (
								<span key={crumb.id} className="flex items-center gap-1">
									<ChevronRight size={18} className="text-fg-muted" />
									{index === path.length - 1 ? <h1 className="px-2 py-1 font-semibold tracking-tight text-fg">{crumb.name}</h1> : <button type="button" onClick={() => router.push(`/drive?folder=${encodeURIComponent(crumb.id)}${view === "shared" ? "&view=shared" : ""}`)} className="rounded-full px-2 py-1 hover:bg-neutral-100">{crumb.name}</button>}
								</span>
							))}
						</>
					)}
				</nav>
					{selectedItems.length > 0 && (
						<span className="flex shrink-0 items-center gap-1 text-sm text-fg-secondary">
							<button type="button" onClick={() => setSelectedIds(new Set())} aria-label={t("navigation.close")} className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-neutral-100"><X size={16} /></button>
							{t("drive.selected", { count: selectedItems.length })}
						</span>
					)}
				</div>
					<div className="flex items-center gap-2">
						{selectedItems.length > 0 && <DriveBulkActions selected={selectedItems} trashView={view === "trash"} onDone={() => { setSelectedIds(new Set()); void refresh(); }} />}
						{canWrite && <><Button size="sm" variant="outline" disabled={loading || failed} onClick={() => setNaming({mode:"create",value:""})}><Plus size={16}/>{t("drive.newFolder")}</Button><Button size="sm" disabled={loading || failed} onClick={() => fileInput.current?.click()}><UploadCloud size={16}/>{t("drive.fileUpload")}</Button></>}<Button size="sm" variant="outline" aria-label={t("list.refresh")} onClick={() => void refresh()}><Refresh01 size={15}/><span className="hidden sm:inline">{t("list.refresh")}</span></Button>
					</div>
				</div>
				<div className="shrink-0 border-b border-line bg-surface px-3 py-3 sm:px-5">
					<p className="mb-2 text-xs font-medium text-fg-muted">{words.view}</p>
					<div className="grid grid-cols-2 gap-2 sm:grid-cols-4" aria-live="polite">
						{[{label:t("drive.folders"),value:summary.folders,Icon:Folder},{label:words.files,value:summary.files,Icon:File},{label:t("drive.share"),value:summary.shared,Icon:UsersRound},{label:words.size,value:formatDriveSize(summary.bytes),Icon:HardDrive}].map(({label,value,Icon})=><div key={label} className="flex min-w-0 items-center gap-2 rounded-xl border border-line bg-surface-subtle p-2 sm:p-3"><span className="hidden h-9 w-9 shrink-0 place-items-center rounded-lg bg-accent-tint text-accent-strong lg:grid"><Icon size={18}/></span><div className="min-w-0"><p className="truncate text-[11px] text-fg-muted" title={label}>{label}</p><p className="truncate text-lg font-semibold tracking-tight tabular-nums text-fg">{loading||failed?"—":value}</p></div></div>)}
					</div>
				</div>
				{showRecent && <section className="hidden shrink-0 border-b border-line bg-surface px-5 py-3 lg:block"><h2 className="mb-2 text-sm font-semibold text-fg">{words.recent}</h2><div className="grid grid-cols-2 gap-2 xl:grid-cols-4">{recent.map(item=>{const {Icon,className}=driveIconFor(item);return <button key={item.id} type="button" onClick={()=>open(item)} className="flex min-w-0 items-center gap-3 rounded-xl border border-line bg-surface-subtle p-2 text-start hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-focus"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-surface"><Icon size={23} className={className}/></span><span className="min-w-0"><span className="block truncate text-sm font-medium text-fg" title={item.name}>{item.name}</span><span className="block truncate text-xs text-fg-muted">{dateFormat.format(new Date(item.updatedAt))}</span></span></button>})}</div></section>}
				<div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line bg-surface-subtle px-3 py-2 sm:px-5">
					<div className="flex flex-wrap items-center gap-2"><DriveTypeFilter value={types} onChange={setTypes}/><DropdownMenu.Root><DropdownMenu.Trigger asChild><Button variant="outline" size="sm" aria-label={words.sort}><ListFilter size={15}/>{words.sort}: {sortKey==="name"?t("drive.name"):sortKey==="owner"?t("drive.owner"):sortKey==="size"?t("drive.fileSize"):t("drive.modified")}<SortIcon size={14}/></Button></DropdownMenu.Trigger><DropdownMenu.Portal><DropdownMenu.Content align="start" sideOffset={5} className="z-[200] min-w-48 rounded-xl border border-line bg-surface p-1.5 shadow-xl">{(["name","owner","updatedAt","size"] as const).map(key=><DropdownMenu.Item key={key} className={menuItemClass} onSelect={()=>toggleSort(key)}>{key==="name"?t("drive.name"):key==="owner"?t("drive.owner"):key==="size"?t("drive.fileSize"):t("drive.modified")}{sortKey===key&&<SortIcon size={14}/>}</DropdownMenu.Item>)}</DropdownMenu.Content></DropdownMenu.Portal></DropdownMenu.Root></div>
					<div className="flex gap-1 rounded-xl border border-line bg-surface p-1" aria-label={words.layout}><Button size="sm" variant={displayMode==="list"?"default":"ghost"} aria-pressed={displayMode==="list"} onClick={()=>setDisplayMode("list")}>{words.list}</Button><Button size="sm" variant={displayMode==="grid"?"default":"ghost"} aria-pressed={displayMode==="grid"} onClick={()=>setDisplayMode("grid")}>{words.grid}</Button></div>
				</div>
				{view === "my" && !folder && !query && <DrivePendingUploads onChanged={() => void refresh()} />}
				{view === "trash" && !folder && <p className="shrink-0 border-b border-neutral-200 bg-neutral-50 px-5 py-2 text-xs text-fg-secondary">{t("drive.trashNotice", { days: 30 })}</p>}
				<div style={displayMode === "grid" ? undefined : gridStyle} className={clsx("grid shrink-0 items-center gap-x-4 border-b border-line bg-surface-subtle px-5 py-2 text-sm", displayMode === "grid" ? "grid-cols-[2rem_minmax(0,1fr)]" : "grid-cols-[2rem_minmax(0,1fr)_2.5rem] md:grid-cols-[var(--drive-columns)]")}>
					<Checkbox ref={selectAllRef} checked={allSelected} onChange={() => setSelectedIds(allSelected ? new Set() : new Set(selectable.map((item) => item.id)))} disabled={selectable.length === 0} aria-label={t("drive.selectAll")} className="ml-1" />
					<span className="min-w-0 pl-7">{headerButton("name", t("drive.name"))}</span>
					<span className={displayMode === "grid" ? "hidden" : "relative hidden min-w-0 md:block"}>{headerButton("owner", attachmentsView ? t("drive.from") : t("drive.owner"))}<ColumnResizeHandle column="owner" width={columns.widths.owner} onResize={columns.resize} label={t("drive.owner")} /></span>
					<span className={displayMode === "grid" ? "hidden" : "relative hidden min-w-0 md:block"}>{headerButton("updatedAt", t("drive.modified"))}<ColumnResizeHandle column="updatedAt" width={columns.widths.updatedAt} onResize={columns.resize} label={t("drive.modified")} /></span>
					<span className={displayMode === "grid" ? "hidden" : "relative hidden min-w-0 md:block"}>{headerButton("size", t("drive.fileSize"))}<ColumnResizeHandle column="size" width={columns.widths.size} onResize={columns.resize} label={t("drive.fileSize")} /></span>
					{displayMode === "list" && <span />}
				</div>
				<div role={!failed && !loading && sorted.length > 0 ? "list" : undefined} aria-label={!failed && !loading && sorted.length > 0 ? t("drive.title") : undefined} className={clsx("min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pt-px", displayMode === "grid" && !loading && !failed && sorted.length > 0 ? "grid content-start grid-cols-1 gap-3 p-3 sm:grid-cols-2 xl:grid-cols-3" : "space-y-px")}>
					{failed ? <div className="space-y-3 p-8 text-center text-sm text-fg-muted"><p role="alert">{t("drive.loadFailed")}</p><Button variant="outline" onClick={() => void refresh()}>Try again</Button></div>
						: loading ? Array.from({ length: 8 }, (_, index) => (
							<div key={index} aria-hidden="true" style={gridStyle} className="grid grid-cols-[2rem_minmax(0,1fr)_2.5rem] items-center gap-x-4 px-3 py-3.5 md:grid-cols-[var(--drive-columns)]">
								<Skeleton className="ml-1 h-4 w-4" />
								<span className="flex items-center gap-3"><Skeleton className="h-4 w-4 shrink-0" /><Skeleton className="h-4" style={{ width: `${45 + ((index * 17) % 40)}%` }} /></span>
								<Skeleton className="hidden h-6 w-6 rounded-full md:block" />
								<Skeleton className="hidden h-4 w-24 md:block" />
								<Skeleton className="hidden h-4 w-14 md:block" />
								<span />
							</div>
						))
						: sorted.length === 0 ? <div className="mx-auto flex max-w-md flex-col items-center gap-3 p-10 text-center"><span className="grid h-16 w-16 place-items-center rounded-2xl bg-accent-tint text-accent-strong"><UploadCloud size={28}/></span><p className="text-sm font-medium text-fg-secondary">{emptyText}</p>{canWrite && !query && <Button variant="outline" onClick={() => fileInput.current?.click()}><UploadCloud size={16}/>{t("drive.fileUpload")}</Button>}</div>
						: sorted.map((item) => {
							const { Icon, className } = driveIconFor(item);
							// Only the owner's own folders take drops, matching what the move endpoint allows.
							const dropTarget = item.kind === "folder" && item.role === "owner" && !item.trashedAt && !item.source
								? driveDropHandlers({ kind: "folder", id: item.id }, () => canDropDrive({ kind: "folder", id: item.id }), t, (over) => setDropFolder((current) => (over ? item.id : current === item.id ? null : current)))
								: {};
							return (
								<div key={item.id} role="listitem" style={displayMode === "grid" ? undefined : gridStyle} draggable={isDriveDraggable(item)} onDragStart={(event) => onItemDragStart(event, item)} onDragEnd={onItemDragEnd} {...dropTarget} className={clsx("group grid items-center gap-x-3 rounded-xl px-3 text-sm", displayMode === "grid" ? "grid-cols-[2rem_minmax(0,1fr)_2.5rem] items-start rounded-2xl border border-line bg-surface-subtle p-3 min-h-36 transition-shadow hover:shadow-sm" : "grid-cols-[2rem_minmax(0,1fr)_2.5rem] md:grid-cols-[var(--drive-columns)] min-h-14 border-b border-line-subtle", dropFolder === item.id ? "bg-accent-selected ring-2 ring-inset ring-focus" : selectedIds.has(item.id) ? "bg-accent-tint ring-1 ring-accent" : "hover:bg-surface-muted", movingIds.has(item.id) && "opacity-50")}>
									<Checkbox checked={selectedIds.has(item.id)} onChange={() => toggleItem(item.id)} disabled={!selectableIds.has(item.id)} aria-label={t("drive.selectItem", { name: item.name })} className={clsx("ml-1", !selectableIds.has(item.id) && "invisible")} />
									<button type="button" onClick={() => open(item)} aria-disabled={item.trashedAt ? true : undefined} className={clsx("flex min-w-0 items-center gap-3 py-3 text-start aria-disabled:cursor-default focus-visible:outline-2 focus-visible:outline-focus",displayMode==="grid" && "flex-col items-start gap-2 py-1")}>
										<span className={clsx("shrink-0",displayMode==="grid" && "grid h-14 w-14 place-items-center rounded-xl border border-line bg-surface")}><Icon size={displayMode==="grid"?28:18} className={className} fill={item.kind === "folder" ? "currentColor" : "none"} /></span>
										<span className="min-w-0 max-w-full"><span className="block truncate font-medium text-fg" title={item.name}>{item.name}</span>{displayMode==="grid" && <span className="mt-1 block truncate text-xs text-fg-muted">{item.kind==="file"?formatDriveSize(item.size):t("drive.folders")} · {dateFormat.format(new Date(item.updatedAt))}</span>}</span>
										{item.shared && item.role === "owner" && <Share2 size={12} className="shrink-0 text-fg-muted" aria-label={t("drive.share")} />}
									</button>
									<span className={displayMode === "grid" ? "hidden" : "hidden md:block"}><DriveOwnerAvatar item={item} /></span>
									<span className={displayMode === "grid" ? "hidden" : "hidden text-fg-secondary md:block"}>{dateFormat.format(new Date(item.updatedAt))}</span>
									<span className={displayMode === "grid" ? "hidden" : "hidden text-fg-secondary md:block"}>{item.kind === "file" ? formatDriveSize(item.size) : "—"}</span>
									<DropdownMenu.Root>
										<DropdownMenu.Trigger asChild>
											<button type="button" aria-label={t("drive.actions")} className="flex h-9 w-9 items-center justify-center rounded-full text-fg-secondary hover:bg-surface-muted"><MoreVertical size={16} /></button>
										</DropdownMenu.Trigger>
										<DropdownMenu.Portal>
											<DropdownMenu.Content align="end" sideOffset={4} className="z-[200] min-w-52 rounded-xl border border-line bg-surface p-1.5 shadow-xl">
												{!item.trashedAt && <DropdownMenu.Item className={menuItemClass} onSelect={() => open(item)}>{t("drive.open")}</DropdownMenu.Item>}
												{item.kind === "file" && !(item.source && item.trashedAt) && <DropdownMenu.Item asChild className={menuItemClass}><a href={driveFileUrl(item, true)} onClick={(event) => void downloadAttachment(event, item)}><Download size={16} />{t("drive.download")}</a></DropdownMenu.Item>}
												{item.source && !item.trashedAt && <DropdownMenu.Item asChild className={menuItemClass}><a href={emailUrl(item.source)} target="_blank" rel="noopener noreferrer"><Mail size={16} />{t("drive.openEmail")}<span className="sr-only"> ({t("common.opensInNewTab")})</span></a></DropdownMenu.Item>}
												{item.role === "owner" && !item.trashedAt && <DropdownMenu.Item className={menuItemClass} onSelect={() => setSharing(item)}><Share2 size={16} />{t("drive.share")}</DropdownMenu.Item>}
												{canEditDrive(item.role) && !item.trashedAt && <DropdownMenu.Item className={menuItemClass} onSelect={() => setNaming({ mode: "rename", item, value: item.name })}><Pencil size={16} />{t("drive.rename")}</DropdownMenu.Item>}
												{item.source?.canDelete && !item.trashedAt && <DropdownMenu.Item className={menuItemClass} onSelect={() => void mutate("/api/drive/attachments", json("POST", { action: "trash", ids: [item.id] }), t("drive.trashed"))}><Trash2 size={16} />{t("drive.moveToTrash")}</DropdownMenu.Item>}
												{canEditDrive(item.role) && !item.source && !item.trashedAt && <DropdownMenu.Item className={menuItemClass} onSelect={() => void mutate(`/api/drive/items/${item.id}`, json("PATCH", { trashed: true }), t("drive.trashed"))}><Trash2 size={16} />{t("drive.moveToTrash")}</DropdownMenu.Item>}
												{item.trashedAt && <DropdownMenu.Item className={menuItemClass} onSelect={() => void (item.source ? mutate("/api/drive/attachments", json("POST", { action: "restore", ids: [item.id] }), t("drive.restored")) : mutate(`/api/drive/items/${item.id}`, json("PATCH", { trashed: false }), t("drive.restored")))}><RotateCcw size={16} />{t("drive.restore")}</DropdownMenu.Item>}
												{item.trashedAt && <DropdownMenu.Item className={clsx(menuItemClass, "text-red-600")} onSelect={async () => { if (await confirmDestructive(t("drive.confirmDelete", { name: item.name }))) void (item.source ? mutate("/api/drive/attachments", json("POST", { action: "delete", ids: [item.id] }), t("drive.deleted")) : mutate(`/api/drive/items/${item.id}`, { method: "DELETE" }, t("drive.deleted"))); }}><X size={16} />{t("drive.deleteForever")}</DropdownMenu.Item>}
											</DropdownMenu.Content>
										</DropdownMenu.Portal>
									</DropdownMenu.Root>
								</div>
							);
						})}
				</div>
			</div>
			{dragging && <div className="pointer-events-none absolute inset-2 z-20 flex items-center justify-center rounded-2xl border-2 border-dashed border-blue-500 bg-blue-50/80 text-blue-700"><UploadCloud size={28} /><span className="ml-3 text-base font-medium">{t("drive.fileUpload")}</span></div>}

			<Dialog open={!!naming} onOpenChange={(openState) => { if (!openState) setNaming(null); }}>
				<DialogContent>
					<DialogHeader><DialogTitle>{naming?.mode === "create" ? t("drive.newFolder") : t("drive.renameTitle")}</DialogTitle></DialogHeader>
					<form onSubmit={submitName} className="space-y-5">
						<Input autoFocus value={naming?.value ?? ""} onChange={(event) => setNaming((current) => current && { ...current, value: event.target.value })} onFocus={(event) => event.currentTarget.select()} aria-label={t("drive.folderName")} maxLength={255} />
						<div className="flex justify-end gap-2">
							<Button type="button" variant="ghost" onClick={() => setNaming(null)}>{t("common.cancel")}</Button>
							<Button type="submit" disabled={!naming?.value.trim()}>{naming?.mode === "create" ? t("drive.create") : t("drive.save")}</Button>
						</div>
					</form>
				</DialogContent>
			</Dialog>

			<Dialog open={!!preview} onOpenChange={(openState) => { if (!openState) setPreview(null); }}>
				<DialogContent overlayClassName="bg-black/65 backdrop-blur-sm" closeClassName="text-white hover:bg-[rgb(255_255_255/0.15)] hover:text-white" className="h-[min(85vh,900px)] w-[min(1100px,calc(100vw-32px))] max-w-none overflow-hidden bg-transparent p-0 shadow-none">
					{preview && (
						<div className="flex h-full flex-col">
							<DialogTitle className="flex h-14 shrink-0 items-center justify-between gap-3 pl-5 pr-14 text-white">
								<span className="truncate text-base font-medium">{preview.name}</span>
								<span className="flex shrink-0 items-center gap-1">
									{preview.source && <a href={emailUrl(preview.source)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-full px-3 py-2 text-sm hover:bg-[rgb(255_255_255/0.15)]"><Mail size={16} />{t("drive.openEmail")}<ExternalLink size={12} aria-hidden="true" /><span className="sr-only"> ({t("common.opensInNewTab")})</span></a>}
									<a href={driveFileUrl(preview, true)} onClick={(event) => void downloadAttachment(event, preview)} aria-label={t("drive.download")} className="rounded-full p-2 hover:bg-[rgb(255_255_255/0.15)]"><Download size={18} /></a>
								</span>
							</DialogTitle>
							<div className="min-h-0 flex-1 p-3 pt-0"><DrivePreviewBody src={driveFileUrl(preview)} downloadHref={driveFileUrl(preview, true)} onDownload={(event) => void downloadAttachment(event, preview)} contentType={preview.contentType} name={preview.name} /></div>
						</div>
					)}
				</DialogContent>
			</Dialog>

			<DriveUploadPanel uploads={uploads} onClose={() => setUploads((list) => list.filter((entry) => entry.status === "queued" || entry.status === "uploading"))} />

			<DriveShareDialog item={sharing} onClose={() => setSharing(null)} onChanged={() => void refresh()} />
		</div>
	);
}
