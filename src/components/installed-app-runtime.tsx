"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useRef, useState, useCallback, type ReactNode } from "react";
import { useCurrentUser } from "@/hooks/use-current-user";
import { AUTH_SESSION_CHANGED_EVENT } from "@/lib/auth/client";
import { logoutClientSession } from "@/lib/auth/logout";
import { APP_UPDATE_EVENT, checkAppRelease, hasAppUpdate } from "@/lib/pwa/update-client";
import { sendTestPushNotification, enablePushNotifications, getPushState } from "@/lib/push/client";
import { APP_PREF_EVENT, isInstalledApp, isLowDataMode, readAppPreferences, saveAppPreferences, saveNotificationPrivacy, createAppPin, verifyAppPin, clearAppPinAttempts, type AppPreferences, type LockMethod } from "@/lib/pwa/app-preferences";

export function InstalledAppRuntime({ children }: { children: ReactNode }) {
	const [ready, setReady] = useState(false);
	const [installed, setInstalled] = useState(false);
	useEffect(() => {
		const media = window.matchMedia("(display-mode: standalone)");
		const check = () => { setInstalled(isInstalledApp()); setReady(true); };
		check();
		media.addEventListener("change", check);
		return () => media.removeEventListener("change", check);
	}, []);
	return <div className="mail-app-bootstrap" data-ready={ready ? "true" : "false"}>{installed ? <AppFrame>{children}</AppFrame> : children}</div>;
}

const AppSettingsContext = createContext<(() => void) | null>(null);

/** Available inside authenticated workspace headers in installed mode only. */
export function InstalledAppSettingsButton() {
	const open = useContext(AppSettingsContext);
	if (!open) return null;
	return <button type="button" onClick={open} aria-label="Open app settings" title="App settings" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-fg-secondary hover:bg-surface-strong focus-visible:outline-2 focus-visible:outline-focus"><svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="7" y="2" width="10" height="20" rx="2"/><path d="M10 5h4M11 19h2"/><path d="M9.5 11.5l1.7 1.7 3.3-3.3"/></svg></button>;
}

const button = "min-h-11 rounded-xl border border-line bg-surface px-3 py-2 text-sm font-semibold text-fg hover:bg-surface-muted disabled:opacity-50";
const primary = "min-h-11 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-on-fill disabled:opacity-50";
const field = "min-h-11 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-fg";
function publicRoute(path: string) { return ["/", "/login", "/forgot-password", "/reset-password", "/reset_password", "/about", "/legal", "/setup"].some(p => path === p || (p !== "/" && path.startsWith(p + "/"))); }

