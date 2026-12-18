"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ConfirmDialogHost } from "@/components/ui/confirm-dialog";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { clearMailboxClientState } from "@/components/mailbox-provider-utils";
import { BrandingProvider } from "@/components/branding-provider";
import type { Branding } from "@/lib/branding/types";
import { NewMessagePopup } from "@/components/new-message-popup";
import { InstalledAppRuntime } from "@/components/installed-app-runtime";
import { NotificationOnboarding } from "@/components/notification-onboarding";
import { PwaServiceWorker } from "@/components/pwa-service-worker";
import { ThemeSync } from "@/components/theme-sync";
import { useMessagePolling } from "@/hooks/use-message-polling";
import { clearMessageClientState } from "@/hooks/utils";
import { clearMessageDetailCache } from "@/lib/messages/detail-cache";
import { clearCurrentUserCache } from "@/hooks/use-current-user";
import { AUTH_SESSION_CHANGED_EVENT } from "@/lib/auth/client";
import type { AuthSessionChangedDetail } from "@/lib/auth/client-types";

export function Providers({ children, initialBranding }: { children: React.ReactNode; initialBranding?: Branding }) {
	const realtime = useMessagePolling();

	const [client] = useState(
		() =>
			new QueryClient({
				defaultOptions: {
					queries: {
						refetchOnMount: false,
						refetchOnReconnect: false,
						refetchOnWindowFocus: false,
						staleTime: 60_000,
					},
				},
			}),
	);

	useEffect(() => {
		function resetUserScopedState(event: Event) {
			client.clear();
			clearMailboxClientState();
			clearMessageClientState();
			clearMessageDetailCache();
			clearCurrentUserCache();
			// The dashboard layout outlives an account switch, so its all-mailbox counts (the app badge) would keep the old account's number.
			if ((event as CustomEvent<AuthSessionChangedDetail>).detail?.authenticated) {
				window.dispatchEvent(new Event("mailflare:message-counts-changed"));
			}
		}

		window.addEventListener(AUTH_SESSION_CHANGED_EVENT, resetUserScopedState);
		return () => window.removeEventListener(AUTH_SESSION_CHANGED_EVENT, resetUserScopedState);
	}, [client]);

	return (
		<QueryClientProvider client={client}>
			<BrandingProvider initialBranding={initialBranding}>
				<PwaServiceWorker />
				<InstalledAppRuntime>
				<InstallMailProvider>{children}</InstallMailProvider>
				<NotificationOnboarding />
				<ThemeSync />
				<ConfirmDialogHost />
				<div role="status" aria-live="polite">
					{realtime.notification && (
						<NewMessagePopup
							notification={realtime.notification}
							onDismiss={realtime.dismissNotification}
						/>
					)}
				</div>
				</InstalledAppRuntime>
			</BrandingProvider>
		</QueryClientProvider>
	);
}

