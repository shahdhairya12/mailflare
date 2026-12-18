"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { authFetch } from "@/lib/auth/client";
import { useCurrentUser } from "@/hooks/use-current-user";
import { CAMPAIGN_FIELDS, CAMPAIGN_MAX_BYTES, SAMPLE_CSV, DEFAULT_SUBJECT, DEFAULT_BODY, parseCampaignCsv, validateCampaignTemplates, renderCampaignTemplate, campaignHtml, campaignText, type CampaignRecipient } from "@/lib/campaigns/csv";

type Mailbox = { id:string; disabled?:boolean; senderAddresses:string[] };
type Campaign = { provider?:"cloudflare"|"zoho"; id:string; name:string; sender:string; status:string; created_at:number; total:number; pending:number; sending:number; accepted:number; review:number; cancelled:number };
type Recipient = { email:string; status:string; error:string|null; attempted_at:number|null; message_id:string|null };
const field="w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-sm text-fg outline-none focus:ring-2 focus:ring-blue-500/40";
const card="rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-6";
const button="inline-flex items-center justify-center rounded-xl border border-line px-4 py-2 text-sm font-semibold transition hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-50";
const primary=button+" !border-blue-600 !bg-blue-600 !text-white hover:!bg-blue-700";
const labels:Record<string,string>={active:"Queued / active",paused:"Paused",completed:"Finished",cancelled:"Cancelled",pending:"Pending",sending:"Sending",accepted:"Provider accepted",review:"Needs review"};
const statusColor=(status:string)=>status==="accepted"||status==="completed"?"bg-emerald-100 text-emerald-800":status==="review"||status==="paused"?"bg-amber-100 text-amber-900":status==="cancelled"?"bg-slate-100 text-slate-700":"bg-blue-100 text-blue-800";
function Badge({status}:{status:string}){return <span className={"inline-flex rounded-full px-2.5 py-1 text-xs font-semibold "+statusColor(status)}>{labels[status]??status}</span>}
async function api<T>(path:string,options:RequestInit={}):Promise<T>{
  const res=await authFetch(path,{...options,cache:"no-store"});
  const data=await res.json();
  if(!res.ok) throw new Error(typeof data.error==="string"?data.error:"Request failed");
  return data as T;
}
export default function CampaignsPage(){
  const user=useCurrentUser();
  const [mailboxes,setMailboxes]=useState<Mailbox[]>([]);
  const [sender,setSender]=useState("");
  const [provider,setProvider]=useState<"cloudflare"|"zoho">("cloudflare");
  const [zoho,setZoho]=useState<{configured:boolean;region:string|null;validatedAt:number|null;encryptionReady:boolean}|null>(null);
  const [zohoKey,setZohoKey]=useState("");
  const [zohoRegion,setZohoRegion]=useState("in");
  const [zohoBusy,setZohoBusy]=useState(false);
  const [zohoError,setZohoError]=useState("");
  const [zohoNotice,setZohoNotice]=useState("");
  const [name,setName]=useState("");
  const [subject,setSubject]=useState(DEFAULT_SUBJECT);
  const [body,setBody]=useState(DEFAULT_BODY);
  const [csv,setCsv]=useState("");
  const [filename,setFilename]=useState("");
  const [rows,setRows]=useState<CampaignRecipient[]>([]);
  const [duplicates,setDuplicates]=useState(0);
  const [previewIndex,setPreviewIndex]=useState(0);
  const [previewMode,setPreviewMode]=useState<"design"|"text">("design");
  const [consent,setConsent]=useState(false);
  const [campaigns,setCampaigns]=useState<Campaign[]>([]);
  const [usage,setUsage]=useState({dailyLimit:1000,attemptsLast24Hours:0});
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const [busy,setBusy]=useState(false);
  const [loading,setLoading]=useState(true);
  const [selected,setSelected]=useState<string|null>(null);
  const [detailPage,setDetailPage]=useState(0);
  const [details,setDetails]=useState<Recipient[]>([]);
  const [detailLoading,setDetailLoading]=useState(false);
  const requestId=useRef<string|null>(null);
  const refresh=useCallback(async()=>{
    const data=await api<{campaigns:Campaign[];dailyLimit:number;attemptsLast24Hours:number}>("/api/campaigns");
    setCampaigns(data.campaigns);setUsage({dailyLimit:data.dailyLimit,attemptsLast24Hours:data.attemptsLast24Hours});setLoading(false);
  },[]);
  useEffect(()=>{
    if(user?.role!=="admin")return;
    let active=true;
    void api<{mailboxes:Mailbox[]}>("/api/mailboxes").then(data=>{if(!active)return;setMailboxes(data.mailboxes);const first=data.mailboxes.find(m=>!m.disabled&&m.senderAddresses?.length);if(first)setSender(first.id+"|"+first.senderAddresses[0]);}).catch(e=>{if(active)setError(e.message)});
    void refresh().catch(e=>{if(active){setError(e.message);setLoading(false)}});
    const timer=window.setInterval(()=>{if(document.visibilityState==="visible")void refresh().catch(()=>{});},5000);
    return()=>{active=false;window.clearInterval(timer)};
  },[user?.role,refresh]);
  useEffect(()=>{
    if(!selected || user?.role!=="admin")return;
    let active=true;
    const load=async()=>{try{const data=await api<{recipients:Recipient[]}>("/api/campaigns?id="+encodeURIComponent(selected)+"&page="+detailPage);if(active)setDetails(data.recipients);}catch(e){if(active)setError(e instanceof Error?e.message:"Unable to load recipients");}finally{if(active)setDetailLoading(false);}};
    setDetailLoading(true);void load();
    const timer=window.setInterval(()=>{if(document.visibilityState==="visible")void load();},5000);
    return()=>{active=false;window.clearInterval(timer)};
  },[selected,detailPage,user?.role]);
  useEffect(()=>{
    setZoho(null);setZohoKey("");setZohoError("");setZohoNotice("");
    if(!sender||!user?.isPrimaryAdmin)return;
    let active=true;
    const [mailboxId,from]=sender.split("|");
    void api<NonNullable<typeof zoho>>("/api/admin/zoho-campaign?"+new URLSearchParams({mailboxId,from})).then(data=>{if(active){setZoho(data);setZohoRegion(data.region??"in");}}).catch(e=>{if(active)setZohoError(e.message)});
    return()=>{active=false};
  },[sender,user?.isPrimaryAdmin]);
  async function manageZoho(remove=false){
    if(zohoBusy||!sender)return;
    const [mailboxId,from]=sender.split("|");
    if(!window.confirm(remove?"Disconnect Zoho for this sender? Pending Zoho campaigns will stop if they cannot authenticate.":"Send one real connection-test email to "+from+" and save the API key only if Zoho accepts it?"))return;
    setZohoBusy(true);setZohoError("");setZohoNotice("");
    try{
      const data=await api<NonNullable<typeof zoho>>("/api/admin/zoho-campaign",{method:remove?"DELETE":"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({mailboxId,from,region:zohoRegion,apiKey:zohoKey,confirmTest:true})});
      setZoho(data);setZohoKey("");setZohoNotice(remove?"Zoho disconnected.":"Connection test accepted by Zoho. The token is stored encrypted.");
      if(remove)setProvider("cloudflare");
    }catch(e){setZohoError(e instanceof Error?e.message:"Zoho setup failed");}finally{setZohoBusy(false);}
  }
  async function upload(file:File|undefined){
    setError("");setNotice("");setRows([]);setCsv("");setFilename("");setConsent(false);setDuplicates(0);setPreviewIndex(0);requestId.current=null;
    if(!file)return;
    try{
      if(!file.name.toLowerCase().endsWith(".csv")||file.size>CAMPAIGN_MAX_BYTES)throw new Error("Select a .csv file no larger than 1 MB.");
      const text=await file.text(),parsed=parseCampaignCsv(text);
      setRows(parsed.recipients);setDuplicates(parsed.duplicates);setCsv(text);setFilename(file.name);
      if(!name)setName(file.name.replace(/\.csv$/i,"").slice(0,120));
    }catch(e){setError(e instanceof Error?e.message:"Unable to read CSV");}
  }
  function download(){
    const url=URL.createObjectURL(new Blob([SAMPLE_CSV],{type:"text/csv;charset=utf-8"}));
    const link=document.createElement("a");link.href=url;link.download="bulk-email-template.csv";link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  async function start(){
    if(busy)return;
    setError("");setNotice("");setBusy(true);
    try{
      validateCampaignTemplates(subject,body,rows);
      if(!rows.length||!consent||!sender||!name.trim())throw new Error("Choose a sender, upload recipients and confirm consent.");
      const [mailboxId,from]=sender.split("|");
      if(!window.confirm("Queue "+rows.length+" individual event emails? Provider sending limits and recipient permissions apply."))return;
      requestId.current??=crypto.randomUUID();
      const result=await api<{id:string}>("/api/campaigns",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:requestId.current,name,mailboxId,from,csv,subject,body,consent,provider})});
      setNotice("Campaign queued. Background processing has been requested. Watch the campaign history for provider acceptance or errors.");
      setSelected(result.id);setDetailPage(0);setRows([]);setCsv("");setFilename("");setConsent(false);setDuplicates(0);setName("");requestId.current=null;
      await refresh();
    }catch(e){setError(e instanceof Error?e.message:"Campaign could not be queued");}finally{setBusy(false);}
  }
  async function action(id:string,action:"pause"|"resume"|"cancel"){
    if(busy)return;
    if(action==="cancel"&&!window.confirm("Cancel all remaining pending recipients? Emails already accepted cannot be recalled."))return;
    if(action==="resume"&&!window.confirm("Resume pending recipients only? Review failed or uncertain attempts before sending them separately."))return;
    setBusy(true);setError("");setNotice("");
    try{await api("/api/campaigns",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,action})});setNotice("Campaign updated.");await refresh();}
    catch(e){setError(e instanceof Error?e.message:"Action failed");}finally{setBusy(false);}
  }
  let previewSubject="",previewBody="",previewError="";
  if(rows.length){try{previewSubject=renderCampaignTemplate(subject,rows[previewIndex]??rows[0]);previewBody=campaignText(body,rows[previewIndex]??rows[0]);}catch(e){previewError=e instanceof Error?e.message:"Invalid template";}}
  const current=campaigns.find(c=>c.id===selected);
  const remaining=Math.max(0,usage.dailyLimit-usage.attemptsLast24Hours);
  if(!user)return <div className="p-8 text-sm text-fg-secondary">Loading campaign workspace…</div>;
  if(user.role!=="admin")return <div className="p-8"><h1 className="text-xl font-semibold">Administrator access required</h1><p className="mt-2 text-sm text-fg-secondary">Bulk campaigns are restricted to administrators.</p></div>;
  return <div className="mx-auto max-w-7xl space-y-5 p-4 pb-28 sm:p-6 lg:p-8">
    <section className="overflow-hidden rounded-3xl border border-line bg-surface p-5 text-fg shadow-sm sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-fg-secondary">Mail / Campaigns</p><h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Bulk email sender</h1><p className="mt-2 max-w-xl text-sm leading-relaxed text-fg-secondary">Create personalized event emails, distribute private entry links and monitor delivery from your mailbox.</p></div>
        <span className="inline-flex items-center gap-2 rounded-full border border-line bg-canvas px-3 py-2 text-xs font-semibold text-fg"><span className="h-2 w-2 rounded-full bg-blue-500"/>{provider==="zoho"?"Zoho CPaaS":"Cloudflare Email Sending"}</span>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="min-w-0 rounded-2xl border border-line bg-canvas p-4"><p className="text-xs text-fg-secondary">Attempts / 24h</p><p className="mt-2 text-xl font-bold tabular-nums text-fg sm:text-2xl">{loading?"—":usage.attemptsLast24Hours.toLocaleString()+" / "+usage.dailyLimit.toLocaleString()}</p><div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface"><div className="h-full rounded-full bg-blue-500" style={{width:Math.min(100,usage.attemptsLast24Hours/Math.max(1,usage.dailyLimit)*100)+"%"}}/></div></div>
        <div className="min-w-0 rounded-2xl border border-line bg-canvas p-4"><p className="text-xs text-fg-secondary">Remaining campaign budget</p><p className="mt-2 text-xl font-bold tabular-nums text-fg sm:text-2xl">{loading?"—":remaining.toLocaleString()}</p><p className="mt-2 text-xs text-fg-secondary">Rolling 24 hours</p></div>
        <div className="col-span-2 min-w-0 rounded-2xl border border-line bg-canvas p-4 sm:col-span-1"><p className="text-xs text-fg-secondary">Recent campaigns</p><p className="mt-2 text-xl font-bold tabular-nums text-fg sm:text-2xl">{loading?"—":campaigns.length}</p><p className="mt-2 text-xs text-fg-secondary">{campaigns.filter(c=>c.status==="active").length} active · {campaigns.filter(c=>c.status==="paused").length} paused</p></div>
      </div>
    </section>
    <div role="note" className="rounded-2xl border border-line bg-surface p-4 text-sm leading-relaxed text-fg-secondary"><p className="font-semibold text-fg">Sending limits and recipient eligibility</p><p className="mt-1">Cloudflare and Zoho enforce their own account limits. Cloudflare may restrict recipients to verified addresses. Zoho is for transactional registration confirmations and private event passes only, not newsletters or promotional campaigns. The workspace shares a 1,000-attempt rolling daily safety budget across providers.</p></div>
    {error&&<div role="alert" className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
    {notice&&<div role="status" className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-900">{notice}</div>}
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <section className={card+" space-y-5"}>
        <div><p className="text-xs font-semibold uppercase tracking-wider text-fg-secondary">01 / Setup</p><h2 className="mt-1 text-xl font-semibold">Create campaign</h2></div>
        <label className="block space-y-2 text-sm font-medium">Campaign name<input className={field} maxLength={120} value={name} onChange={e=>setName(e.target.value)} placeholder="Annual event — entry passes" /></label>
        <label className="block space-y-2 text-sm font-medium">Sender mailbox<select className={field} value={sender} disabled={zohoBusy||busy} onChange={e=>{setSender(e.target.value);requestId.current=null;}}><option value="">Choose sending address</option>{mailboxes.filter(m=>!m.disabled).flatMap(m=>(m.senderAddresses??[]).map(address=><option key={m.id+"|"+address} value={m.id+"|"+address}>{address}</option>))}</select></label>
        <div id="zoho-setup" className="space-y-3 rounded-2xl border border-line bg-canvas p-4">
          <div><h3 className="font-semibold text-fg">Delivery provider</h3><p className="mt-1 text-xs text-fg-secondary">Choose a transactional provider for this campaign only. Your normal mailbox settings remain unchanged.</p></div>
          <label className="block space-y-2 text-sm font-medium">Provider<select className={field} value={provider} onChange={e=>{setProvider(e.target.value as "cloudflare"|"zoho");requestId.current=null;}}><option value="cloudflare">Cloudflare Email Sending</option><option value="zoho">Zoho CPaaS (ZeptoMail)</option></select></label>
          {provider==="zoho"&&<div className="space-y-3 rounded-xl border border-line bg-surface p-4">
            <div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-sm">Zoho connection</strong><span className="text-xs text-fg-secondary">{zoho?.configured?"Test accepted":zoho?"Not connected":"Status unavailable"}</span></div>
            <p className="text-xs leading-relaxed text-fg-secondary">Verify your sender domain in Zoho, attach it to your Agent, then copy the Email Send Mail token. Select the data center for your Zoho account. <a className="underline" href="https://www.zoho.com/cpaas/help/api/api-authentication.html" target="_blank" rel="noreferrer">Setup guide</a></p>
            {user.isPrimaryAdmin?<><label className="block space-y-2 text-sm">Data center<select className={field} value={zohoRegion} disabled={zohoBusy} onChange={e=>setZohoRegion(e.target.value)}><option value="in">India</option><option value="com">United States</option><option value="eu">Europe</option><option value="com.au">Australia</option><option value="jp">Japan</option><option value="com.cn">China</option></select></label>
            <label className="block space-y-2 text-sm">Send Mail API token<input type="password" autoComplete="new-password" className={field} value={zohoKey} disabled={zohoBusy} onChange={e=>setZohoKey(e.target.value)} placeholder={zoho?.configured?"•••••••• (enter to replace)":"Paste API token"} maxLength={2100}/></label>
            {zoho?.encryptionReady===false&&<p className="text-xs text-fg-secondary">Credential encryption is not configured on the server.</p>}
            <div className="flex flex-wrap gap-2"><button type="button" className={primary} disabled={zohoBusy||!sender||!zohoKey.trim()||!zoho?.encryptionReady} onClick={()=>void manageZoho()}>{zohoBusy?"Checking…":"Validate & connect"}</button>{zoho?.configured&&<button type="button" className={button} disabled={zohoBusy} onClick={()=>void manageZoho(true)}>Disconnect</button>}</div>
            {zoho?.validatedAt&&<p className="text-xs text-fg-secondary">Last accepted connection test: {new Date(zoho.validatedAt).toLocaleString()}</p>}</>:<p className="text-xs text-fg-secondary">Ask the primary administrator to connect Zoho for this sender.</p>}
            {zohoError&&<p role="alert" className="text-sm text-red-600 break-words">{zohoError}</p>}{zohoNotice&&<p role="status" className="text-sm text-fg">{zohoNotice}</p>}
          </div>}
        </div>
        <div><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-semibold">Recipient CSV</h3><button type="button" className={button} onClick={download}>Download template</button></div>
          <label className="mt-3 flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed border-blue-400/60 bg-canvas p-6 text-center"><span className="text-sm font-semibold">{filename||"Choose a CSV file"}</span><span className="mt-2 text-xs text-fg-secondary">name, email, pass_url · up to 10,000 rows / 1 MB</span><input type="file" accept=".csv,text/csv" className="mt-4 max-w-full text-xs" onChange={e=>void upload(e.target.files?.[0])}/></label>
          {rows.length>0&&<div className="mt-3 flex flex-wrap gap-2 text-xs"><span className="rounded-lg bg-emerald-100 px-3 py-2 font-semibold text-emerald-800">{rows.length.toLocaleString()} unique recipients</span><span className="rounded-lg bg-canvas px-3 py-2">{duplicates} duplicates removed</span></div>}
        </div>
        <div className="border-t border-line pt-5"><p className="text-xs font-semibold uppercase tracking-wider text-fg-secondary">02 / Personalize</p><h2 className="mt-1 text-xl font-semibold">Email template</h2></div>
        <label className="block space-y-2 text-sm font-medium">Subject<input className={field} value={subject} onChange={e=>setSubject(e.target.value)} maxLength={998}/></label>
        <label className="block space-y-2 text-sm font-medium">Message<textarea className={field+" min-h-60 resize-y leading-relaxed"} value={body} onChange={e=>setBody(e.target.value)} maxLength={12000}/></label>
        <div className="flex flex-wrap gap-2">{CAMPAIGN_FIELDS.map(f=><button key={f} type="button" className="rounded-lg border border-line bg-canvas px-2 py-1 font-mono text-xs hover:border-blue-400" onClick={()=>setBody(b=>b+" {{"+f+"}}")}>{"{{"+f+"}}"}</button>)}</div>
        <label className="flex items-start gap-3 rounded-xl border border-line bg-canvas p-4 text-sm"><input className="mt-1 h-4 w-4 shrink-0" type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/><span>I confirm that every recipient registered for this event and expects this email. I have reviewed the personalized pass links.</span></label>
        <button type="button" className={primary+" w-full py-3"} disabled={busy||zohoBusy||!rows.length||!consent||!sender||!name.trim()||!!previewError||(provider==="zoho"&&user.isPrimaryAdmin&&!zoho?.configured)} onClick={()=>void start()}>{busy?"Processing…":"Queue "+rows.length.toLocaleString()+" personalized emails"}</button>
      </section>
      <section className={card+" min-w-0 space-y-4"}>
        <div><p className="text-xs font-semibold uppercase tracking-wider text-fg-secondary">03 / Review</p><h2 className="mt-1 text-xl font-semibold">Personalized preview</h2><p className="mt-1 text-sm text-fg-secondary">Each recipient receives only their own link, never the entire CSV.</p></div>
        {!rows.length?<div className="rounded-2xl border border-dashed border-line p-10 text-center text-sm text-fg-secondary">Upload your recipient CSV to preview the email.</div>:<>
          <div className="flex flex-wrap items-center justify-between gap-2"><button className={button} disabled={previewIndex===0} onClick={()=>setPreviewIndex(i=>i-1)}>Previous</button><span className="text-sm text-fg-secondary">{previewIndex+1} / {rows.length}</span><button className={button} disabled={previewIndex>=rows.length-1} onClick={()=>setPreviewIndex(i=>i+1)}>Next</button></div>
          <div className="overflow-hidden rounded-2xl border border-line"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-canvas p-4 text-sm"><div className="min-w-0"><p className="break-all text-fg-secondary">To: {rows[previewIndex]?.email}</p><p className="mt-2 break-words font-semibold">{previewSubject}</p></div><div className="flex shrink-0 gap-1 rounded-lg border border-line bg-surface p-1"><button type="button" aria-pressed={previewMode==="design"} className={"rounded-md px-2 py-1 text-xs "+(previewMode==="design"?"bg-blue-600 text-white":"text-fg")} onClick={()=>setPreviewMode("design")}>Email design</button><button type="button" aria-pressed={previewMode==="text"} className={"rounded-md px-2 py-1 text-xs "+(previewMode==="text"?"bg-blue-600 text-white":"text-fg")} onClick={()=>setPreviewMode("text")}>Plain text</button></div></div>{previewError?<p role="alert" className="p-5 text-sm text-red-600">{previewError}</p>:previewMode==="design"?<iframe title="Personalized email design preview" sandbox="" referrerPolicy="no-referrer" loading="lazy" className="h-[630px] w-full bg-[#f1f5f9]" srcDoc={campaignHtml(body,rows[previewIndex]??rows[0])}/>:<div className="whitespace-pre-wrap break-words p-5 text-sm leading-relaxed">{previewBody}</div>}</div>
          <h3 className="text-sm font-semibold">Recipient sample</h3><div className="overflow-x-auto rounded-xl border border-line"><table className="w-full text-left text-xs"><thead className="bg-canvas"><tr><th className="p-3">Name</th><th className="p-3">Email</th><th className="p-3">Link</th></tr></thead><tbody>{rows.slice(0,10).map(r=><tr key={r.email} className="border-t border-line"><td className="p-3">{r.name}</td><td className="p-3">{r.email}</td><td className="p-3 text-emerald-600">Valid HTTPS</td></tr>)}</tbody></table></div>
        </>}
        <div className="rounded-2xl bg-canvas p-4 text-sm leading-relaxed text-fg-secondary"><strong className="text-fg">Delivery behavior</strong><p className="mt-2">Campaigns start through the outbound queue and continue independently of this page. Sending speed depends on provider limits and worker capacity. Provider acceptance does not guarantee inbox delivery. Failed or uncertain attempts require review; they are never automatically resent.</p></div>
      </section>
    </div>
    <section className={card+" space-y-4"}><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wider text-fg-secondary">04 / Monitor</p><h2 className="mt-1 text-xl font-semibold">Campaign history</h2></div><button className={button} onClick={()=>void refresh().catch(e=>setError(e.message))}>Refresh</button></div>
      {loading?<p className="text-sm text-fg-secondary">Loading campaigns…</p>:campaigns.length===0?<p className="rounded-xl bg-canvas p-5 text-sm text-fg-secondary">No campaigns yet. Create your first event campaign above.</p>:<div className="space-y-3">{campaigns.map(c=><article key={c.id} className="rounded-2xl border border-line p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="break-all font-semibold">{c.name}</h3><p className="mt-1 break-all text-xs text-fg-secondary">{c.sender} · {c.provider==="zoho"?"Zoho CPaaS":"Cloudflare"} · {new Date(c.created_at).toLocaleString()}</p></div><Badge status={c.status}/></div><div className="mt-4 h-2 overflow-hidden rounded-full bg-canvas"><div className="h-full rounded-full bg-blue-600" style={{width:((c.accepted+c.review+c.cancelled)/Math.max(1,c.total)*100)+"%"}}/></div><p className="mt-2 text-xs text-fg-secondary">{c.total} total · {c.pending} pending · {c.sending} sending · {c.accepted} accepted · {c.review} review · {c.cancelled} cancelled</p><div className="mt-4 flex flex-wrap gap-2"><button className={button} onClick={()=>{setSelected(c.id);setDetailPage(0);setDetails([])}}>View recipients</button>{c.status==="active"&&<button className={button} disabled={busy} onClick={()=>void action(c.id,"pause")}>Pause</button>}{c.status==="paused"&&<button className={button} disabled={busy} onClick={()=>void action(c.id,"resume")}>Resume</button>}{["active","paused"].includes(c.status)&&<button className={button+" text-red-600"} disabled={busy} onClick={()=>void action(c.id,"cancel")}>Cancel</button>}</div></article>)}</div>}
    </section>
    {selected&&<section className={card+" space-y-4"}><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-semibold">Recipients {current?"— "+current.name:""}</h2><button className={button} onClick={()=>setSelected(null)}>Close</button></div><div className="overflow-x-auto rounded-xl border border-line"><table className="w-full text-left text-sm"><thead className="bg-canvas"><tr><th className="p-3">Email</th><th className="p-3">Status</th><th className="p-3">Attempt / error</th></tr></thead><tbody>{details.map(r=><tr key={r.email} className="border-t border-line"><td className="p-3">{r.email}</td><td className="p-3"><Badge status={r.status}/></td><td className="max-w-sm break-words p-3 text-xs text-fg-secondary">{r.error??(r.attempted_at?new Date(r.attempted_at).toLocaleString():"—")}</td></tr>)}</tbody></table>{detailLoading&&<p className="p-3 text-sm text-fg-secondary">Loading recipients…</p>}</div><div className="flex items-center justify-between gap-3"><button className={button} disabled={detailPage===0||detailLoading} onClick={()=>setDetailPage(p=>p-1)}>Previous</button><span className="text-sm">Page {detailPage+1}</span><button className={button} disabled={detailLoading||details.length<100||detailPage>=99||(current?((detailPage+1)*100>=current.total):false)} onClick={()=>setDetailPage(p=>p+1)}>Next</button></div></section>}
  </div>;
}
