"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { authFetch } from "@/lib/auth/client";
import { useCurrentUser } from "@/hooks/use-current-user";
import { CAMPAIGN_FIELDS, CAMPAIGN_MAX_BYTES, SAMPLE_CSV, DEFAULT_SUBJECT, DEFAULT_BODY, parseCampaignCsv, validateCampaignTemplates, renderCampaignTemplate, campaignHtml, campaignText, type CampaignRecipient } from "@/lib/campaigns/csv";

type Mailbox = { id:string; disabled?:boolean; senderAddresses:string[] };
type Campaign = { provider?:"cloudflare"|"zoho"; id:string; name:string; sender:string; status:string; created_at:number; total:number; pending:number; sending:number; accepted:number; review:number; cancelled:number };
type Recipient = { email:string; status:string; error:string|null; attempted_at:number|null; message_id:string|null };
const field="w-full rounded-2xl border border-line bg-canvas px-4 py-3 text-sm text-fg outline-none shadow-sm transition duration-200 placeholder:text-fg-secondary focus:border-blue-500 focus:bg-surface focus:ring-4 focus:ring-blue-500/10";
const card="rounded-3xl border border-line bg-surface p-5 shadow-[0_12px_42px_-26px_rgba(15,23,42,0.35)] sm:p-7";
const button="inline-flex items-center justify-center rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-semibold shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-blue-400 hover:bg-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0";
const primary=button+" !border-blue-600 !bg-gradient-to-r !from-blue-600 !to-indigo-600 !text-white !shadow-[0_10px_24px_-12px_rgba(37,99,235,0.85)] hover:!from-blue-700 hover:!to-indigo-700";
const labels:Record<string,string>={active:"Queued / active",paused:"Paused",completed:"Finished",cancelled:"Cancelled",pending:"Pending",sending:"Sending",accepted:"Provider accepted",review:"Needs review"};
const statusColor=(status:string)=>status==="accepted"||status==="completed"?"bg-emerald-100 text-emerald-800":status==="review"||status==="paused"?"bg-amber-100 text-amber-900":status==="cancelled"?"bg-slate-100 text-slate-700":"bg-blue-100 text-blue-800";
function Badge({status}:{status:string}){return <span className={"inline-flex rounded-full px-2.5 py-1 text-xs font-semibold "+statusColor(status)}>{labels[status]??status}</span>}
async function api<T>(path:string,options:RequestInit={}):Promise<T>{
  const res=await authFetch(path,{...options,cache:"no-store"});
  const data=await res.json();
  if(!res.ok) throw new Error(data && typeof data==="object" && "error" in data && typeof data.error==="string"?data.error:"Request failed");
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
  const [campaignQuery,setCampaignQuery]=useState("");
  const [campaignStatus,setCampaignStatus]=useState("all");
  const [recipientQuery,setRecipientQuery]=useState("");
  const [recipientStatus,setRecipientStatus]=useState("all");
  const [debouncedRecipientQuery,setDebouncedRecipientQuery]=useState("");
  const [recipientTotal,setRecipientTotal]=useState(0);
  useEffect(()=>{const timer=window.setTimeout(()=>setDebouncedRecipientQuery(recipientQuery),350);return()=>window.clearTimeout(timer)},[recipientQuery]);
  const [templateName,setTemplateName]=useState("");
  const [savedTemplates,setSavedTemplates]=useState<{name:string;subject:string;body:string}[]>([]);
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
  useEffect(()=>{
    try {
      const raw=window.localStorage.getItem("mail:campaign-templates:v1");
      if(raw){
        const data:unknown=JSON.parse(raw);
        if(Array.isArray(data))setSavedTemplates(data.filter((v):v is {name:string;subject:string;body:string}=>Boolean(v)&&typeof v.name==="string"&&typeof v.subject==="string"&&typeof v.body==="string").slice(0,25));
      }
    }catch{/* Local templates are optional and never block the editor. */}
  },[]);
  function persistTemplates(templates:{name:string;subject:string;body:string}[]){
    try{window.localStorage.setItem("mail:campaign-templates:v1",JSON.stringify(templates));setSavedTemplates(templates);setNotice("Template saved in this browser. It is not shared between devices.");}
    catch{setError("Browser storage unavailable; template was not saved.");}
  }
  function saveTemplate(){
    const title=templateName.trim().slice(0,80);
    if(!title){setError("Enter a name to save a reusable template.");return;}
    const existing=savedTemplates.findIndex(t=>t.name.toLowerCase()===title.toLowerCase());
    if(existing>=0&&!window.confirm("Replace the existing template named "+title+"?"))return;
    const templates=savedTemplates.filter(t=>t.name.toLowerCase()!==title.toLowerCase());
    persistTemplates([{name:title,subject,body},...templates].slice(0,25));
    setError("");
  }
  function applyTemplate(index:number){
    const template=savedTemplates[index];if(!template)return;
    if((subject!==DEFAULT_SUBJECT||body!==DEFAULT_BODY)&&!window.confirm("Replace the current subject and message with this saved template?"))return;
    setSubject(template.subject);setBody(template.body);
    requestId.current=null;setNotice("Template loaded. Review the personalized preview before sending.");
  }
  function deleteTemplate(index:number){
    const template=savedTemplates[index];if(!template||!window.confirm("Remove saved template "+template.name+" from this browser?"))return;
    persistTemplates(savedTemplates.filter((_,i)=>i!==index));
  }
  const refresh=useCallback(async()=>{
    const data=await api<{campaigns:Campaign[];dailyLimit:number;attemptsLast24Hours:number}>("/api/campaigns");
    setCampaigns(data.campaigns);setUsage({dailyLimit:data.dailyLimit,attemptsLast24Hours:data.attemptsLast24Hours});setLoading(false);
  },[]);
  useEffect(()=>{
    if(user?.role!=="admin")return;
    let active=true;
    void api<{mailboxes:Mailbox[]}>("/api/mailboxes").then(data=>{if(!active)return;setMailboxes(data.mailboxes);const first=data.mailboxes.find(m=>!m.disabled&&m.senderAddresses?.length);if(first)setSender(first.id+"|"+first.senderAddresses[0]);}).catch(e=>{if(active)setError(e.message)});
    void refresh().catch(e=>{if(active){setError(e.message);setLoading(false)}});
    const timer=window.setInterval(()=>{if(document.visibilityState==="visible"&&navigator.onLine)void refresh().catch(()=>{});},30000);
    const sync=()=>{if(document.visibilityState==="visible"&&navigator.onLine)void refresh().catch(()=>{});};
    window.addEventListener("online",sync);document.addEventListener("visibilitychange",sync);
    return()=>{active=false;window.clearInterval(timer);window.removeEventListener("online",sync);document.removeEventListener("visibilitychange",sync)};
  },[user?.role,refresh]);
  useEffect(()=>{
    if(!selected || user?.role!=="admin")return;
    let active=true;
    const load=async()=>{try{const params=new URLSearchParams({id:selected,page:String(detailPage),search:debouncedRecipientQuery,status:recipientStatus});const data=await api<{recipients:Recipient[];total:number}>("/api/campaigns?"+params.toString());if(active){setDetails(data.recipients);setRecipientTotal(data.total);}}catch(e){if(active)setError(e instanceof Error?e.message:"Unable to load recipients");}finally{if(active)setDetailLoading(false);}};
    setDetailLoading(true);void load();
    const timer=window.setInterval(()=>{if(document.visibilityState==="visible"&&navigator.onLine)void load();},30000);
    return()=>{active=false;window.clearInterval(timer)};
  },[selected,detailPage,debouncedRecipientQuery,recipientStatus,user?.role]);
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
      setSelected(result.id);setDetailPage(0);setRecipientQuery("");setRecipientStatus("all");setRows([]);setCsv("");setFilename("");setConsent(false);setDuplicates(0);setName("");requestId.current=null;
      await refresh();
    }catch(e){setError(e instanceof Error?e.message:"Campaign could not be queued");}finally{setBusy(false);}
  }
  async function removeCampaign(c:Campaign){
    if(busy)return;
    if(!window.confirm("Permanently delete campaign '"+c.name+"' and its recipient history? This cannot be undone. Recent sends must remain until their 24-hour quota period expires."))return;
    setBusy(true);setError("");setNotice("");
    try{
      await api("/api/campaigns?id="+encodeURIComponent(c.id),{method:"DELETE"});
      if(selected===c.id){setSelected(null);setDetails([]);}
      setNotice("Campaign and its recipient history deleted.");
      await refresh();
    }catch(e){setError(e instanceof Error?e.message:"Unable to delete campaign");}
    finally{setBusy(false);}
  }
  function exportCampaignSummary(){
    const quote=(v:string)=>'"'+v.replace(/"/g,'""')+'"';
    const columns=["name","sender","provider","status","created_at","total","pending","sending","accepted","review","cancelled"];
    const lines=[columns.join(","),...visibleCampaigns.map(c=>columns.map(k=>quote(k==="created_at"?new Date(c.created_at).toISOString():String(c[k as keyof Campaign]??""))).join(","))];
    const url=URL.createObjectURL(new Blob([lines.join("\r\n")],{type:"text/csv;charset=utf-8"}));
    const a=document.createElement("a");a.href=url;a.download="campaign-summary.csv";a.click();
    window.setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  async function exportRecipients(){
    if(!selected)return;
    try {
      setError("");
      const response=await authFetch("/api/campaigns?"+new URLSearchParams({id:selected,format:"csv"}),{cache:"no-store"});
      if(!response.ok){
        const data:unknown=await response.json().catch(()=>null);
        const message=data&&typeof data==="object"&&"error" in data&&typeof data.error==="string"?data.error:"Unable to export this campaign";
        throw new Error(message);
      }
      const blob=await response.blob();
      const url=URL.createObjectURL(blob);
      const link=document.createElement("a");link.href=url;link.download="campaign-recipients-"+selected+".csv";link.click();
      window.setTimeout(()=>URL.revokeObjectURL(url),1000);
      setNotice("Full campaign report downloaded.");
    }catch(e){setError(e instanceof Error?e.message:"Unable to export campaign");}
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
  const visibleCampaigns=campaigns.filter(c=>(campaignStatus==="all"||c.status===campaignStatus)&&[c.name,c.sender].some(v=>v.toLowerCase().includes(campaignQuery.trim().toLowerCase())));
  const visibleRecipients=details;
  const completion=[Boolean(sender&&name.trim()),rows.length>0,Boolean(subject.trim()&&body.trim()),consent].filter(Boolean).length;
  const totalAccepted=campaigns.reduce((sum,c)=>sum+c.accepted,0);
  const totalReview=campaigns.reduce((sum,c)=>sum+c.review,0);
  if(!user)return <div className="p-8 text-sm text-fg-secondary">Loading campaign workspace…</div>;
  if(user.role!=="admin")return <div className="p-8"><h1 className="text-xl font-semibold">Administrator access required</h1><p className="mt-2 text-sm text-fg-secondary">Bulk campaigns are restricted to administrators.</p></div>;
  return <div className="mx-auto max-w-[1480px] space-y-6 p-4 pb-28 sm:p-6 lg:p-8">
    <section className="relative overflow-hidden rounded-[2rem] border border-blue-900/20 bg-gradient-to-br from-[#0b1638] via-[#152d69] to-[#1649ad] p-6 text-white shadow-[0_22px_70px_-35px_rgba(30,64,175,0.75)] sm:p-9">
      <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-32 h-80 w-80 rounded-full border border-white/10 bg-white/5 blur-sm"/><div aria-hidden="true" className="pointer-events-none absolute bottom-[-150px] right-[24%] h-72 w-72 rounded-full bg-blue-400/20 blur-3xl"/>
      <div className="relative z-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.22em] text-blue-100"><span className="h-1.5 w-1.5 rounded-full bg-emerald-300"/> Mail Studio / Campaigns</p><h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">Every invitation.<br/><span className="text-blue-200">A personal experience.</span></h1><p className="mt-4 max-w-xl text-sm leading-7 text-blue-100/85 sm:text-base">Design beautiful event confirmations, deliver individual digital entry passes and monitor every campaign from one powerful workspace.</p></div>
        <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white backdrop-blur"><span className="h-2 w-2 rounded-full bg-emerald-300"/>{provider==="zoho"?"Zoho CPaaS":"Cloudflare Email Sending"}</span>
      </div>
      <div className="relative mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="min-w-0 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm"><p className="text-xs text-blue-100/80">Attempts / 24h</p><p className="mt-2 text-xl font-bold tabular-nums text-white sm:text-2xl">{loading?"—":usage.attemptsLast24Hours.toLocaleString()+" / "+usage.dailyLimit.toLocaleString()}</p><div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/20"><div className="h-full rounded-full bg-emerald-300" style={{width:Math.min(100,usage.attemptsLast24Hours/Math.max(1,usage.dailyLimit)*100)+"%"}}/></div></div>
        <div className="min-w-0 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm"><p className="text-xs text-blue-100/80">Available to send</p><p className="mt-2 text-xl font-bold tabular-nums text-white sm:text-2xl">{loading?"—":remaining.toLocaleString()}</p><p className="mt-2 text-xs text-blue-100/75">Rolling 24-hour budget</p></div>
        <div className="min-w-0 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm"><p className="text-xs text-blue-100/80">Campaigns created</p><p className="mt-2 text-xl font-bold tabular-nums text-white sm:text-2xl">{loading?"—":campaigns.length}</p><p className="mt-2 text-xs text-blue-100/75">{campaigns.filter(c=>c.status==="active").length} active · {campaigns.filter(c=>c.status==="paused").length} paused</p></div>
        <div className="min-w-0 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm"><p className="text-xs text-blue-100/80">Provider accepted</p><p className="mt-2 text-xl font-bold tabular-nums text-white sm:text-2xl">{loading?"—":totalAccepted.toLocaleString()}</p><p className="mt-2 text-xs text-blue-100/75">{totalReview.toLocaleString()} need review</p></div>
      </div>
      </div>
    </section>
    <div role="note" className="rounded-2xl border border-blue-200/50 bg-blue-50/60 p-4 text-sm leading-relaxed text-slate-600 dark:border-blue-500/20 dark:bg-blue-950/20 dark:text-slate-300"><p className="font-semibold text-fg">Sending limits and recipient eligibility</p><p className="mt-1">Cloudflare and Zoho enforce their own account limits. Cloudflare may restrict recipients to verified addresses. Zoho is for transactional registration confirmations and private event passes only, not newsletters or promotional campaigns. The workspace shares a 1,000-attempt rolling daily safety budget across providers.</p></div>
    {error&&<div role="alert" className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
    {notice&&<div role="status" className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-900">{notice}</div>}
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-line bg-surface px-5 py-4 shadow-sm"><div><p className="text-xs font-bold uppercase tracking-[0.17em] text-blue-600">Campaign builder</p><p className="mt-1 text-sm text-fg-secondary">Complete the steps below to prepare a personalized send.</p></div><div className="flex items-center gap-3"><div className="h-2 w-24 overflow-hidden rounded-full bg-canvas sm:w-36"><div className="h-full rounded-full bg-gradient-to-r from-blue-600 to-indigo-500 transition-all" style={{width:(completion/4*100)+"%"}}/></div><span className="text-sm font-bold tabular-nums text-fg">{completion}/4 ready</span></div></div>
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <section className={card+" space-y-5"}>
        <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">Step 01 · Configuration</p><h2 className="mt-1 text-2xl font-bold tracking-tight">Create your campaign</h2><p className="mt-2 text-sm text-fg-secondary">Choose the event and the sender your attendees will recognize.</p></div>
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
        <div className="border-t border-line pt-5"><p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">Step 02 · Personalization</p><h2 className="mt-1 text-2xl font-bold tracking-tight">Compose the experience</h2><p className="mt-2 text-sm text-fg-secondary">Every placeholder becomes an attendee-specific detail at delivery.</p></div>
        <div className="space-y-3 rounded-2xl border border-line bg-canvas p-4"><div><h3 className="text-sm font-semibold">Reusable templates</h3><p className="mt-1 text-xs text-fg-secondary">Save subject and message templates locally in this browser. Recipient data is never stored in a template.</p></div><div className="flex flex-wrap gap-2"><input aria-label="Template name" className={field+" min-w-0 flex-1"} value={templateName} onChange={e=>setTemplateName(e.target.value)} maxLength={80} placeholder="Template name"/><button type="button" className={button} onClick={saveTemplate}>Save template</button></div>{savedTemplates.length>0&&<div className="flex flex-wrap gap-2">{savedTemplates.map((template,index)=><div key={template.name} className="inline-flex items-center rounded-xl border border-line bg-surface"><button type="button" className="px-3 py-2 text-xs font-semibold hover:text-blue-600" onClick={()=>applyTemplate(index)} title="Load saved template">{template.name}</button><button type="button" className="px-2 py-2 text-xs text-red-600" aria-label={"Delete template "+template.name} onClick={()=>deleteTemplate(index)}>×</button></div>)}</div>}</div>
        <label className="block space-y-2 text-sm font-medium">Subject<input className={field} value={subject} onChange={e=>setSubject(e.target.value)} maxLength={998}/></label>
        <div className="space-y-2"><div className="flex flex-wrap items-center justify-between gap-2"><label htmlFor="campaign-message" className="text-sm font-semibold">Message</label><div className="flex items-center gap-3"><span className="text-xs tabular-nums text-fg-secondary">{body.length.toLocaleString()} / 12,000</span><button type="button" className="text-xs font-semibold text-blue-600 underline-offset-4 hover:underline" onClick={()=>setBody(DEFAULT_BODY)}>Restore default</button></div></div><textarea id="campaign-message" aria-label="Campaign message" className={field+" min-h-[360px] resize-y font-mono text-[13px] leading-7"} value={body} onChange={e=>setBody(e.target.value)} maxLength={12000}/><p className="text-xs text-fg-secondary">Tip: use the merge-field chips below to personalize each message automatically.</p></div>
        <div className="flex flex-wrap gap-2">{CAMPAIGN_FIELDS.map(f=><button key={f} type="button" className="rounded-lg border border-line bg-canvas px-2 py-1 font-mono text-xs hover:border-blue-400" onClick={()=>setBody(b=>b+" {{"+f+"}}")}>{"{{"+f+"}}"}</button>)}</div>
        <label className="flex items-start gap-3 rounded-xl border border-line bg-canvas p-4 text-sm"><input className="mt-1 h-4 w-4 shrink-0" type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/><span>I confirm that every recipient registered for this event and expects this email. I have reviewed the personalized pass links.</span></label>
        <button type="button" className={primary+" w-full py-3"} disabled={busy||zohoBusy||!rows.length||!consent||!sender||!name.trim()||!!previewError||(provider==="zoho"&&user.isPrimaryAdmin&&!zoho?.configured)} onClick={()=>void start()}>{busy?"Processing…":"Queue "+rows.length.toLocaleString()+" personalized emails"}</button>
      </section>
      <section className={card+" min-w-0 space-y-4"}>
        <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">Step 03 · Live preview</p><h2 className="mt-1 text-2xl font-bold tracking-tight">See it before you send</h2><p className="mt-1 text-sm text-fg-secondary">Each recipient receives only their own link, never the entire CSV.</p></div>
        {!rows.length?<div className="rounded-2xl border border-dashed border-line p-10 text-center text-sm text-fg-secondary">Upload your recipient CSV to preview the email.</div>:<>
          <div className="flex flex-wrap items-center justify-between gap-2"><button className={button} disabled={previewIndex===0} onClick={()=>setPreviewIndex(i=>i-1)}>Previous</button><span className="text-sm text-fg-secondary">{previewIndex+1} / {rows.length}</span><button className={button} disabled={previewIndex>=rows.length-1} onClick={()=>setPreviewIndex(i=>i+1)}>Next</button></div>
          <div className="overflow-hidden rounded-2xl border border-line"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-canvas p-4 text-sm"><div className="min-w-0"><p className="break-all text-fg-secondary">To: {rows[previewIndex]?.email}</p><p className="mt-2 break-words font-semibold">{previewSubject}</p></div><div className="flex shrink-0 gap-1 rounded-lg border border-line bg-surface p-1"><button type="button" aria-pressed={previewMode==="design"} className={"rounded-md px-2 py-1 text-xs "+(previewMode==="design"?"bg-blue-600 text-white":"text-fg")} onClick={()=>setPreviewMode("design")}>Email design</button><button type="button" aria-pressed={previewMode==="text"} className={"rounded-md px-2 py-1 text-xs "+(previewMode==="text"?"bg-blue-600 text-white":"text-fg")} onClick={()=>setPreviewMode("text")}>Plain text</button></div></div>{previewError?<p role="alert" className="p-5 text-sm text-red-600">{previewError}</p>:previewMode==="design"?<iframe title="Personalized email design preview" sandbox="" referrerPolicy="no-referrer" loading="lazy" className="h-[680px] w-full bg-[#f1f5f9]" srcDoc={campaignHtml(body,rows[previewIndex]??rows[0])}/>:<div className="whitespace-pre-wrap break-words p-5 text-sm leading-relaxed">{previewBody}</div>}</div>
          <h3 className="text-sm font-semibold">Recipient sample</h3><div className="overflow-x-auto rounded-xl border border-line"><table className="w-full text-left text-xs"><thead className="bg-canvas"><tr><th className="p-3">Name</th><th className="p-3">Email</th><th className="p-3">Link</th></tr></thead><tbody>{rows.slice(0,10).map(r=><tr key={r.email} className="border-t border-line"><td className="p-3">{r.name}</td><td className="p-3">{r.email}</td><td className="p-3 text-emerald-600">Valid HTTPS</td></tr>)}</tbody></table></div>
        </>}
        <div className="rounded-2xl bg-canvas p-4 text-sm leading-relaxed text-fg-secondary"><strong className="text-fg">Delivery behavior</strong><p className="mt-2">Campaigns start through the outbound queue and continue independently of this page. Sending speed depends on provider limits and worker capacity. Provider acceptance does not guarantee inbox delivery. Failed or uncertain attempts require review; they are never automatically resent.</p></div>
      </section>
    </div>
    <section className={card+" space-y-4"}><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">Step 04 · Delivery intelligence</p><h2 className="mt-1 text-2xl font-bold tracking-tight">Campaign history</h2></div><div className="flex flex-wrap gap-2"><button type="button" className={button} onClick={exportCampaignSummary} disabled={!visibleCampaigns.length}>Export summary CSV</button><button className={button} onClick={()=>void refresh().catch(e=>setError(e.message))}>Refresh</button></div></div>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_180px]"><label className="block"><span className="sr-only">Search campaigns</span><input type="search" className={field} placeholder="Search campaign or sender..." value={campaignQuery} onChange={e=>setCampaignQuery(e.target.value)}/></label><label className="block"><span className="sr-only">Filter by status</span><select className={field} value={campaignStatus} onChange={e=>setCampaignStatus(e.target.value)}><option value="all">All statuses</option><option value="active">Active</option><option value="paused">Paused</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option></select></label></div>
      {loading?<p className="text-sm text-fg-secondary">Loading campaigns…</p>:campaigns.length===0?<p className="rounded-xl bg-canvas p-5 text-sm text-fg-secondary">No campaigns yet. Create your first event campaign above.</p>:visibleCampaigns.length===0?<p className="rounded-xl bg-canvas p-5 text-sm text-fg-secondary">No campaigns match these filters.</p>:<div className="space-y-3">{visibleCampaigns.map(c=><article key={c.id} className="rounded-2xl border border-line bg-canvas/40 p-5 transition hover:border-blue-300 hover:shadow-sm"><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="break-all font-semibold">{c.name}</h3><p className="mt-1 break-all text-xs text-fg-secondary">{c.sender} · {c.provider==="zoho"?"Zoho CPaaS":"Cloudflare"} · {new Date(c.created_at).toLocaleString()}</p></div><Badge status={c.status}/></div><div className="mt-4 h-2 overflow-hidden rounded-full bg-canvas"><div className="h-full rounded-full bg-blue-600" style={{width:((c.accepted+c.review+c.cancelled)/Math.max(1,c.total)*100)+"%"}}/></div><p className="mt-2 text-xs text-fg-secondary">{c.total} total · {c.pending} pending · {c.sending} sending · {c.accepted} accepted · {c.review} review · {c.cancelled} cancelled</p><div className="mt-4 flex flex-wrap gap-2"><button className={button} onClick={()=>{setSelected(c.id);setDetailPage(0);setDetails([])}}>View recipients</button>{c.status==="active"&&<button className={button} disabled={busy} onClick={()=>void action(c.id,"pause")}>Pause</button>}{c.status==="paused"&&<button className={button} disabled={busy} onClick={()=>void action(c.id,"resume")}>Resume</button>}{["active","paused"].includes(c.status)&&<button className={button+" text-red-600"} disabled={busy} onClick={()=>void action(c.id,"cancel")}>Cancel</button>}{["completed","cancelled"].includes(c.status)&&<button type="button" className={button+" text-red-600"} disabled={busy} onClick={()=>void removeCampaign(c)}>Delete permanently</button>}</div></article>)}</div>}
    </section>
    {selected&&<section className={card+" space-y-4"}><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-semibold">Recipients {current?"— "+current.name:""}</h2><div className="flex flex-wrap gap-2"><button className={button} type="button" onClick={()=>void exportRecipients()}>Export all recipients CSV</button><button className={button} onClick={()=>setSelected(null)}>Close</button></div></div><div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_180px]"><input type="search" aria-label="Search recipients on current page" className={field} placeholder="Search all recipients by email or error" value={recipientQuery} onChange={e=>{setRecipientQuery(e.target.value);setDetailPage(0)}}/><select aria-label="Filter recipient status" className={field} value={recipientStatus} onChange={e=>{setRecipientStatus(e.target.value);setDetailPage(0)}}><option value="all">All recipient statuses</option><option value="pending">Pending</option><option value="sending">Sending</option><option value="accepted">Accepted</option><option value="review">Needs review</option><option value="cancelled">Cancelled</option></select></div><p className="text-xs text-fg-secondary">Showing {visibleRecipients.length} of {recipientTotal.toLocaleString()} matching recipients. Search covers the entire campaign; CSV export downloads the current page.</p><div className="overflow-x-auto rounded-xl border border-line"><table className="w-full text-left text-sm"><thead className="bg-canvas"><tr><th className="p-3">Email</th><th className="p-3">Status</th><th className="p-3">Attempt / error</th></tr></thead><tbody>{visibleRecipients.map(r=><tr key={r.email} className="border-t border-line"><td className="p-3">{r.email}</td><td className="p-3"><Badge status={r.status}/></td><td className="max-w-sm break-words p-3 text-xs text-fg-secondary">{r.error??(r.attempted_at?new Date(r.attempted_at).toLocaleString():"—")}</td></tr>)}</tbody></table>{detailLoading&&<p className="p-3 text-sm text-fg-secondary">Loading recipients…</p>}</div><div className="flex items-center justify-between gap-3"><button className={button} disabled={detailPage===0||detailLoading} onClick={()=>setDetailPage(p=>p-1)}>Previous</button><span className="text-sm">Page {detailPage+1}</span><button className={button} disabled={detailLoading||details.length<100||detailPage>=99||((detailPage+1)*100>=recipientTotal)} onClick={()=>setDetailPage(p=>p+1)}>Next</button></div></section>}
  </div>;
}