type InstallPromptEvent = Event & {
	prompt(): Promise<unknown>;
	userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

type InstallState = { available: boolean; open: () => void };
type InstallWindow = Window & { __mailInstallPrompt?: InstallPromptEvent | null };
const InstallMailContext = createContext<InstallState>({ available: false, open: () => {} });
const INSTALL_DISMISS_KEY = "mail:install-popup-dismissed-v3";

function InstallMailProvider({ children }: { children: ReactNode }) {
	const pathname = usePathname();
	const [prompt, setPrompt] = useState<InstallPromptEvent | null>(null);
	const [installed, setInstalled] = useState(true);
	const [dismissed, setDismissed] = useState(true);
	const [open, setOpen] = useState(false);
	const [busy, setBusy] = useState(false);
	const [ios, setIos] = useState(false);
	const [fallback, setFallback] = useState(false);
	const dialog = useRef<HTMLDialogElement>(null);
	const inFlight = useRef(false);

	useEffect(() => {
		const display = window.matchMedia("(display-mode: standalone)");
		const update = () => setInstalled(display.matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone));
		const capture = (event: Event) => { event.preventDefault(); setPrompt(event as InstallPromptEvent); setFallback(false); };
		const cached = (window as InstallWindow).__mailInstallPrompt;
		if (cached) setPrompt(cached);
		setIos(/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
		const complete = () => { setInstalled(true); setPrompt(null); setOpen(false); };
		try { setDismissed(sessionStorage.getItem(INSTALL_DISMISS_KEY) === "1"); } catch { setDismissed(false); }
		update();
		window.addEventListener("beforeinstallprompt", capture);
		window.addEventListener("appinstalled", complete);
		display.addEventListener("change", update);
		return () => {
			window.removeEventListener("beforeinstallprompt", capture);
			window.removeEventListener("appinstalled", complete);
			display.removeEventListener("change", update);
		};
	}, []);

	const available = !installed;
	const canInstall = available && !!prompt;
	useEffect(() => {
		if (!available || dismissed || !["/", "/login", "/inbox"].includes(pathname ?? "")) return;
		const timer = window.setTimeout(() => setOpen(true), 400);
		return () => window.clearTimeout(timer);
	}, [available, dismissed, pathname]);

	useEffect(() => {
		const el = dialog.current;
		if (!el) return;
		if (open && available && !busy && !el.open) el.showModal();
		else if ((!open || !available || busy) && el.open) el.close();
	}, [open, available, busy]);

	const dismiss = () => {
		setOpen(false);
		setDismissed(true);
		try { sessionStorage.setItem(INSTALL_DISMISS_KEY, "1"); } catch { /* storage unavailable */ }
	};
	const install = async () => {
		if (inFlight.current) return;
		const nativePrompt = prompt ?? (window as InstallWindow).__mailInstallPrompt;
		if (!nativePrompt) { setFallback(true); return; }
		inFlight.current = true;
		// Call the browser API directly from the click, preserving transient user activation.
		try {
			const pending = nativePrompt.prompt();
			setBusy(true);
			setOpen(false);
			await pending;
			const choice = await nativePrompt.userChoice;
			if (choice.outcome === "accepted") setInstalled(true);
			else dismiss();
		} catch { setFallback(true); setOpen(true); }
		finally { (window as InstallWindow).__mailInstallPrompt = null; setPrompt(null); setBusy(false); inFlight.current = false; }
	};

	return <InstallMailContext.Provider value={{ available, open: () => setOpen(true) }}>
		{children}
		<dialog ref={dialog} aria-labelledby="mail-install-title" aria-describedby="mail-install-description"
			onCancel={event => { event.preventDefault(); dismiss(); }}
			onClick={event => { if (event.target === event.currentTarget) dismiss(); }}
			className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-sm max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-3xl border border-line bg-surface p-0 text-fg shadow-2xl backdrop:bg-black/45">
			<div className="p-5 sm:p-6">
				<div className="flex justify-end"><button type="button" aria-label="Close install pop-up" onClick={dismiss} className="grid h-11 w-11 place-items-center rounded-full text-xl text-fg-secondary hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-focus">×</button></div>
				{/* eslint-disable-next-line @next/next/no-img-element */}
				<img src="/icon-192.png" alt="" width={72} height={72} className="mx-auto h-[72px] w-[72px] rounded-2xl" />
				<h2 id="mail-install-title" className="mt-5 text-center text-2xl font-semibold tracking-tight">Install Mail App</h2>
				<p id="mail-install-description" className="mt-2 text-center text-sm leading-6 text-fg-secondary">Your inbox, one tap away. Enjoy quick access and optional new email alerts on your device.</p>
				<div className="mt-6 grid gap-2">
					<button type="button" onClick={() => void install()} disabled={busy} className="min-h-12 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-on-fill hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-focus disabled:opacity-60">Install App</button>
					{fallback && !canInstall && <p role="status" className="rounded-xl border border-line bg-surface-subtle p-3 text-center text-xs leading-5 text-fg-secondary">{ios ? "Safari requires Share → Add to Home Screen to install this app." : "Open Mail in regular Chrome or Edge, then use the browser’s Install app option (not Create shortcut). Launch Mail from the installed app icon to open without the browser bar."}</p>}
					<button type="button" onClick={dismiss} className="min-h-11 rounded-xl px-4 py-2 text-sm font-medium text-fg-secondary hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-focus">Not now</button>
				</div>
			</div>
		</dialog>
	</InstallMailContext.Provider>;
}

/** Reopen the installation invitation without pretending unsupported browsers can install directly. */
export function InstallMailApp({ className = "" }: { className?: string }) {
	const { available, open } = useContext(InstallMailContext);
	if (!available) return null;
	return <button type="button" onClick={open} className={`min-h-11 rounded-xl border border-line px-4 py-2 text-sm font-semibold text-accent-strong hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-focus ${className}`}>Install App</button>;
}
