"use client";

export const APP_PREF_KEY = "mail:installed-app-preferences:v1";
export const APP_PREF_EVENT = "mail:installed-app-preferences";
export const PRIVACY_CACHE = "mail-device-preferences-v1";
export const PRIVACY_PATH = "/__mail_device_preferences__/private-notifications";
export type LockMethod = "off" | "device" | "password" | "pin";
export type AppPreferences = { method: LockMethod; timeout: number; pinSalt?: string; pinHash?: string; privateAlerts: boolean; gestures: boolean; haptics: boolean; lowData: boolean };
export const DEFAULT_APP_PREFS: AppPreferences = { method: "off", timeout: 0, privateAlerts: false, gestures: true, haptics: false, lowData: false };
export function isInstalledApp(): boolean {
	return typeof window !== "undefined" && (window.matchMedia("(display-mode: standalone)").matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone));
}
export function readAppPreferences(): AppPreferences {
	try {
		const value = JSON.parse(localStorage.getItem(APP_PREF_KEY) || "null") as Partial<AppPreferences> | null;
		if (!value) return DEFAULT_APP_PREFS;
		const method = ["off", "device", "password", "pin"].includes(value.method ?? "") ? value.method! : "off";
		return { method, timeout: [0, 1, 5, 15, 30].includes(value.timeout ?? -1) ? value.timeout! : 0, pinSalt: value.pinSalt, pinHash: value.pinHash, privateAlerts: value.privateAlerts === true, gestures: value.gestures !== false, haptics: value.haptics === true, lowData: value.lowData === true };
	} catch { return DEFAULT_APP_PREFS; }
}
export function saveAppPreferences(value: AppPreferences): void {
	localStorage.setItem(APP_PREF_KEY, JSON.stringify(value));
	window.dispatchEvent(new Event(APP_PREF_EVENT));
}
export async function saveNotificationPrivacy(enabled: boolean): Promise<void> {
	if (!("caches" in window)) throw new Error("Notification privacy is unavailable in this browser.");
	const cache = await caches.open(PRIVACY_CACHE);
	if (enabled) await cache.put(PRIVACY_PATH, new Response("1"));
	else await cache.delete(PRIVACY_PATH);
}
function hex(bytes: Uint8Array) { return Array.from(bytes, x => x.toString(16).padStart(2, "0")).join(""); }
export async function deriveAppPin(pin: string, salt: string): Promise<string> {
	const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveBits"]);
	const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: 600000 }, key, 256);
	return hex(new Uint8Array(bits));
}
export async function createAppPin(pin: string) {
	if (!/^\d{6,12}$/.test(pin)) throw new Error("Choose a PIN with 6–12 digits.");
	const pinSalt = hex(crypto.getRandomValues(new Uint8Array(24)));
	return { pinSalt, pinHash: await deriveAppPin(pin, pinSalt) };
}
const ATTEMPTS_KEY = "mail:app-pin-attempts";
export async function verifyAppPin(pin: string, prefs: AppPreferences): Promise<void> {
	let attempts = { count: 0, until: 0 };
	try { const stored = JSON.parse(localStorage.getItem(ATTEMPTS_KEY) || "null"); if (stored) attempts = stored; } catch { /* use default */ }
	if (attempts.until > Date.now()) throw new Error("Too many attempts. Wait before trying again, or verify your account.");
	if (!prefs.pinSalt || !prefs.pinHash || await deriveAppPin(pin, prefs.pinSalt) !== prefs.pinHash) {
		const count = attempts.count + 1;
		localStorage.setItem(ATTEMPTS_KEY, JSON.stringify({ count, until: count >= 5 ? Date.now() + Math.min(30, count - 4) * 60000 : 0 }));
		throw new Error("Incorrect Mail PIN.");
	}
	localStorage.removeItem(ATTEMPTS_KEY);
}
export function clearAppPinAttempts() { localStorage.removeItem(ATTEMPTS_KEY); }


/** The normal website retains its existing prefetch and refresh policy. */
export function isLowDataMode(): boolean {
	if (!isInstalledApp()) return false;
	const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
	return readAppPreferences().lowData || connection?.saveData === true;
}

export function allowSpeculativeMailRequests(): boolean {
	return typeof window !== "undefined" && navigator.onLine !== false && document.visibilityState !== "hidden" && !isLowDataMode();
}
