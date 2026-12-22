"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { RotateCw } from "@/components/icons";
import { useLanguage } from "@/components/language-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { WebhookDelivery } from "./types";
import {
	DELIVERY_STATUS_LABELS,
	fetchDeliveries,
	formatDuration,
	formatTimestamp,
	isRetryable,
	retryDelivery,
} from "./utils";

const STATUS_STYLES: Record<WebhookDelivery["status"], string> = {
	delivered: "bg-success-tint text-success",
	failed: "bg-danger-tint text-danger-strong",
	exhausted: "bg-danger-tint text-danger-strong",
	retrying: "bg-warning-tint0/10 text-warning",
	pending: "bg-surface-strong text-fg-body",
};

export function WebhookDeliveries({ webhookId }: { webhookId: string }) {
	const { t } = useLanguage();
	const qc = useQueryClient();
	const deliveries = useQuery({
		queryKey: ["webhook-deliveries", webhookId],
		queryFn: () => fetchDeliveries(webhookId),
		// Retries land asynchronously from the queue, so keep the table fresh while it is open.
		refetchInterval: 15_000,
	});

	const retry = useMutation({
		mutationFn: (deliveryId: string) => retryDelivery(webhookId, deliveryId),
		onSuccess: () => {
			qc.invalidateQueries({ queryKey: ["webhook-deliveries", webhookId] });
			qc.invalidateQueries({ queryKey: ["webhooks"] });
		},
	});

	if (deliveries.isLoading) {
		return <p className="text-sm text-fg-muted">{t("webhooks.loadingDeliveries")}</p>;
	}

	if (deliveries.isError && !deliveries.data) {
		return <p role="alert" className="text-sm text-danger-strong">{deliveries.error.message}</p>;
	}

	if (!deliveries.data?.length) {
		return <p className="text-sm text-fg-muted">{t("webhooks.noDeliveries")}</p>;
	}

	return (
		<div className="space-y-2"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-medium text-fg">Delivery history <span className="text-xs font-normal text-fg-muted">· Refreshes every 15 seconds</span></p><Button variant="outline" size="sm" disabled={deliveries.isFetching} onClick={()=>void deliveries.refetch()}><RotateCw className="h-3 w-3"/>Refresh</Button></div>{retry.isError&&<p role="alert" className="text-sm text-danger-strong">{retry.error.message}</p>}{deliveries.isError&&<p role="alert" className="text-sm text-warning">Unable to refresh delivery history.</p>}<div role="region" tabIndex={0} aria-label={t("webhooks.stat.deliveries")} className="overflow-x-auto rounded-xl border border-line">
			<table className="w-full min-w-[820px] text-left text-sm">
				<thead className="bg-surface-subtle text-xs uppercase tracking-wide text-fg-muted">
					<tr>
						<th scope="col" className="px-3 py-2 font-medium">{t("webhooks.col.event")}</th>
						<th scope="col" className="px-3 py-2 font-medium">{t("webhooks.col.status")}</th>
						<th scope="col" className="px-3 py-2 font-medium">{t("webhooks.col.attempts")}</th>
						<th scope="col" className="px-3 py-2 font-medium">{t("webhooks.col.response")}</th>
						<th scope="col" className="px-3 py-2 font-medium">{t("webhooks.col.lastAttempt")}</th>
						<th scope="col" className="px-3 py-2 font-medium">{t("webhooks.col.nextRetry")}</th>
						<th scope="col" className="px-3 py-2 font-medium" />
					</tr>
				</thead>
				<tbody>
					{deliveries.data.map((delivery) => (
						<tr key={delivery.id} className="border-t border-line align-top">
							<td className="px-3 py-2">
								<span className="block">{delivery.eventType}</span>
								<span className="block text-xs text-fg-muted">
									{formatTimestamp(delivery.createdAt)}
								</span>
							</td>
							<td className="px-3 py-2">
								<Badge className={STATUS_STYLES[delivery.status]}>
									{DELIVERY_STATUS_LABELS[delivery.status] ? t(DELIVERY_STATUS_LABELS[delivery.status]) : delivery.status}
								</Badge>
							</td>
							<td className="px-3 py-2 whitespace-nowrap">
								{/* Manual retries can push attempts past the configured max, so never show "3 / 2". */}
								{delivery.attempts} / {Math.max(delivery.maxAttempts, delivery.attempts)}
							</td>
							<td className="px-3 py-2">
								<span className="block whitespace-nowrap">
									{delivery.responseStatus ?? "—"}
									{delivery.durationMs !== null && (
										// An explicit separator: "200" next to "6ms" otherwise reads as "2006ms".
										<span className="ml-1 text-xs text-fg-muted">
											· {formatDuration(delivery.durationMs)}
										</span>
									)}
								</span>
								{delivery.error && (
									<span className="mt-1 block max-w-xs truncate text-xs text-danger-strong" title={delivery.error}>
										{delivery.error}
									</span>
								)}
							</td>
							<td className="px-3 py-2 whitespace-nowrap text-fg-muted">
								{formatTimestamp(delivery.lastAttemptAt)}
							</td>
							<td className="px-3 py-2 whitespace-nowrap text-fg-muted">
								{formatTimestamp(delivery.nextRetryAt)}
							</td>
							<td className="px-3 py-2">
								{isRetryable(delivery) && (
									<Button
										variant="outline"
										size="sm"
										disabled={retry.isPending}
										onClick={() => retry.mutate(delivery.id)}
									>
										<RotateCw className="h-3 w-3" /> {t("webhooks.retry")}
									</Button>
								)}
							</td>
						</tr>
					))}
				</tbody>
			</table>
		</div></div>
	);
}
