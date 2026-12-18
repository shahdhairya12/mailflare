"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AUTH_SESSION_CHANGED_EVENT } from "@/lib/auth/client";
import { fetchSessionInfo } from "@/hooks/use-current-user";
import { browserSupportsPush, enablePushNotifications, getPushState, isPushExplicitlyDisabled, PUSH_PREFERENCE_CHANGED_EVENT } from "@/lib/push/client";

const DISMISS_KEY = "mail:notification-onboarding-dismissed";
type PushState = Awaited<ReturnType<typeof getPushState>>;

export function NotificationOnboarding() {
	const pathname = usePathname();
	const dialog = useRef<HTMLDialogElement>(null);
	const generation = useRef(0);
	const installing = useRef(false);
	const lastVerified = useRef(0);
	const [state, setState] = useState<PushState | null>(null);
	const [open, setOpen] = useState(false);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [done, setDone] = useState(false);

	useEffect(() => {
		const display = window.matchMedia("(display-mode: standalone)");
		let installedDuringVisit = false;
		let disposed = false;
		async function check(force = false) {
			if (installing.current || navigator.onLine === false || document.visibilityState !== "visible") return;
			if (!force && Date.now() - lastVerified.current < 120_000) return;
			const run = ++generation.current;
			const installed = display.matches || installedDuringVisit || Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
			if (!installed || !browserSupportsPush() || isPushExplicitlyDisabled()) { setOpen(false); return; }
			try { if (sessionStorage.getItem(DISMISS_KEY) === "1") return; } catch { /* storage unavailable */ }
			const session = await fetchSessionInfo();
			if (disposed || run !== generation.current) return;
			if (session?.status !== 200 || !session.user) { setOpen(false); return; }
			try {
				const next = await getPushState();
				if (disposed || run !== generation.current) return;
				lastVerified.current = Date.now();
				setState(next);
				setDone(false);
				setError(null);
				setOpen(next.supported && !next.subscribed);
			} catch (cause) {
				if (disposed || run !== generation.current) return;
				setState(null);
				setError(cause instanceof Error ? cause.message : "Could not check notifications. Try again.");
				setOpen(true);
			}
		}
		function onInstalled() { installedDuringVisit = true; void check(true); }
		function onSession() { lastVerified.current=0; generation.current++; setOpen(false); setDone(false); void check(true); }
		function onVisible() { if (document.visibilityState === "visible") void check(); }
		function onPreference() { lastVerified.current=0; void check(true); }
		void check();
		window.addEventListener("appinstalled", onInstalled);
		window.addEventListener(AUTH_SESSION_CHANGED_EVENT, onSession);
		window.addEventListener(PUSH_PREFERENCE_CHANGED_EVENT, onPreference);
		window.addEventListener("online", onVisible);
		display.addEventListener("change", onVisible);
		document.addEventListener("visibilitychange", onVisible);
		return () => {
			disposed = true;
			generation.current++;
			window.removeEventListener("appinstalled", onInstalled);
			window.removeEventListener(AUTH_SESSION_CHANGED_EVENT, onSession);
			window.removeEventListener(PUSH_PREFERENCE_CHANGED_EVENT, onPreference);
			window.removeEventListener("online", onVisible);
			display.removeEventListener("change", onVisible);
			document.removeEventListener("visibilitychange", onVisible);
		};
	}, [pathname]);

	useEffect(() => {
		const element = dialog.current;
		if (open && element && !element.open) element.showModal();
		else if (!open && element?.open) element.close();
	}, [open]);

	function dismiss() {
		if (installing.current) return;
		try { sessionStorage.setItem(DISMISS_KEY, "1"); } catch { /* storage unavailable */ }
		setOpen(false);
	}
	async function enable() {
		if (installing.current) return;
		installing.current = true;
		const run = generation.current;
		setBusy(true);
		setError(null);
		try {
			// Starts permission request synchronously from this user gesture.
			await enablePushNotifications();
			const next = await getPushState();
			if (run !== generation.current) return;
			if (!next.subscribed) throw new Error("Notification registration did not complete. Please try again.");
			lastVerified.current=Date.now();
			setState(next);
			setDone(true);
		} catch (cause) {
			if (run === generation.current) setError(cause instanceof Error ? cause.message : "Could not enable notifications.");
		} finally {
			installing.current = false;
			setBusy(false);
		}
	}

	return <dialog ref={dialog} aria-labelledby="mail-notification-title" aria-describedby="mail-notification-description"
		onCancel={event => { event.preventDefault(); dismiss(); }}
		onClick={event => { if (event.target === event.currentTarget) dismiss(); }}
		className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-sm overflow-y-auto rounded-3xl border border-line bg-surface p-0 text-fg shadow-2xl backdrop:bg-black/45">
		<div className="p-6 text-center">
			<div aria-hidden="true" className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-primary text-on-fill">
				<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-8 w-8"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg>
			</div>
			<h2 id="mail-notification-title" className="mt-5 text-2xl font-semibold">{done ? "Notifications enabled" : "Enable mail notifications"}</h2>
			<p id="mail-notification-description" className="mt-3 text-sm leading-6 text-fg-secondary">{done ? "This device is registered for new email alerts. Your phone can receive notifications even when Mail is closed." : "Receive new email alerts on this device, even when Mail is closed. You can change this anytime in Settings."}</p>
			{!done && state?.configured === false && <p role="status" className="mt-3 text-sm text-fg-secondary">Server notification configuration is currently unavailable. Try again later.</p>}
			{!done && typeof Notification !== "undefined" && Notification.permission === "denied" && <p role="status" className="mt-3 text-sm text-fg-secondary">Notifications are blocked. Allow notifications in your device or browser settings, then return here.</p>}
			{error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
			<div className="mt-6 grid gap-2">
				<button type="button" disabled={busy} onClick={done ? dismiss : () => void enable()} className="min-h-12 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-on-fill disabled:opacity-60">{busy ? "Connecting this device…" : done ? "Done" : "Allow Notifications"}</button>
				{!done && <button type="button" disabled={busy} onClick={dismiss} className="min-h-11 rounded-xl px-4 py-2 text-sm font-medium text-fg-secondary hover:bg-surface-muted">Not now</button>}
			</div>
		</div>
	</dialog>;
}
