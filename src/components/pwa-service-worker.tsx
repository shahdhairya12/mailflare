"use client";

import { useEffect } from "react";
import { registerMailflareServiceWorker } from "@/lib/push/client";
import { isInstalledApp, isLowDataMode } from "@/lib/pwa/app-preferences";
import { checkAppRelease, markAppUpdateAvailable } from "@/lib/pwa/update-client";

const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000;

export function PwaServiceWorker() {
	useEffect(() => {
		if (!("serviceWorker" in navigator)) return;
		let cancelled = false;
		let registration: ServiceWorkerRegistration | undefined;
		let previousController = navigator.serviceWorker.controller;
		let lastUpdate = 0;
		let pending = false;
		let timer: number | undefined;

		async function checkForUpdate(force = false) {
			if (cancelled || !registration || pending || navigator.onLine === false || document.visibilityState !== "visible") return;
			const minimum = isLowDataMode() ? 15 * 60_000 : 60_000;
			if (!force && Date.now() - lastUpdate < minimum) return;
			pending = true;
			lastUpdate = Date.now();
			try {
				// Check the UI release even if sw.js has not changed.
				await Promise.allSettled([registration.update(), ...(isInstalledApp() ? [checkAppRelease()] : [])]);
			} finally { pending = false; }
		}
		function onControllerChange() {
			const next = navigator.serviceWorker.controller;
			if (previousController && next && previousController !== next && isInstalledApp()) markAppUpdateAvailable();
			previousController = next;
		}
		function stopTimer() { if (timer !== undefined) window.clearTimeout(timer); timer = undefined; }
		function schedule() {
			stopTimer();
			if (cancelled || document.visibilityState !== "visible" || navigator.onLine === false) return;
			const delay = isInstalledApp() && !isLowDataMode() ? 15 * 60_000 : UPDATE_CHECK_INTERVAL_MS;
			timer = window.setTimeout(() => { void checkForUpdate(); schedule(); }, delay);
		}
		function onVisible() {
			if (document.visibilityState === "visible" && navigator.onLine !== false) void checkForUpdate();
			schedule();
		}
		function onUpdateFound() {
			// Keep the current document running. A new worker activates normally;
			// the installed UI offers a reload instead of losing an unsaved draft.
			if (registration?.waiting) registration.waiting.postMessage({ type: "SKIP_WAITING" });
		}
		navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);
		document.addEventListener("visibilitychange", onVisible);
		window.addEventListener("online", onVisible);
		window.addEventListener("offline", stopTimer);
		void registerMailflareServiceWorker().then(next => {
			if (cancelled) return;
			registration = next;
			registration.addEventListener("updatefound", onUpdateFound);
			if (registration.waiting && navigator.serviceWorker.controller) registration.waiting.postMessage({ type: "SKIP_WAITING" });
			void checkForUpdate(true);
			schedule();
		}).catch(error => console.warn("Mail service worker registration failed", error));
		return () => {
			cancelled = true;
			stopTimer();
			registration?.removeEventListener("updatefound", onUpdateFound);
			navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
			document.removeEventListener("visibilitychange", onVisible);
			window.removeEventListener("online", onVisible);
			window.removeEventListener("offline", stopTimer);
		};
	}, []);
	return null;
}
