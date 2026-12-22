import { authFetch } from "@/lib/auth/client";
import type { MigrationStatusResponse, UpdateStatusResponse, UpdateWorkflowResponse } from "./admin-update-card-types";

function requestFailure(response: Response, message: string): Error {
	if (response.status === 401) return new Error("Your session could not be verified. Sign in again, then retry.");
	if (response.status === 403) return new Error(message === "Unauthorized" || message === "Forbidden" ? "Only the primary administrator can perform this operation." : message);
	return new Error(message);
}

export async function getApplicationUpdateStatus(): Promise<UpdateStatusResponse> {
	const response = await authFetch("/api/admin/update", { redirectOnUnauthorized: false, cache: "no-store" });
	const data = (await response.json()) as UpdateStatusResponse;

	if (!response.ok) {
		throw requestFailure(response, data.error ?? "Could not check for updates");
	}

	return data;
}

export async function triggerApplicationUpdate(): Promise<UpdateWorkflowResponse> {
	const response = await authFetch("/api/admin/update", { redirectOnUnauthorized: false, method: "POST" });
	const data = (await response.json()) as UpdateWorkflowResponse;

	if (!response.ok) {
		throw requestFailure(response, data.error ?? "Could not start the update");
	}

	return data;
}

export async function getMigrationStatus(): Promise<MigrationStatusResponse> {
	const response = await authFetch("/api/admin/migrations", { redirectOnUnauthorized: false, cache: "no-store" });
	const data = (await response.json()) as MigrationStatusResponse;
	if (!response.ok) throw requestFailure(response, data.error ?? "Could not check database migrations");
	return data;
}

export async function applyDatabaseMigrations(): Promise<MigrationStatusResponse> {
	const response = await authFetch("/api/admin/migrations", { redirectOnUnauthorized: false, method: "POST" });
	const data = (await response.json()) as MigrationStatusResponse;
	if (!response.ok) throw requestFailure(response, data.error ?? "Could not apply database migrations");
	return data;
}

export async function saveUpdateSettings(values: { autoUpdate?: boolean; channel?: "release" | "commit" }): Promise<void> {
	const response = await authFetch("/api/admin/update", { redirectOnUnauthorized: false,
		method: "PATCH",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(values),
	});
	if (!response.ok) {
		const data = (await response.json().catch(() => ({}))) as { error?: string };
		throw requestFailure(response, data.error ?? "Could not save the update settings");
	}
}
