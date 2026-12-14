import type { Webhook } from "@/app/(admin)/webhooks/types";
import type { DomainRule } from "@/components/settings/domain-routing/types";
import type { DmarcSeriesDay, TlsStats } from "@/app/(admin)/deliverability/types";
export function webhookOverview(hooks: Webhook[]) {
 return hooks.reduce((a,h)=>({total:a.total+1,enabled:a.enabled+Number(h.enabled),delivered:a.delivered+h.stats.delivered,failing:a.failing+h.stats.failing,pending:a.pending+h.stats.pending}),{total:0,enabled:0,delivered:0,failing:0,pending:0});
}
export type WebhookFilter="all"|"enabled"|"disabled"|"failed";
export function filterWebhooks(hooks: Webhook[], query:string, filter:WebhookFilter) {
 const q=query.trim().toLowerCase();
 return hooks.filter(h=>(!q||[h.url,h.description??"",...h.events].some(v=>v.toLowerCase().includes(q)))&&(filter==="all"||(filter==="enabled"&&h.enabled)||(filter==="disabled"&&!h.enabled)||(filter==="failed"&&h.stats.failing>0)));
}
export function routingOverview(rules:DomainRule[]) {
 return {total:rules.length,enabled:rules.filter(r=>r.enabled).length,blocked:rules.filter(r=>r.action==="reject").length,forwarding:rules.filter(r=>r.action==="forward").length};
}
export function dmarcOverview(series:DmarcSeriesDay[]) {
 return series.reduce((a,d)=>({total:a.total+d.pass+d.failDelivered+d.quarantined+d.rejected,pass:a.pass+d.pass,quarantined:a.quarantined+d.quarantined,rejected:a.rejected+d.rejected,failedDelivered:a.failedDelivered+d.failDelivered}),{total:0,pass:0,quarantined:0,rejected:0,failedDelivered:0});
}
export function tlsOverview(series:TlsStats["series"]) {
 return series.reduce((a,d)=>({total:a.total+d.success+d.failure,success:a.success+d.success,failure:a.failure+d.failure}),{total:0,success:0,failure:0});
}
