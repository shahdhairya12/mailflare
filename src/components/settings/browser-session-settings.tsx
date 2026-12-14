"use client";
import {useEffect,useState} from "react";
import {authFetch,AUTH_SESSION_CHANGED_EVENT} from "@/lib/auth/client";
import {formatUserDate} from "@/lib/time/utils";
import {Button} from "@/components/ui/button";
import {confirmDestructive} from "@/components/ui/confirm-dialog";
type BrowserSession={id:string;createdAt:string;expiresAt:string;current:boolean};
export function BrowserSessionSettings(){
 const [rows,setRows]=useState<BrowserSession[]|null>(null);
 const [failed,setFailed]=useState(false);
 const [busy,setBusy]=useState(false);
 const [revision,setRevision]=useState(0);
 useEffect(()=>{
  let active=true;
  void authFetch("/api/settings/sessions",{cache:"no-store"}).then(async res=>{if(!res.ok)throw Error("sessions");return await res.json() as {sessions:BrowserSession[]};}).then(data=>{if(active){setRows(data.sessions);setFailed(false);}}).catch(()=>{if(active){setRows(null);setFailed(true);}});
  function reset(){setRows(null);setRevision(n=>n+1);}
  window.addEventListener(AUTH_SESSION_CHANGED_EVENT,reset);
  return()=>{active=false;window.removeEventListener(AUTH_SESSION_CHANGED_EVENT,reset);};
 },[revision]);
 async function revoke(id:string){
  if(!await confirmDestructive("Sign out the selected browser session(s)?"))return;
  setBusy(true);
  try{const res=await authFetch("/api/settings/sessions?id="+encodeURIComponent(id),{method:"DELETE"});if(!res.ok)throw Error("revoke");setRevision(n=>n+1);}catch{setFailed(true);}finally{setBusy(false);}
 }
 return <section id="browser-sessions" className="space-y-4 rounded-2xl border border-line bg-surface p-4 sm:p-6">
 <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-lg font-semibold text-fg">Browser sessions</h2><p className="mt-1 text-sm text-fg-muted">Review active sign-ins and revoke other sessions. Up to 100 recent active sessions are shown.</p></div><Button type="button" size="sm" variant="outline" disabled={busy} onClick={()=>setRevision(n=>n+1)}>Refresh</Button></div>
 {failed&&<p role="alert" className="text-sm text-danger-strong">Unable to update sessions. Retry using Refresh.</p>}
 {rows===null&&!failed&&<p role="status" className="text-sm text-fg-muted">Loading sessions…</p>}
 {rows?.map(row=><div key={row.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface-subtle p-3"><div className="min-w-0 flex-1"><p className="text-sm font-semibold text-fg">{row.current?"Current browser session":"Browser session"}</p><p className="text-xs text-fg-muted">Signed in {formatUserDate(row.createdAt,{dateStyle:"medium",timeStyle:"short"})}</p><p className="text-xs text-fg-muted">Expires {formatUserDate(row.expiresAt,{dateStyle:"medium"})}</p></div>{!row.current&&<Button type="button" size="sm" variant="outline" disabled={busy} onClick={()=>void revoke(row.id)}>Sign out</Button>}</div>)}
 {rows?.some(row=>!row.current)&&<Button type="button" variant="outline" disabled={busy} onClick={()=>void revoke("all-other")}>Sign out all other browser sessions</Button>}
 </section>;
}
