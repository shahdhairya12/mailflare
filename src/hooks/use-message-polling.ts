import { useCallback, useEffect, useState } from "react";
import { APP_PREF_EVENT, isInstalledApp, isLowDataMode } from "@/lib/pwa/app-preferences";
import {
	AUTH_SESSION_CHANGED_EVENT,
	getClientSessionToken,
} from "@/lib/auth/client";
import type {
	MessageRealtimeState,
	NewMessageEvent,
	RealtimeChannelMessage,
} from "./message-realtime-types";
import {
	getRealtimeWebSocketUrl,
	getReconnectDelay,
	parseNewMessageEvent,
	REALTIME_FALLBACK_INTERVAL_MS,
	REALTIME_HEARTBEAT_INTERVAL_MS,
	REALTIME_POLL_INTERVAL_MS,
	isRealtimeSocketAvailable,
	countsDeltaForNewMessage,
	showBrowserNewMessageNotification,
} from "./message-realtime-utils";

export function useMessagePolling(): MessageRealtimeState {
	const [notification, setNotification] = useState<NewMessageEvent | null>(null);
	const dismissNotification = useCallback(() => setNotification(null), []);

	useEffect(() => {
		let socket: WebSocket | null = null;
		let channel: BroadcastChannel | null = null;
		let lockAbort: AbortController | null = null;
		let releaseLeader: (() => void) | null = null;
		let reconnectTimer: number | null = null;
		let heartbeatTimer: number | null = null;
		let fallbackTimer: number | null = null;
		let reconnectAttempt = 0;
		let revision: string | null = null;
		let connected = false;
		let hadConnection = false;
		let lastForegroundRefreshAt = 0;
		let leader = false;
		let sessionToken = getClientSessionToken();
		let stopped = false;
		let leadershipGeneration = 0;
		let online = navigator.onLine !== false;

		function dispatchMessagesChanged(detail?: Record<string, unknown>) {
			window.dispatchEvent(new CustomEvent("mailflare:messages-changed", { detail: { ...detail, realtime: true } }));
		}

		function clearConnectionTimers() {
			if (reconnectTimer) window.clearTimeout(reconnectTimer);
			if (heartbeatTimer) window.clearInterval(heartbeatTimer);
			reconnectTimer = null;
			heartbeatTimer = null;
		}

		function stopFallbackRefresh() {
			if (fallbackTimer !== null) window.clearInterval(fallbackTimer);
			fallbackTimer = null;
		}

		function startFallbackRefresh() {
			if (fallbackTimer !== null || stopped || connected || !online || !getClientSessionToken() || document.visibilityState !== "visible") return;
			const interval = isRealtimeSocketAvailable() ? REALTIME_FALLBACK_INTERVAL_MS : REALTIME_POLL_INTERVAL_MS;
			fallbackTimer = window.setInterval(() => {
				if (!connected && online && document.visibilityState === "visible" && getClientSessionToken()) dispatchMessagesChanged();
			}, isLowDataMode() ? Math.max(interval, 120_000) : interval);
		}

		function setConnected(value: boolean) {
			connected = value;
			if (value) {
				stopFallbackRefresh();
			} else {
				startFallbackRefresh();
			}
			if (leader) channel?.postMessage({ type: "status", connected: value } satisfies RealtimeChannelMessage);
		}

		function handleNotification(payload: string, fromSocket: boolean) {
			try {
				const parsed = JSON.parse(payload) as { type?: string; revision?: string; changed?: boolean; draftId?: string; mailboxId?: string };
				if (parsed.type === "revision" && typeof parsed.revision === "string") {
					revision = parsed.revision;
					if (parsed.changed) {
						dispatchMessagesChanged();
						if (fromSocket) channel?.postMessage({ type: "refresh" } satisfies RealtimeChannelMessage);
					}
					return;
				}
				if (parsed.type === "agent_draft" && parsed.draftId && parsed.mailboxId) {
					window.dispatchEvent(new CustomEvent("mailflare:agent-draft", { detail: parsed }));
					dispatchMessagesChanged();
					if (fromSocket) channel?.postMessage({ type: "notification", payload } satisfies RealtimeChannelMessage);
					return;
				}
			} catch { return; }
			const event = parseNewMessageEvent(payload);
			if (!event) return;
			const countsDelta = countsDeltaForNewMessage(event);
			if (countsDelta) window.dispatchEvent(new CustomEvent("mailflare:message-counts-delta", { detail: countsDelta }));
			dispatchMessagesChanged();
			setNotification(event);
			if (fromSocket) {
				void showBrowserNewMessageNotification(event);
				channel?.postMessage({ type: "notification", payload } satisfies RealtimeChannelMessage);
			}
		}

		function sendHeartbeat() {
			if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: "ping", revision }));
		}

		function scheduleReconnect() {
			setConnected(false);
			if (stopped || !leader || !online || !getClientSessionToken() || reconnectTimer !== null) return;
			const delay = getReconnectDelay(reconnectAttempt);
			reconnectAttempt += 1;
			reconnectTimer = window.setTimeout(() => { reconnectTimer = null; connect(); }, delay);
		}

		function connect() {
			if (stopped || !leader || !online || !getClientSessionToken()) return;
			if (socket && (socket.readyState === WebSocket.CONNECTING || socket.readyState === WebSocket.OPEN)) return;
			clearConnectionTimers();
			let current: WebSocket;
			try { current = new WebSocket(getRealtimeWebSocketUrl()); } catch { scheduleReconnect(); return; }
			socket = current;
			current.onopen = () => {
				if (socket !== current || stopped || !online) { current.close(); return; }
				reconnectAttempt = 0;
				revision = null;
				const reconnected = hadConnection;
				hadConnection = true;
				setConnected(true);
				if (reconnected) dispatchMessagesChanged();
				sendHeartbeat();
				heartbeatTimer = window.setInterval(sendHeartbeat, REALTIME_HEARTBEAT_INTERVAL_MS);
			};
			current.onmessage = (message) => {
				if (socket !== current || stopped || message.data === "pong" || typeof message.data !== "string") return;
				handleNotification(message.data, true);
			};
			current.onerror = () => current.close();
			current.onclose = () => {
				if (socket !== current) return;
				socket = null;
				clearConnectionTimers();
				scheduleReconnect();
			};
		}

		function requestLeadership() {
			if (stopped || !online || leader || lockAbort || !getClientSessionToken() || !isRealtimeSocketAvailable()) return;
			if (!channel || !navigator.locks) {
				leader = true;
				connect();
				return;
			}
			const generation = ++leadershipGeneration;
			const abort = new AbortController();
			lockAbort = abort;
			void navigator.locks.request("mailflare:realtime", { signal: abort.signal }, async () => {
				if (stopped || generation !== leadershipGeneration || !online || !getClientSessionToken()) return;
				await new Promise<void>((resolve) => {
					releaseLeader = resolve;
					leader = true;
					connect();
				});
				if (generation === leadershipGeneration) { leader = false; releaseLeader = null; }
			}).catch(() => {}).finally(() => { if (lockAbort === abort) lockAbort = null; });
		}

		function restartForSessionChange() {
			sessionToken = getClientSessionToken();
			leadershipGeneration += 1;
			if (socket) {
				socket.onclose = null;
				socket.close(1000, "Session changed");
				socket = null;
			}
			clearConnectionTimers();
			setConnected(false);
			if (!sessionToken) stopFallbackRefresh();
			lockAbort?.abort();
			lockAbort = null;
			releaseLeader?.();
			releaseLeader = null;
			leader = false;
			reconnectAttempt = 0;
			revision = null;
			hadConnection = false;
			setNotification(null);
			requestLeadership();
		}

		function onChannelMessage(event: MessageEvent<RealtimeChannelMessage>) {
			const message = event.data;
			if (message?.type === "status_request" && leader) {
				channel?.postMessage({ type: "status", connected } satisfies RealtimeChannelMessage);
			} else if (message?.type === "status" && !leader) {
				const wasConnected = connected;
				setConnected(message.connected);
				if (message.connected && !wasConnected) dispatchMessagesChanged();
			} else if (message?.type === "notification" && !leader) {
				handleNotification(message.payload, false);
			} else if (message?.type === "refresh") {
				dispatchMessagesChanged(message.detail);
			}
		}

		function onLocalMessagesChanged(event: Event) {
			const detail = (event as CustomEvent<Record<string, unknown> | undefined>).detail;
			// Optimistic facts belong to this tab until the server commits them.
			if (detail?.realtime || detail?.localOnly) return;
			channel?.postMessage({ type: "refresh", detail } satisfies RealtimeChannelMessage);
		}

		function refreshOnForeground(force: boolean) {
			if (!online || !getClientSessionToken() || document.visibilityState !== "visible") return;
			const now = Date.now();
			if (connected && !force) return;
			if (now - lastForegroundRefreshAt < 1_000) return;
			lastForegroundRefreshAt = now;
			dispatchMessagesChanged();
		}

		function onVisibilityChange() {
			if (document.visibilityState !== "visible") { stopFallbackRefresh(); return; }
			if (!online) return;
			if (!connected) startFallbackRefresh();
			// The live socket already receives revisions; low-data mode avoids a redundant refresh.
			refreshOnForeground(!isLowDataMode());
			if (leader && !socket && reconnectTimer === null) connect();
			else if (!leader && !lockAbort) requestLeadership();
		}

		function onOffline() {
			online = false;
			clearConnectionTimers();
			stopFallbackRefresh();
			if (socket) {
				const current = socket;
				socket = null;
				current.onclose = null;
				current.close(1000, "Network offline");
			}
			setConnected(false);
			if (!leader && lockAbort) { leadershipGeneration += 1; lockAbort.abort(); lockAbort = null; }
		}

		function onOnline() {
			online = true;
			reconnectAttempt = 0;
			startFallbackRefresh();
			refreshOnForeground(true);
			if (leader) connect();
			else requestLeadership();
		}

		function onPreferencesChanged() {
			if (!isInstalledApp()) return;
			stopFallbackRefresh();
			startFallbackRefresh();
		}

		function onFocus() {
			refreshOnForeground(false);
		}

		function onStorageChange() {
			if (sessionToken !== getClientSessionToken()) restartForSessionChange();
		}

		if (typeof BroadcastChannel !== "undefined") {
			channel = new BroadcastChannel("mailflare:realtime");
			channel.onmessage = onChannelMessage;
			channel.postMessage({ type: "status_request" } satisfies RealtimeChannelMessage);
		}
		window.addEventListener(AUTH_SESSION_CHANGED_EVENT, restartForSessionChange);
		window.addEventListener("storage", onStorageChange);
		window.addEventListener("mailflare:messages-changed", onLocalMessagesChanged);
		document.addEventListener("visibilitychange", onVisibilityChange);
		window.addEventListener("focus", onFocus);
		window.addEventListener("offline", onOffline);
		window.addEventListener("online", onOnline);
		window.addEventListener(APP_PREF_EVENT, onPreferencesChanged);
		startFallbackRefresh();
		requestLeadership();

		return () => {
			stopped = true;
			window.removeEventListener(AUTH_SESSION_CHANGED_EVENT, restartForSessionChange);
			window.removeEventListener("storage", onStorageChange);
			window.removeEventListener("mailflare:messages-changed", onLocalMessagesChanged);
			document.removeEventListener("visibilitychange", onVisibilityChange);
			window.removeEventListener("focus", onFocus);
			window.removeEventListener("offline", onOffline);
			window.removeEventListener("online", onOnline);
			window.removeEventListener(APP_PREF_EVENT, onPreferencesChanged);
			if (leader) channel?.postMessage({ type: "status", connected: false } satisfies RealtimeChannelMessage);
			lockAbort?.abort();
			releaseLeader?.();
			clearConnectionTimers();
			stopFallbackRefresh();
			channel?.close();
			if (socket) {
				socket.onclose = null;
				socket.close(1000, "Client closed");
			}
		};
	}, []);

	useEffect(() => {
		if (!notification) return;
		const timer = window.setTimeout(() => setNotification(null), 8_000);
		return () => window.clearTimeout(timer);
	}, [notification]);

	return { notification, dismissNotification };
}
