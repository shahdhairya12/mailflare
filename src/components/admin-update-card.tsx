"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, ChevronDown, CircleX, Database, RefreshCw } from "@/components/icons";
import { useLanguage } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import {
	applyDatabaseMigrations,
	getApplicationUpdateStatus,
	getMigrationStatus,
	saveUpdateSettings,
	triggerApplicationUpdate,
} from "./admin-update-card-utils";
import type { MigrationStatusResponse, UpdateStatusResponse, UpdateWorkflowResponse } from "./admin-update-card-types";

export function AdminUpdateCard() {
	const { t } = useLanguage();
	const [status, setStatus] = useState<UpdateStatusResponse>();
	const [result, setResult] = useState<UpdateWorkflowResponse>();
	const [error, setError] = useState("");
	const [migrationError, setMigrationError] = useState("");
	const [migrationStatus, setMigrationStatus] = useState<MigrationStatusResponse>();
	const [isChecking, setIsChecking] = useState(true);
	const [isCheckingMigrations, setIsCheckingMigrations] = useState(true);
	const [isPending, setIsPending] = useState(false);
	const [isMigrating, setIsMigrating] = useState(false);
	const [revision, setRevision] = useState(0);

	useEffect(() => {
		let isActive = true;

		getApplicationUpdateStatus()
			.then((updateStatus) => {
				if (isActive) setStatus(updateStatus);
			})
			.catch((statusError) => {
				if (isActive) {
					setError(statusError instanceof Error ? statusError.message : t("update.checkFailed"));
				}
			})
			.finally(() => {
				if (isActive) setIsChecking(false);
			});

		getMigrationStatus()
			.then((databaseStatus) => {
				if (isActive) setMigrationStatus(databaseStatus);
			})
			.catch((statusError) => {
				if (isActive) {
					setMigrationError(statusError instanceof Error ? statusError.message : t("update.migrationCheckFailed"));
				}
			})
			.finally(() => {
				if (isActive) setIsCheckingMigrations(false);
			});

		return () => {
			isActive = false;
		};
	}, [revision, t]);

	function refreshStatus() {
		setError("");
		setMigrationError("");
		setIsChecking(true);
		setIsCheckingMigrations(true);
		setStatus(undefined);
		setMigrationStatus(undefined);
		setRevision((current) => current + 1);
	}

	async function handleUpdate() {
		setError("");
		setResult(undefined);
		setIsPending(true);

		try {
			setResult(await triggerApplicationUpdate());
		} catch (updateError) {
			setError(updateError instanceof Error ? updateError.message : t("update.startFailed"));
		} finally {
			setIsPending(false);
		}
	}

	async function handleSettings(values: { autoUpdate?: boolean; channel?: "release" | "commit" }) {
		setError("");
		try {
			await saveUpdateSettings(values);
			setStatus((current) => (current ? { ...current, ...(values.autoUpdate !== undefined && { autoUpdate: values.autoUpdate }), ...(values.channel && { channel: values.channel }) } : current));
			if (values.channel) {
				setIsChecking(true);
				setStatus(await getApplicationUpdateStatus());
			}
		} catch (toggleError) {
			setError(toggleError instanceof Error ? toggleError.message : t("update.autoUpdateFailed"));
		} finally {
			setIsChecking(false);
		}
	}

	async function handleMigrate() {
		setMigrationError("");
		setIsMigrating(true);
		try {
			setMigrationStatus(await applyDatabaseMigrations());
		} catch (migrationFailure) {
			setMigrationError(
				migrationFailure instanceof Error ? migrationFailure.message : t("update.migrateFailed"),
			);
		} finally {
			setIsMigrating(false);
		}
	}

	return (
		<Card className="rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-6">
			<CardHeader className="flex-row flex-wrap items-center gap-4 space-y-0 py-0">
				<div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent-tint text-accent-strong">
					<RefreshCw className="h-5 w-5" />
				</div>
				<div className="min-w-0 flex-1">
					<CardTitle className="text-base">{t("update.title")}</CardTitle>
					<p className="mt-1 text-sm text-fg-muted">
						{t("update.description")}
					</p>
				</div>
				<Button type="button" variant="outline" size="sm" disabled={isChecking || isCheckingMigrations || isPending || isMigrating} onClick={refreshStatus}><RefreshCw className={`h-4 w-4 ${isChecking || isCheckingMigrations ? "animate-spin" : ""}`} />Refresh status</Button>
			</CardHeader>
			<CardContent className="space-y-5 pt-5">
				{isChecking && <Skeleton className="h-20 w-full rounded-2xl" />}

				{!isChecking && status?.managedDeployment && (
					<section className="space-y-4 rounded-2xl border border-line bg-surface-subtle p-4 sm:p-5" aria-label="Managed application deployment">
						<div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-semibold text-fg">Git-managed deployment</h3><p className="mt-1 text-sm text-fg-muted">Cloudflare deploys your customized repository when changes are pushed to main.</p></div><span className={`rounded-full px-3 py-1 text-xs font-semibold ${status.deploymentState === "current" ? "bg-success-tint text-success" : "bg-surface-muted text-fg-muted"}`}>{status.deploymentState === "current" ? "Latest commit deployed" : status.deploymentState === "different" ? "Different commit deployed" : "Status unavailable"}</span></div>
						<div className="grid gap-3 sm:grid-cols-3">{[["Installed version", status.currentVersion], ["Deployed commit", status.deployedCommit?.slice(0,7)], ["Latest main commit", status.latestCommit?.slice(0,7)]].map(([label,value])=><div key={label} className="min-w-0 rounded-xl border border-line bg-surface p-3"><p className="text-xs text-fg-muted">{label}</p><p className="mt-1 break-all text-lg font-semibold text-fg">{value || "Unavailable"}</p></div>)}</div>
						{status.statusMessage && <p role="status" className="text-sm text-fg-muted">{status.statusMessage}</p>}
						<p className="text-xs text-fg-muted">Upstream replacement and automatic upstream code updates are disabled to preserve your customizations. Database migration checks remain available below.</p>
						<div className="flex flex-wrap gap-2"><Button asChild size="sm" variant="outline"><a href="https://github.com/shahdhairya12/mailflare/commits/main/" target="_blank" rel="noreferrer">View source history</a></Button><Button asChild size="sm" variant="outline"><a href="https://dash.cloudflare.com/" target="_blank" rel="noreferrer">Cloudflare deployments</a></Button></div>
					</section>
				)}

				{!isChecking && status && !status.managedDeployment && (!status.configuration?.length || !status.configured) && (
					<p className="text-sm text-fg-muted">
						{status.configuration?.length ? t("update.completeConfig") : t("update.selfHosted")}
					</p>
				)}

				{!isChecking && !status?.managedDeployment && !!status?.configuration?.length && (
					<ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line">
						{status.configuration.map((item) => (
							<li key={item.name} className="flex items-center gap-3 px-4 py-3 text-sm">
								{item.configured ? (
									<CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
								) : (
									<CircleX className="h-4 w-4 shrink-0 text-danger-strong" />
								)}
								<code className="text-xs font-medium text-fg">{item.name}</code>
								<span className={`ml-auto text-xs font-medium ${item.configured ? "text-success" : "text-danger-strong"}`}>
									{item.configured ? t("update.configured") : t("update.missing")}
								</span>
							</li>
						))}
						<li className="flex items-center gap-3 px-4 py-3 text-sm">
							<div className="min-w-0">
								<p className="text-fg">{t("update.autoUpdate")}</p>
								<p className="text-xs text-fg-muted">{t("update.autoUpdateHint")}</p>
							</div>
							<Switch
								className="ml-auto origin-right scale-75"
								checked={!!status.autoUpdate}
								onCheckedChange={(enabled) => handleSettings({ autoUpdate: enabled })}
								aria-label={t("update.autoUpdate")}
							/>
						</li>
						<li className="flex items-center gap-3 px-4 py-3 text-sm">
							<label htmlFor="update-channel" className="text-fg">{t("update.channel")}</label>
							<span className="relative ml-auto inline-flex items-center">
								<select
									id="update-channel"
									value={status.channel ?? "release"}
									onChange={(event) => handleSettings({ channel: event.target.value as "release" | "commit" })}
									className="cursor-pointer appearance-none bg-transparent p-0 pr-5 text-right text-sm text-fg-body focus:outline-none"
								>
									<option value="release">{t("update.channelRelease")}</option>
									<option value="commit">{t("update.channelCommit")}</option>
								</select>
								<ChevronDown className="pointer-events-none absolute right-0 h-4 w-4 text-fg-muted" />
							</span>
						</li>
					</ul>
				)}

				{!isChecking && !status?.managedDeployment && status?.configured && (
					<div className="divide-y divide-line overflow-hidden rounded-2xl border border-line">
						<div className="flex items-center gap-3 px-4 py-4">
							{status.available ? (
								<RefreshCw className={`h-4 w-4 shrink-0 text-accent-strong ${isPending ? "animate-spin" : ""}`} />
							) : (
								<CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
							)}
							<p className="min-w-0 text-sm text-fg-body">
								{status.available && status.channel === "commit"
									? t("update.availableCommits", { count: status.commitsBehind ?? 0, target: status.targetVersion })
									: status.available
									? t("update.available", { target: status.targetVersion, current: status.currentVersion })
									: t("update.upToDate", { current: status.currentVersion })}
							</p>
							{status.available && (
								<button
									type="button"
									onClick={handleUpdate}
									disabled={isPending}
									className="ml-auto shrink-0 text-sm font-medium text-accent-strong hover:underline disabled:pointer-events-none disabled:opacity-50"
								>
									{isPending ? t("update.starting") : t("update.updateButton")}
								</button>
							)}
						</div>
					</div>
				)}

				{(isCheckingMigrations || migrationStatus) && (
					<div className="divide-y divide-line overflow-hidden rounded-2xl border border-line">
						{isCheckingMigrations && (
							<div className="flex items-center gap-3 px-4 py-4">
								<Skeleton className="h-4 w-4 rounded-full" />
								<Skeleton className="h-4 w-44" />
							</div>
						)}

						{!isCheckingMigrations && !!migrationStatus?.pending.length && !migrationStatus.unknown.length && (
							<div className="flex items-center gap-3 px-4 py-4">
								<Database className={`h-4 w-4 shrink-0 text-warning ${isMigrating ? "animate-pulse" : ""}`} />
								<p className="text-sm text-fg-body">
									{t("update.pendingMigrations", { count: migrationStatus.pending.length })}
								</p>
								<button
									type="button"
									onClick={handleMigrate}
									disabled={isMigrating}
									className="ml-auto shrink-0 text-sm font-medium text-accent-strong hover:underline disabled:pointer-events-none disabled:opacity-50"
								>
									{isMigrating ? t("update.updatingDatabase") : t("update.updateDatabase")}
								</button>
							</div>
						)}

						{!isCheckingMigrations && !!migrationStatus?.unknown.length && (
							<div className="flex items-center gap-3 px-4 py-4 text-sm text-danger-strong">
								<CircleX className="h-4 w-4 shrink-0" />
								{t("update.deployMatching")}
							</div>
						)}

						{!isCheckingMigrations && migrationStatus?.ready && (
							<div className="flex items-center gap-3 px-4 py-4">
								<CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
								<p className="text-sm text-fg-body">{t("update.databaseUpToDate")}</p>
							</div>
						)}
					</div>
				)}

				{result?.ok && (
					<p className="text-sm text-success">
						{t("update.started", { repo: result.repository, ref: result.ref })}{" "}
						{result.runUrl && (
							<a className="font-medium underline" href={result.runUrl} target="_blank" rel="noreferrer">
								{t("update.viewWorkflow")}
								<span className="sr-only"> ({t("common.opensInNewTab")})</span>
							</a>
						)}
					</p>
				)}
				{error && migrationError && error === migrationError ? (
					<div role="alert" className="rounded-xl border border-danger-line bg-danger-tint p-4 text-sm text-danger-strong"><p className="font-semibold">Update and database status unavailable</p><p className="mt-1">{error}</p></div>
				) : <>
					{error && <div role="alert" className="rounded-xl border border-danger-line bg-danger-tint p-4 text-sm text-danger-strong"><p className="font-semibold">Application update</p><p className="mt-1">{error}</p></div>}
					{migrationError && <div role="alert" className="rounded-xl border border-danger-line bg-danger-tint p-4 text-sm text-danger-strong"><p className="font-semibold">Database migrations</p><p className="mt-1">{migrationError}</p></div>}
				</>}
			</CardContent>
		</Card>
	);
}
