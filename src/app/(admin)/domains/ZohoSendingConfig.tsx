"use client";

import { useEffect,useState } from "react";
import { useCurrentUser } from "@/hooks/use-current-user";
import { requestJson } from "./api";

type Mailbox={id:string;disabled?:boolean;senderAddresses?:string[]};
type Status={configured:boolean;region:string|null;validatedAt:number|null;encryptionReady:boolean};
const field="w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-fg";
const button="rounded-xl border border-line bg-surface px-4 py-2 text-sm font-semibold text-fg disabled:opacity-50";
export default function ZohoSendingConfig({hostname,onStatus}:{hostname:string;onStatus:(ready:boolean|null)=>void}) {
  const user=useCurrentUser();
  const [mailboxes,setMailboxes]=useState<Mailbox[]>([]);
  const [selected,setSelected]=useState("");
  const [region,setRegion]=useState("in");
  const [token,setToken]=useState("");
  const [status,setStatus]=useState<Status|null>(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [success,setSuccess]=useState("");
  const options=mailboxes.filter(m=>!m.disabled).flatMap(m=>(m.senderAddresses??[]).filter(address=>address.toLowerCase().endsWith("@"+hostname.toLowerCase())).map(from=>({mailboxId:m.id,from})));
  useEffect(()=>{let live=true;void requestJson<{mailboxes:Mailbox[]}>("/api/mailboxes","GET").then(data=>{if(live)setMailboxes(data.mailboxes)}).catch(e=>{if(live)setError(e.message)});return()=>{live=false}},[]);
  useEffect(()=>{
    const first=options.find(item=>item.mailboxId+"|"+item.from===selected);
    if(first||!options.length)return;
    setSelected(options[0].mailboxId+"|"+options[0].from);
  },[options.map(x=>x.mailboxId+"|"+x.from).join(";"),selected]);
  useEffect(()=>{
    if(!selected)return;
    let live=true;
    setStatus(null);setError("");setSuccess("");
    const [mailboxId,from]=selected.split("|");
    void requestJson<Status>("/api/admin/zoho-campaign?"+new URLSearchParams({mailboxId,from}),"GET").then(data=>{if(live){setStatus(data);setRegion(data.region??"in");onStatus(data.configured)}}).catch(error=>{if(live){setError(error.message);onStatus(null)}});
    return()=>{live=false};
  },[selected]);
  async function change(remove=false){
    if(busy||!selected)return;
    const [mailboxId,from]=selected.split("|");
    if(!window.confirm(remove?"Disconnect Zoho for "+from+"?":"Send one real Zoho connection test to "+from+"?"))return;
    setBusy(true);setError("");setSuccess("");
    try{
      const result=await requestJson<Status>("/api/admin/zoho-campaign",remove?"DELETE":"PUT",{mailboxId,from,region,apiKey:token,confirmTest:true});
      setStatus(result);setToken("");setSuccess(remove?"Zoho disconnected.":"Zoho accepted the connection test. Sender is now configured.");onStatus(result.configured);
    }catch(e){setError(e instanceof Error?e.message:"Zoho setup failed");}finally{setBusy(false)}
  }
  return <div className="space-y-4 rounded-2xl border border-line bg-surface-subtle p-4 text-fg">
    <div><p className="font-semibold">Zoho CPaaS · Transactional sending</p><p className="mt-1 text-xs text-fg-muted">Verify your domain and sending Agent in Zoho, then validate its Send Mail token here. Receiving stays unchanged. Only transactional emails are permitted.</p></div>
    {options.length===0?<p className="text-sm text-warning">Create a sender mailbox for this domain before connecting Zoho.</p>:<>
      <label className="block space-y-2 text-sm">Sender address<select className={field} value={selected} onChange={e=>setSelected(e.target.value)}>{options.map(x=><option key={x.mailboxId+"|"+x.from} value={x.mailboxId+"|"+x.from}>{x.from}</option>)}</select></label>
      <div className="text-xs text-fg-muted">{status?.configured?"Connected · connection test accepted":"Not connected"}{status?.validatedAt?" · "+new Date(status.validatedAt).toLocaleString():""}</div>
      {user?.isPrimaryAdmin?<><label className="block space-y-2 text-sm">Zoho data center<select className={field} value={region} disabled={busy} onChange={e=>setRegion(e.target.value)}><option value="in">India</option><option value="com">United States</option><option value="eu">Europe</option><option value="com.au">Australia</option><option value="jp">Japan</option><option value="com.cn">China</option></select></label>
      <label className="block space-y-2 text-sm">Send Mail API token<input className={field} type="password" autoComplete="new-password" placeholder={status?.configured?"•••••••• (enter replacement)":"Paste your Agent Send Mail token"} value={token} maxLength={2100} onChange={e=>setToken(e.target.value)} /></label>
      {status?.encryptionReady===false&&<p className="text-xs text-warning">Server encryption must be configured before saving a token.</p>}
      <div className="flex flex-wrap gap-2"><button className={button+" border-blue-600 bg-blue-600 text-white"} disabled={busy||!selected||!token.trim()||!status?.encryptionReady} onClick={()=>void change()}>{busy?"Validating…":"Validate & connect"}</button>{status?.configured&&<button className={button} disabled={busy} onClick={()=>void change(true)}>Disconnect</button>}</div>
      </>:<p className="text-xs text-fg-muted">Primary administrator access is required to manage tokens.</p>}
    </>}
    {error&&<p role="alert" className="break-words text-sm text-danger">{error}</p>}
    {success&&<p role="status" className="text-sm text-success">{success}</p>}
    <a href="https://www.zoho.com/cpaas/help/api/email-sending.html" target="_blank" rel="noreferrer" className="inline-block text-xs font-medium underline">Zoho setup and sending documentation</a>
  </div>;
}
