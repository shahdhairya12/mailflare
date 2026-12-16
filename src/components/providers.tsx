"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ConfirmDialogHost } from "@/components/ui/confirm-dialog";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { clearMailboxClientState } from "@/components/mailbox-provider-utils";
import { BrandingProvider } from "@/components/branding-provider";
import type { Branding } from "@/lib/branding/types";
import { NewMessagePopup } from "@/components/new-message-popup";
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
				<InstallMailProvider>{children}</InstallMailProvider>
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
			</BrandingProvider>
		</QueryClientProvider>
	);
}

type InstallPromptEvent = Event & {
	prompt(): Promise<unknown>;
	userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

type InstallState = { prompt: InstallPromptEvent | null; installed: boolean; ios: boolean; clearPrompt: () => void };
const InstallMailContext = createContext<InstallState>({ prompt: null, installed: true, ios: false, clearPrompt: () => {} });

function InstallMailProvider({ children }: { children: ReactNode }) {
	const [prompt, setPrompt] = useState<InstallPromptEvent | null>(null);
	const [installed, setInstalled] = useState(true);
	const [ios, setIos] = useState(false);
	useEffect(() => {
		const display = window.matchMedia("(display-mode: standalone)");
		const update = () => setInstalled(display.matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone));
		const capture = (event: Event) => { event.preventDefault(); setPrompt(event as InstallPromptEvent); };
		const complete = () => { setInstalled(true); setPrompt(null); };
		setIos(/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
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
	return <InstallMailContext.Provider value={{ prompt, installed, ios, clearPrompt: () => setPrompt(null) }}>{children}</InstallMailContext.Provider>;
}

/** An inline, non-modal installation action. It never covers navigation, forms or the keyboard. */
export function InstallMailApp({ className = "" }: { className?: string }) {
	const { prompt, installed, ios, clearPrompt } = useContext(InstallMailContext);
	const [expanded, setExpanded] = useState(false);
	const [busy, setBusy] = useState(false);
	if (installed) return null;
	const onInstall = async () => {
		if (!prompt) { setExpanded(value => !value); return; }
		setBusy(true);
		try {
			await prompt.prompt();
			const choice = await prompt.userChoice;
			setExpanded(choice.outcome === "dismissed");
		} catch { setExpanded(true); }
		finally { clearPrompt(); setBusy(false); }
	};
	return (
		<aside aria-label="Install Mail app" className={`min-w-0 max-w-full rounded-2xl border border-line bg-surface p-3 text-fg ${className}`}>
			<div className="flex flex-wrap items-center gap-3">
				{/* eslint-disable-next-line @next/next/no-img-element */}
				<img src="/icon-192.png" alt="" width={40} height={40} className="h-10 w-10 shrink-0 rounded-xl" />
				<div className="min-w-0 flex-1"><p className="text-sm font-semibold">Install Mail</p><p className="text-xs text-fg-secondary">Quick access and phone alerts</p></div>
				<button type="button" disabled={busy} onClick={() => void onInstall()} aria-expanded={expanded} className="min-h-11 shrink-0 rounded-lg border border-line px-4 py-2 text-sm font-semibold text-accent-strong hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-focus disabled:opacity-60">{busy ? "Opening…" : expanded ? "Close" : prompt ? "Install" : "How to install"}</button>
			</div>
			{expanded && <div className="mt-3 border-t border-line pt-3 text-sm leading-6 text-fg-secondary">
				<p>{ios ? "Open this site in Safari, tap Share, then Add to Home Screen and Add (enable Open as Web App if shown)." : "In Chrome or Edge, open the browser menu and choose Install app or Add to Home screen. If unavailable, try a supported browser."}</p>
				<p className="mt-2">Open the installed app, sign in and enable Push notifications under Settings → Inbox → Notifications. Allow notifications when asked.</p>
			</div>}
		</aside>
	);
}
