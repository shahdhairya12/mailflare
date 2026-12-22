"use client";
import Link from "next/link";
import {useSecurityStatus,refreshSecurityStatus} from "./security-status-store";
import {Button} from "@/components/ui/button";
export function SecurityOverview(){
 const {status,error,loading}=useSecurityStatus();
 const items=status&&!error?[{title:"Passkeys",value:String(status.passkeys.length),hint:status.passkeys.length?"Registered":"Add a passkey",href:"#passkeys"},{title:"Two-step verification",value:status.passwordSet?(status.requireSecondFactor?"Required":"Optional"):"Passwordless",hint:"Review sign-in methods",href:"#two-step"},{title:"Recovery codes",value:String(status.recoveryCodesLeft),hint:status.recoveryCodesLeft?"Unused codes":"Review recovery options",href:"#two-step"}]:[];
 return <section className="space-y-3 rounded-2xl border border-line bg-surface p-4 sm:p-6"><div className="flex items-center justify-between gap-2"><div><h2 className="text-lg font-semibold text-fg">Security overview</h2><p className="text-sm text-fg-muted">Current account protections</p></div><Button type="button" size="sm" variant="outline" disabled={loading} onClick={()=>void refreshSecurityStatus(true)}>Refresh</Button></div>
 {error?<p role="alert" className="text-sm text-danger-strong">Security status could not be loaded.</p>:!status?<p role="status" className="text-sm text-fg-muted">Loading security status…</p>:<div className="grid gap-2 sm:grid-cols-3">{items.map(item=><a key={item.title} href={item.href} className="rounded-xl border border-line bg-surface-subtle p-3 hover:bg-surface-muted"><p className="text-xs text-fg-muted">{item.title}</p><p className="mt-1 text-xl font-semibold text-fg">{item.value}</p><p className="mt-2 text-xs text-accent-strong">{item.hint}</p></a>)}</div>}
 <div className="flex flex-wrap gap-2"><a href="#browser-sessions" className="rounded-lg border border-line px-3 py-2 text-sm text-fg">Browser sessions</a><Link href="/settings/app-passwords" className="rounded-lg border border-line px-3 py-2 text-sm text-fg">App passwords</Link></div></section>;
}