function AppFrame({ children }: { children: ReactNode }) {
	const pathname = usePathname() || "/";
	const user = useCurrentUser();
	const [prefs, setPrefs] = useState(readAppPreferences);
	const [locked, setLocked] = useState(() => readAppPreferences().method !== "off");
	const [online, setOnline] = useState(true);
	const [settings, setSettings] = useState(false);
	const [releaseAvailable, setReleaseAvailable] = useState(hasAppUpdate);
	useEffect(() => {
		const changed = () => setReleaseAvailable(hasAppUpdate());
		window.addEventListener(APP_UPDATE_EVENT, changed);
		changed();
		return () => window.removeEventListener(APP_UPDATE_EVENT, changed);
	}, []);
	const hiddenAt = useRef<number | null>(null);
	const activeAt = useRef(Date.now());
	const verifying = useRef(false);
	const protectedPage = !publicRoute(pathname);
	const gate = protectedPage && prefs.method !== "off" && locked;

	useEffect(() => {
		if (!protectedPage || !user || gate || prefs.method !== "off") return;
		try { if (localStorage.getItem("mail:app-lock-invited") === "1") return; } catch { return; }
		const timer = window.setInterval(() => {
			if (document.visibilityState !== "visible" || document.querySelector("dialog[open], [role=dialog][data-state=open]")) return;
			// Let notification enrollment finish first; never stack native dialogs.
			try { localStorage.setItem("mail:app-lock-invited", "1"); } catch { /* storage unavailable */ }
			clearInterval(timer);
			setSettings(true);
		}, 3500);
		return () => clearInterval(timer);
	}, [protectedPage, user, gate, prefs.method]);

	useEffect(() => {
		function refresh() { setPrefs(readAppPreferences()); }
		function network() { setOnline(navigator.onLine); }
		function changedSession() { setLocked(readAppPreferences().method !== "off"); setSettings(false); }
		window.addEventListener(APP_PREF_EVENT, refresh);
		window.addEventListener("storage", refresh);
		window.addEventListener("online", network);
		window.addEventListener("offline", network);
		window.addEventListener(AUTH_SESSION_CHANGED_EVENT, changedSession);
		network();
		return () => { window.removeEventListener(APP_PREF_EVENT, refresh); window.removeEventListener("storage", refresh); window.removeEventListener("online", network); window.removeEventListener("offline", network); window.removeEventListener(AUTH_SESSION_CHANGED_EVENT, changedSession); };
	}, []);
	useEffect(() => {
		if (prefs.method === "off" || !protectedPage) return;
		const activity = () => { activeAt.current = Date.now(); };
		const lock = () => { setLocked(true); setSettings(false); };
		const visibility = () => {
			if (document.visibilityState === "hidden") {
				hiddenAt.current = Date.now();
				if (prefs.timeout === 0 && !verifying.current) lock();
			} else {
				if (hiddenAt.current !== null && Date.now() - hiddenAt.current >= prefs.timeout * 60000 && !verifying.current) lock();
				hiddenAt.current = null;
				activity();
			}
		};
		const timer = prefs.timeout > 0 && !locked ? window.setInterval(() => {
			if (!verifying.current && prefs.timeout > 0 && Date.now() - activeAt.current >= prefs.timeout * 60000) lock();
		}, 1000) : undefined;
		document.addEventListener("visibilitychange", visibility);
		window.addEventListener("pointerdown", activity);
		window.addEventListener("keydown", activity);
		return () => { if (timer !== undefined) clearInterval(timer); document.removeEventListener("visibilitychange", visibility); window.removeEventListener("pointerdown", activity); window.removeEventListener("keydown", activity); };
	}, [prefs.method, prefs.timeout, protectedPage, locked]);

	const unlocked = useCallback(() => { activeAt.current = Date.now(); hiddenAt.current = null; setLocked(false); }, []);
	if (gate) return <LockScreen prefs={prefs} online={online} verifying={verifying} onUnlock={unlocked} />;
	if (!protectedPage) return <>{children}</>;
	return <AppSettingsContext.Provider value={() => setSettings(true)}><div className="mail-app-frame" data-app-user={user ? "true" : "false"}>
		{!online && <div role="status" className="shrink-0 bg-surface-strong px-3 py-1 text-center text-xs text-fg">Offline — reconnect to access your mailbox</div>}
		{releaseAvailable && <div role="status" className="flex shrink-0 items-center justify-between gap-2 border-b border-line bg-surface px-3 py-1.5 text-xs text-fg"><span>Mail update available</span><button type="button" className="min-h-9 rounded-lg px-3 font-semibold text-accent-strong" onClick={()=>{if(window.confirm("Reload to update Mail? Save unsent drafts first."))window.location.reload();}}>Update now</button></div>}
		<div className="mail-app-content">{children}</div>
		<nav aria-label="Installed app navigation" className="mail-app-nav grid auto-cols-fr grid-flow-col items-center gap-1 border-t border-line bg-surface px-2 pt-2 text-center text-xs text-fg-secondary">
			{[{href:"/inbox",label:"Inbox"},{href:"/contacts",label:"Contacts"},...(user?.calendarEnabled?[{href:"/calendar",label:"Calendar"}]:[]),...(user?.driveEnabled?[{href:"/drive",label:"Drive"}]:[])].map(item=><Link key={item.href} href={item.href} prefetch={!isLowDataMode()} aria-current={pathname.startsWith(item.href) ? "page" : undefined} className={`min-h-11 min-w-0 rounded-xl px-1 py-3 font-medium ${pathname.startsWith(item.href) ? "bg-accent-tint text-accent-strong" : "hover:bg-surface-muted"}`}>{item.label}</Link>)}
			<button type="button" className="min-h-11 rounded-xl px-1 py-3 font-semibold text-accent-strong" onClick={()=>setSettings(true)}>App settings</button>
		</nav>
		{settings && <AppSettings prefs={prefs} onClose={()=>setSettings(false)} onSave={next=>{setPrefs(next);unlocked();}} onLock={()=>{setSettings(false);setLocked(true);}} verifying={verifying} />}
	</div></AppSettingsContext.Provider>;
}

