"use client";

import { APP_BUILD_RELEASE } from "./build-release";
export const APP_UPDATE_EVENT = "mail:app-update-available";
let available = false;
let pending: Promise<boolean> | null = null;
export function hasAppUpdate(): boolean { return available; }
export function markAppUpdateAvailable(): void {
	if (available) return;
	available = true;
	window.dispatchEvent(new Event(APP_UPDATE_EVENT));
}
export async function checkAppRelease(): Promise<boolean> {
	if (APP_BUILD_RELEASE === "development" || navigator.onLine === false) return available;
	if (pending) return pending;
	const request = (async () => {
		const response = await fetch("/mail-app-version.json", { cache: "no-store", credentials: "omit", signal: AbortSignal.timeout(8000) });
		if (!response.ok) throw new Error("Could not check the deployed app version.");
		const data = await response.json() as { release?: unknown };
		if (typeof data.release !== "string" || !/^[0-9a-f-]{36}$/i.test(data.release)) throw new Error("Invalid app version response.");
		if (data.release !== APP_BUILD_RELEASE) markAppUpdateAvailable();
		return available;
	})().finally(() => { if (pending === request) pending = null; });
	pending = request;
	return request;
}
