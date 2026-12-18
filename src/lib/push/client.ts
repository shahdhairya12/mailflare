"use client";

import { authFetch, getClientSessionToken } from "@/lib/auth/client";

export const PUSH_PREFERENCE_CHANGED_EVENT = "mail:push-preference-changed";
const PUSH_DISABLED_KEY = "mail:push-disabled";
export function isPushExplicitlyDisabled(): boolean {
	try { return localStorage.getItem(PUSH_DISABLED_KEY) === "1"; } catch { return false; }
}
function setPushDisabled(disabled: boolean): void {
	try { if (disabled) localStorage.setItem(PUSH_DISABLED_KEY, "1"); else localStorage.removeItem(PUSH_DISABLED_KEY); } catch { /* storage unavailable */ }
	window.dispatchEvent(new Event(PUSH_PREFERENCE_CHANGED_EVENT));
}

function matchesApplicationKey(subscription: PushSubscription, key: string): boolean {
	const existing = subscription.options.applicationServerKey;
	if (!existing) return false;
	const actual = new Uint8Array(existing);
	const expected = decodeBase64Url(key);
	return actual.length === expected.length && actual.every((byte, index) => byte === expected[index]);
}

async function activeRegistration(): Promise<ServiceWorkerRegistration> {
	await registerMailflareServiceWorker();
	let timer: ReturnType<typeof setTimeout> | undefined;
	try {
		return await Promise.race([navigator.serviceWorker.ready, new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error("Notification service is not ready. Reopen Mail and try again.")), 15000); })]);
	} finally { if (timer !== undefined) clearTimeout(timer); }
}

type PushConfigResponse = {
	enabled: boolean;
	publicKey: string | null;
};

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
	const buffer = new ArrayBuffer(bytes.byteLength);
	new Uint8Array(buffer).set(bytes);
	return buffer;
}

function decodeBase64Url(value: string): Uint8Array {
	const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
	const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
	const binary = atob(padded);
	return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

export function browserSupportsPush(): boolean {
	return (
		typeof window !== "undefined" &&
		window.isSecureContext &&
		"serviceWorker" in navigator &&
		"PushManager" in window &&
		"Notification" in window
	);
}

let registrationRequest: Promise<ServiceWorkerRegistration> | null = null;
export async function registerMailflareServiceWorker(): Promise<ServiceWorkerRegistration> {
	if (!("serviceWorker" in navigator)) throw new Error("Service workers are not supported by this browser");
	if (registrationRequest) return registrationRequest;
	const request = navigator.serviceWorker.getRegistration("/").then(existing => {
		const worker = existing?.active ?? existing?.waiting ?? existing?.installing;
		if (existing && worker && new URL(worker.scriptURL).pathname === "/sw.js" && existing.updateViaCache === "none") return existing;
		return navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
	}).finally(() => { if (registrationRequest === request) registrationRequest = null; });
	registrationRequest = request;
	return request;
}

async function loadPushConfig(): Promise<PushConfigResponse> {
	const response = await authFetch("/api/push/config", { redirectOnUnauthorized: false });
	if (!response.ok) throw new Error("Failed to load push notification settings");
	return (await response.json()) as PushConfigResponse;
}

async function saveSubscription(subscription: PushSubscription): Promise<void> {
	const json = subscription.toJSON();
	if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
		throw new Error("Browser returned an incomplete push subscription");
	}
	const response = await authFetch("/api/push/subscriptions", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({
			endpoint: json.endpoint,
			keys: { p256dh: json.keys.p256dh, auth: json.keys.auth },
		}),
		redirectOnUnauthorized: false,
	});
	if (!response.ok) {
		const data = (await response.json().catch(() => null)) as { error?: string } | null;
		throw new Error(data?.error || "Failed to save push subscription");
	}
}

export async function getPushState(): Promise<{
	supported: boolean;
	configured: boolean;
	permission: NotificationPermission | "unsupported";
	subscribed: boolean;
}> {
	if (!browserSupportsPush()) {
		return { supported: false, configured: false, permission: "unsupported", subscribed: false };
	}
	const token = getClientSessionToken();
	const [config, registration] = await Promise.all([loadPushConfig(), activeRegistration()]);
	const subscription = await registration.pushManager.getSubscription();
	const valid = !!subscription && config.enabled && !!config.publicKey && matchesApplicationKey(subscription, config.publicKey) && Notification.permission === "granted" && !isPushExplicitlyDisabled();
	if (valid && subscription) {
		if (token !== getClientSessionToken()) throw new Error("Account changed. Please try again.");
		await saveSubscription(subscription);
	}
	return {
		supported: true,
		configured: config.enabled && !!config.publicKey,
		permission: Notification.permission,
		subscribed: valid,
	};
}

export async function enablePushNotifications(): Promise<void> {
	if (!browserSupportsPush()) throw new Error("Push notifications are not supported by this browser");
	const token = getClientSessionToken();
	const permission = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
	if (permission !== "granted") throw new Error("Notification permission was not granted");

	const config = await loadPushConfig();
	if (!config.enabled || !config.publicKey) throw new Error("Push notifications are not configured on this server");

	const registration = await activeRegistration();
	let subscription = await registration.pushManager.getSubscription();
	if (subscription && !matchesApplicationKey(subscription, config.publicKey)) {
		await subscription.unsubscribe();
		subscription = null;
	}
	const newlyCreated = !subscription;
	if (!subscription) {
		subscription = await registration.pushManager.subscribe({
			userVisibleOnly: true,
			applicationServerKey: toArrayBuffer(decodeBase64Url(config.publicKey)),
		});
	}

	try {
		if (token !== getClientSessionToken()) throw new Error("Account changed. Please try again.");
		await saveSubscription(subscription);
		setPushDisabled(false);
	} catch (error) {
		if (newlyCreated) await subscription.unsubscribe().catch(() => false);
		throw error;
	}
}

export async function disablePushNotifications(): Promise<void> {
	if (!("serviceWorker" in navigator)) return;
	const registration = await navigator.serviceWorker.getRegistration("/");
	const subscription = await registration?.pushManager.getSubscription();
	if (!subscription) { setPushDisabled(true); return; }

	const response = await authFetch("/api/push/subscriptions", {
		method: "DELETE",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ endpoint: subscription.endpoint }),
		redirectOnUnauthorized: false,
	});
	if (!response.ok) throw new Error("Failed to disable push notifications");
	await subscription.unsubscribe();
	setPushDisabled(true);
}

export async function hasActivePushSubscription(): Promise<boolean> {
	if (!browserSupportsPush() || Notification.permission !== "granted" || isPushExplicitlyDisabled()) return false;
	const [registration, config] = await Promise.all([
		navigator.serviceWorker.getRegistration("/"),
		loadPushConfig(),
	]);
	if (!config.enabled || !config.publicKey) return false;
	const subscription = await registration?.pushManager.getSubscription();
	return !!subscription && matchesApplicationKey(subscription, config.publicKey);
}


/** Test the encrypted server-to-device path, not just a local browser notification. */
export async function sendTestPushNotification(): Promise<void> {
	if (!browserSupportsPush() || Notification.permission !== "granted") throw new Error("Enable notifications first.");
	const registration = await activeRegistration();
	const subscription = await registration.pushManager.getSubscription();
	if (!subscription) throw new Error("This device is not registered. Enable notifications first.");
	const response = await authFetch("/api/push/test", {
		method: "POST", headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ endpoint: subscription.endpoint }), redirectOnUnauthorized: false,
	});
	const result = (await response.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
	if (!response.ok || !result?.ok) throw new Error(result?.error || "Test notification failed.");
}