async function verifyAccount(method: "device" | "password", password: string, code: string) {
	const { stepUpWithPasskey, stepUpWithPassword } = await import("@/components/settings/passkey-settings-utils");
	if (method === "device") await stepUpWithPasskey("app.unlock");
	else await stepUpWithPassword(password, code.trim() || undefined, "app.unlock");
}
function VerifyFields({ password, code, setPassword, setCode }: { password: string; code: string; setPassword: (s:string)=>void; setCode: (s:string)=>void }) {
	return <div className="grid gap-2"><label className="text-sm font-medium">Account password<input className={field} type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} /></label><label className="text-sm font-medium">Verification code (if required)<input className={field} inputMode="numeric" autoComplete="one-time-code" value={code} onChange={e=>setCode(e.target.value)} /></label></div>;
}
function LockScreen({ prefs, online, verifying, onUnlock }: { prefs: AppPreferences; online: boolean; verifying: { current:boolean }; onUnlock:()=>void }) {
	const [method, setMethod] = useState<LockMethod>(prefs.method);
	const [pin,setPin] = useState(""); const [password,setPassword] = useState(""); const [code,setCode] = useState("");
	const [busy,setBusy] = useState(false); const [error,setError] = useState("");
	async function unlock() {
		if (verifying.current) return;
		verifying.current = true; setBusy(true); setError("");
		try {
			if (method === "pin") await verifyAppPin(pin, prefs);
			else if (method === "device" || method === "password") { await verifyAccount(method,password,code); clearAppPinAttempts(); }
			else throw new Error("Choose an unlock method.");
			setPin("");setPassword("");setCode("");onUnlock();
		} catch(e) { setError(e instanceof Error ? e.message : "Unable to unlock Mail."); }
		finally { verifying.current=false;setBusy(false); }
	}
	return <main className="safe-area grid min-h-dvh place-items-center bg-canvas p-5 text-fg" data-mail-app-locked="true">
		<div className="grid w-full max-w-sm gap-4 rounded-3xl border border-line bg-surface p-6 shadow-xl">
			<img src="/icon-192.png" alt="" width={64} height={64} className="mx-auto rounded-2xl"/>
			<h1 className="text-center text-2xl font-semibold">Mail is locked</h1><p className="text-center text-sm text-fg-secondary">Verify your identity to open your workspace.</p>
			{method==="pin" && <label className="text-sm font-medium">Mail PIN<input type="password" inputMode="numeric" autoComplete="off" maxLength={12} className={field} value={pin} onChange={e=>setPin(e.target.value.replace(/\D/g,""))}/></label>}
			{method==="password" && <VerifyFields password={password} code={code} setPassword={setPassword} setCode={setCode}/>}
			{!online && method!=="pin" && <p className="text-sm text-fg-secondary">Connect to the internet to verify your account.</p>}
			{error && <p role="alert" className="text-sm text-red-600">{error}</p>}
			<button type="button" disabled={busy || (!online && method!=="pin")} onClick={()=>void unlock()} className={primary}>{busy?"Verifying…":method==="device"?"Unlock with fingerprint / screen lock":"Unlock Mail"}</button>
			{method!=="device" && <button type="button" disabled={busy} className={button} onClick={()=>{setError("");setMethod("device");}}>Use passkey</button>}
			{method==="device" && <p className="text-center text-xs text-fg-secondary">Use your enrolled passkey. Your device may ask for fingerprint, face recognition or its screen-lock PIN.</p>}
			{method!=="password" && <button type="button" disabled={busy} className={button} onClick={()=>{setError("");setMethod("password");}}>Use account password</button>}
			{prefs.method==="pin" && method!=="pin" && <button type="button" className={button} disabled={busy} onClick={()=>{setError("");setMethod("pin");}}>Use Mail PIN</button>}
			<button type="button" disabled={busy} className={button} onClick={()=>{setBusy(true);void logoutClientSession().then(next=>{window.location.assign(next?"/inbox":"/login");}).catch(()=>{setBusy(false);setError("Could not sign out.");});}}>Sign out</button>
		</div>
	</main>;
}

function AppSettings({prefs,onClose,onSave,onLock,verifying}:{prefs:AppPreferences;onClose:()=>void;onSave:(p:AppPreferences)=>void;onLock:()=>void;verifying:{current:boolean}}) {
	const dialog=useRef<HTMLDialogElement>(null);
	const [draft,setDraft]=useState(prefs);
	const [pin,setPin]=useState("");const [confirm,setConfirm]=useState("");const [password,setPassword]=useState("");const [code,setCode]=useState("");
	const [busy,setBusy]=useState(false);const [status,setStatus]=useState("");const [updateReady,setUpdateReady]=useState(hasAppUpdate);
	useEffect(()=>{const changed=()=>setUpdateReady(hasAppUpdate());window.addEventListener(APP_UPDATE_EVENT,changed);changed();return()=>window.removeEventListener(APP_UPDATE_EVENT,changed);},[]);
	const [deviceSupport,setDeviceSupport]=useState<boolean | null>(null);
	const [hasPasskey,setHasPasskey]=useState<boolean | null>(null);
	useEffect(()=>{
		let active=true;
		const capability=typeof PublicKeyCredential!=="undefined" && PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable;
		if(capability) void PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().then(value=>{if(active)setDeviceSupport(value);}).catch(()=>{if(active)setDeviceSupport(false);});
		else setDeviceSupport(false);
		void import("@/components/settings/passkey-settings-utils").then(module=>module.loadSecurityStatus()).then(value=>{if(active)setHasPasskey(value.passkeys.length>0);}).catch(()=>{});
		return ()=>{active=false;};
	},[]);
	useEffect(()=>{dialog.current?.showModal();},[]);
	async function run(work:()=>Promise<void>) { if(verifying.current)return; verifying.current=true;setBusy(true);setStatus("");try{await work();}catch(e){setStatus(e instanceof Error?e.message:"Operation failed.");}finally{verifying.current=false;setBusy(false);} }
	async function enrollDevice() {
		await run(async()=>{
			if(deviceSupport===false) throw new Error("This browser does not report a built-in device authenticator. Use Mail PIN or account password.");
			const { addPasskey, stepUpWithPasskey, stepUpWithPassword } = await import("@/components/settings/passkey-settings-utils");
			const grant=hasPasskey && !password ? await stepUpWithPasskey("passkey.add") : await stepUpWithPassword(password,code.trim()||undefined,"passkey.add");
			await addPasskey("Mail app device",grant);
			setHasPasskey(true);setPassword("");setCode("");setStatus("Passkey added. Select Verify fingerprint / screen lock and save to enable app lock.");
		});
	}
	async function save(method:"device"|"password") {
		await run(async()=>{
			const changing=draft.method!==prefs.method || (draft.method==="pin" && !!pin);
			let next={...draft};
			if(changing) {
				if(draft.method==="device" && method!=="device") throw new Error("Verify using an enrolled passkey to enable device lock.");
				if(draft.method==="pin" && pin!==confirm) throw new Error("PINs do not match.");
				await verifyAccount(method,password,code);
				if(draft.method==="pin") next={...next,...await createAppPin(pin)};
				else {delete next.pinSalt;delete next.pinHash;}
				clearAppPinAttempts();
				if(prefs.method==="off" && next.method!=="off") next.privateAlerts=true;
			}
			if(next.privateAlerts !== prefs.privateAlerts) await saveNotificationPrivacy(next.privateAlerts);
			saveAppPreferences(next);onSave(next);setDraft(next);setPin("");setConfirm("");setPassword("");setCode("");setStatus("App settings saved.");
		});
	}
	const changeLock=draft.method!==prefs.method || (draft.method==="pin" && !!pin);
	return <dialog ref={dialog} aria-label="App settings" onCancel={e=>{e.preventDefault();if(!busy)onClose();}} className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-3xl border border-line bg-surface p-5 text-fg shadow-2xl backdrop:bg-black/50">
		<div className="flex items-center justify-between gap-3"><h2 className="text-2xl font-semibold">App settings</h2><button className={button} type="button" disabled={busy} onClick={onClose}>Close</button></div>
		<p className="mt-2 text-sm text-fg-secondary">Installed Mail only. Device lock protects this app view, not the browser session.</p>
		<div className="mt-5 grid gap-4">
			<h3 className="font-semibold">App lock</h3>
			<label className="text-sm font-medium">Unlock method<select className={field} value={draft.method} onChange={e=>setDraft({...draft,method:e.target.value as LockMethod})}><option value="off">Off</option><option value="device">Fingerprint / device screen lock (passkey)</option><option value="password">Account password</option><option value="pin">Custom Mail PIN</option></select></label>
			<label className="text-sm font-medium">Automatically lock<select className={field} value={draft.timeout} onChange={e=>setDraft({...draft,timeout:Number(e.target.value)})}>{[0,1,5,15,30].map(n=><option value={n} key={n}>{n===0?"Immediately on background":n+" minutes"}</option>)}</select></label>
			{draft.method==="device" && <div className="grid gap-2 rounded-xl border border-line p-3"><p className="text-xs text-fg-secondary">{deviceSupport===false?"Built-in device authentication is not reported by this browser. An existing passkey may still work.":deviceSupport===true?"Built-in device authentication is available.":"Checking device authentication availability…"}</p><p className="text-xs text-fg-secondary">{hasPasskey===true?"An account passkey is enrolled.":hasPasskey===false?"No account passkey enrolled. Verify your account and register this device first.":"Checking enrolled passkeys…"}</p><p className="text-xs text-fg-secondary">Your operating system chooses fingerprint, face or screen-lock verification. Mail never receives biometric data.</p><button type="button" disabled={busy || deviceSupport===false || hasPasskey===null} className={button} onClick={()=>void enrollDevice()}>Register device passkey</button></div>}
			{draft.method==="pin" && <div className="grid gap-2"><input aria-label="New Mail PIN" placeholder="New PIN (6–12 digits)" type="password" inputMode="numeric" maxLength={12} autoComplete="new-password" className={field} value={pin} onChange={e=>setPin(e.target.value.replace(/\D/g,""))}/><input aria-label="Confirm Mail PIN" placeholder="Confirm PIN" type="password" inputMode="numeric" maxLength={12} autoComplete="new-password" className={field} value={confirm} onChange={e=>setConfirm(e.target.value.replace(/\D/g,""))}/></div>}
			{(changeLock || draft.method==="device") && <VerifyFields password={password} code={code} setPassword={setPassword} setCode={setCode}/>}
			<label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={draft.privateAlerts} onChange={e=>setDraft({...draft,privateAlerts:e.target.checked})}/>Hide sender and subject in system notifications</label>
			<label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={draft.gestures} onChange={e=>setDraft({...draft,gestures:e.target.checked})}/>Enable email swipe gestures</label>
			<label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={draft.haptics} onChange={e=>setDraft({...draft,haptics:e.target.checked})}/>Haptic feedback (supported devices)</label>
			<div className="rounded-xl border border-line p-3"><h3 className="font-semibold">Performance & data</h3><label className="mt-2 flex items-center gap-3 text-sm"><input type="checkbox" checked={draft.lowData} onChange={e=>setDraft({...draft,lowData:e.target.checked})}/>Low-data mode</label><p className="mt-2 text-xs text-fg-secondary">Reduce speculative email downloads and fallback refresh frequency. Incoming push notifications and manual refresh remain available.</p></div>
			<button type="button" className={primary} disabled={busy || (changeLock && draft.method==="device" && hasPasskey===false)} onClick={()=>void save(changeLock&&draft.method==="device"?"device":"password")}>{busy?"Working…":changeLock&&draft.method==="device"?"Verify fingerprint / screen lock and save":"Save settings"}</button>
			{changeLock && draft.method!=="device" && <button type="button" disabled={busy} className={button} onClick={()=>void save("device")}>Verify with passkey and save</button>}
			{prefs.method!=="off" && <button type="button" disabled={busy} className={button} onClick={onLock}>Lock now</button>}
			<div className="border-t border-line pt-4 grid gap-2"><h3 className="font-semibold">Notifications and diagnostics</h3>
				<button type="button" disabled={busy} className={button} onClick={()=>void run(async()=>{await enablePushNotifications();setStatus("Device registered for notifications.");})}>Enable notifications</button>
				<button type="button" disabled={busy} className={button} onClick={()=>void run(async()=>{await sendTestPushNotification();setStatus("Push provider accepted the test. Check your notification tray.");})}>Send test notification</button>
				<button type="button" disabled={busy} className={button} onClick={()=>void run(async()=>{const p=await getPushState();setStatus("Network: "+(navigator.onLine?"online":"offline")+" · Push: "+(p.subscribed?"registered":p.permission)+" · Server: "+(p.configured?"configured":"unavailable"));})}>Run diagnostics</button>
			</div>
			<div className="border-t border-line pt-4 grid gap-2"><h3 className="font-semibold">App updates</h3><p className="text-xs text-fg-secondary">Check the installed service worker. Save unsent drafts before reloading.</p>
				<button type="button" className={button} disabled={busy} onClick={()=>void run(async()=>{const reg=await navigator.serviceWorker.getRegistration("/");if(!reg)throw new Error("Service worker unavailable.");if(navigator.onLine===false)throw new Error("Reconnect to check for updates.");await reg.update();const changed=await checkAppRelease();setUpdateReady(changed || hasAppUpdate());setStatus(changed || hasAppUpdate()?"New Mail update available. Save unsent drafts before reloading.":"No newer app release detected.");})}>Check for updates</button>
				{updateReady && <button type="button" className={button} onClick={()=>{if(window.confirm("Reload Mail? Save any unsent drafts first."))window.location.reload();}}>Reload Mail</button>}
			</div>
			<div className="border-t border-line pt-4 text-xs text-fg-secondary">Mail by Shah Dhairya · Installed web app · App settings v2</div>
			{status && <p role="status" className="rounded-xl bg-surface-subtle p-3 text-sm text-fg">{status}</p>}
		</div>
	</dialog>;
}
