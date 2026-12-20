import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { getDatabaseConfig } from "@/db/with-database";
import { isOffWorkers } from "@/lib/runtime";
import { sendEmail } from "@/lib/email/send";
import { getAuthorizedSenderAddress } from "@/lib/email/sender";
import { getOutboundProviderConfig } from "@/lib/email/outbound-provider";
import { loadZoho,sendZohoTransactional } from "./zoho";
import { assertNoSuppressedRecipients } from "@/lib/deliverability/suppression";
import { CAMPAIGN_DAILY_LIMIT, parseCampaignCsv, validateCampaignTemplates, renderCampaignTemplate, campaignHtml, campaignText, type CampaignRecipient } from "./csv";

export function campaignDatabase(env: CloudflareEnv): D1Database {
  if (isOffWorkers(env) || getDatabaseConfig(env).driver !== "d1") throw new Error("Bulk campaigns currently require Cloudflare Workers and D1");
  return env.DB_PRIMARY ?? env.DB;
}
type Campaign = { id: string; user_id: string; mailbox_id: string; sender: string; name: string; subject: string; body: string; status: string; created_at: number };
type Counts = { total: number; pending: number; sending: number; accepted: number; review: number; cancelled: number };
type Row = { id: string; campaign_id: string; email: string; fields: string; status: string; attempted_at: number | null; message_id: string | null; error: string | null };
const COUNT_SQL = "COUNT(r.id) AS total, SUM(CASE WHEN r.status='pending' THEN 1 ELSE 0 END) AS pending, SUM(CASE WHEN r.status='sending' THEN 1 ELSE 0 END) AS sending, SUM(CASE WHEN r.status='accepted' THEN 1 ELSE 0 END) AS accepted, SUM(CASE WHEN r.status='review' THEN 1 ELSE 0 END) AS review, SUM(CASE WHEN r.status='cancelled' THEN 1 ELSE 0 END) AS cancelled";
export async function listCampaigns(env: CloudflareEnv, userId: string) {
  const db = campaignDatabase(env);
  const campaigns = await db.prepare("SELECT c.id,c.name,c.sender,c.status,c.created_at,COALESCE((SELECT provider FROM campaign_delivery_providers WHERE campaign_id=c.id),'cloudflare') AS provider," + COUNT_SQL + " FROM mail_campaigns c LEFT JOIN mail_campaign_recipients r ON r.campaign_id=c.id WHERE c.user_id=? GROUP BY c.id ORDER BY c.created_at DESC LIMIT 50").bind(userId).all<Pick<Campaign,"id"|"name"|"sender"|"status"|"created_at"> & Counts>();
  const usage = await db.prepare("SELECT COUNT(*) AS used FROM mail_campaign_recipients WHERE attempted_at>=?").bind(Date.now()-86400000).first<{used:number}>();
  return { campaigns: campaigns.results, dailyLimit: CAMPAIGN_DAILY_LIMIT, attemptsLast24Hours: usage?.used ?? 0 };
}
export async function campaignDetails(env: CloudflareEnv, userId: string, id: string, page: number, search="", status="all") {
  const db = campaignDatabase(env);
  const c = await db.prepare("SELECT id,name,sender,status,created_at,subject,body FROM mail_campaigns WHERE id=? AND user_id=?").bind(id,userId).first<Omit<Campaign,"user_id"|"mailbox_id">>();
  if (!c) return null;
  const term=search.trim().toLowerCase().slice(0,180);
  const safeTerm=term.replace(/[%_\\]/g, char=>"\\"+char);
  const statusFilter=["pending","sending","accepted","review","cancelled"].includes(status)?status:null;
  const where="campaign_id=?"+(term?" AND (LOWER(email) LIKE ? ESCAPE '\\' OR LOWER(COALESCE(error,'')) LIKE ? ESCAPE '\\')":"")+(statusFilter?" AND status=?":"");
  const args:(string|number)[]=[id];
  if(term)args.push("%"+safeTerm+"%","%"+safeTerm+"%");
  if(statusFilter)args.push(statusFilter);
  const total=await db.prepare("SELECT COUNT(*) AS count FROM mail_campaign_recipients WHERE "+where).bind(...args).first<{count:number}>();
  const rows=await db.prepare("SELECT email,status,attempted_at,message_id,error FROM mail_campaign_recipients WHERE "+where+" ORDER BY id LIMIT 100 OFFSET ?").bind(...args,page*100).all<Pick<Row,"email"|"status"|"attempted_at"|"message_id"|"error">>();
  return {campaign:c,recipients:rows.results,page,total:total?.count??0};
}
/** Full, owner-scoped delivery report; deliberately excludes private pass links.
 * Formula-like CSV content is escaped for spreadsheet safety.
 */
export async function campaignReportCsv(env:CloudflareEnv,userId:string,id:string):Promise<string|null> {
  const db=campaignDatabase(env);
  const campaign=await db.prepare("SELECT id,name FROM mail_campaigns WHERE id=? AND user_id=?").bind(id,userId).first<{id:string;name:string}>();
  if(!campaign)return null;
  const csvCell=(value:unknown)=>{
    let text=String(value??"").replace(/[\r\n\t]+/g," ");
    if(/^[=+\-@]/.test(text))text="'"+text;
    return '"'+text.replace(/"/g,'""')+'"';
  };
  const output=["email,status,attempted_at,error"];
  const chunk=500;
  for(let offset=0;offset<10000;offset+=chunk){
    const data=await db.prepare("SELECT email,status,attempted_at,error FROM mail_campaign_recipients WHERE campaign_id=? ORDER BY id LIMIT ? OFFSET ?").bind(id,chunk,offset).all<Pick<Row,"email"|"status"|"attempted_at"|"error">>();
    for(const row of data.results)output.push([row.email,row.status,row.attempted_at?new Date(row.attempted_at).toISOString():"",row.error??""].map(csvCell).join(","));
    if(data.results.length<chunk)break;
  }
  return "\uFEFF"+output.join("\r\n")+"\r\n";
}
export async function createCampaign(env: CloudflareEnv, userId: string, input: {id:string;name:string;mailboxId:string;from:string;csv:string;subject:string;body:string;consent:boolean;provider?:"cloudflare"|"zoho"}) {
  const db = campaignDatabase(env);
  if (!input.consent) throw new Error("Confirm the recipients registered for this event and expect these emails");
  if (!/^[a-f0-9-]{36}$/i.test(input.id) || !input.name.trim() || input.name.length>120) throw new Error("Invalid campaign ID or name");
  const previous = await db.prepare("SELECT id FROM mail_campaigns WHERE id=? AND user_id=?").bind(input.id,userId).first();
  if (previous) { await wakeCampaign(env, input.id); return { id:input.id }; }
  const { recipients, duplicates } = parseCampaignCsv(input.csv);
  validateCampaignTemplates(input.subject,input.body,recipients);
  const sender = await getAuthorizedSenderAddress(env,{userId,from:input.from,mailboxId:input.mailboxId});
  if(input.provider==="zoho") await loadZoho(env,input.from);
  else if((await getOutboundProviderConfig(env,sender.fromAddr)).provider!=="cloudflare") throw new Error("Select a domain configured for Cloudflare Email Sending, or choose Zoho");
  const payload = JSON.stringify(recipients);
  if (new TextEncoder().encode(payload).byteLength > 1800000) throw new Error("Expanded recipient data is too large; split the CSV into smaller files");
  await db.batch([
    db.prepare("INSERT INTO mail_campaigns(id,user_id,mailbox_id,sender,name,subject,body,status,created_at) VALUES(?,?,?,?,?,?,?,'active',?)").bind(input.id,userId,sender.mailboxId,input.from.trim(),input.name.trim(),input.subject,input.body,Date.now()),
    db.prepare("INSERT INTO mail_campaign_recipients(id,campaign_id,email,fields) SELECT ? || ':' || printf('%06d',CAST(key AS INTEGER)),?,json_extract(value,'$.email'),value FROM json_each(?)").bind(input.id,input.id,payload)
    ,...(input.provider==="zoho"?[db.prepare("INSERT INTO campaign_delivery_providers(campaign_id,provider) VALUES(?,'zoho')").bind(input.id)]:[])
  ]);
  await wakeCampaign(env, input.id);
  return {id:input.id,total:recipients.length,duplicates};
}
export async function changeCampaign(env: CloudflareEnv,userId:string,id:string,action:"pause"|"resume"|"cancel") {
  const db=campaignDatabase(env);
  const target=action==="pause"?"paused":action==="resume"?"active":"cancelled";
  const result=await db.prepare("UPDATE mail_campaigns SET status=? WHERE id=? AND user_id=? AND status IN ('active','paused')").bind(target,id,userId).run();
  if (!result.meta.changes) throw new Error("Campaign is not available for this action");
  if(action==="resume") await wakeCampaign(env, id);
  if(action==="cancel") await db.prepare("UPDATE mail_campaign_recipients SET status='cancelled' WHERE campaign_id=? AND status='pending'").bind(id).run();
}
/** Delete only settled campaigns after their rolling quota window has elapsed.
 * A guarded parent delete cascades recipient and provider rows atomically.
 * Retaining recent attempted rows is required for the global 24-hour limit.
 */
export async function deleteCampaign(env:CloudflareEnv,userId:string,id:string) {
  const db=campaignDatabase(env);
  const cutoff=Date.now()-86400000;
  const result=await db.prepare("DELETE FROM mail_campaigns WHERE id=? AND user_id=? AND status IN ('completed','cancelled') AND NOT EXISTS (SELECT 1 FROM mail_campaign_recipients WHERE campaign_id=? AND (status IN ('pending','sending') OR attempted_at>=?))").bind(id,userId,id,cutoff).run();
  if(!result.meta.changes) throw new Error("Campaign cannot be deleted. Only your completed or cancelled campaigns without pending sends or attempts in the last 24 hours are eligible.");
}

async function finishCampaign(db:D1Database,id:string) {
  await db.prepare("UPDATE mail_campaigns SET status='completed' WHERE id=? AND status IN ('active','paused') AND NOT EXISTS(SELECT 1 FROM mail_campaign_recipients WHERE campaign_id=? AND status IN ('pending','sending'))").bind(id,id).run();
}
/** Wake messages are hints; the database claim is the source of truth. Cron recovers lost hints. */
export async function wakeCampaign(env:CloudflareEnv,id:string) {
  try { await env.OUTBOUND_QUEUE.send({kind:"campaign.send",campaignId:id}); }
  catch(error) { console.error("Campaign queue wake failed; scheduled recovery will retry",error); }
}
export async function runCampaignTick(env:CloudflareEnv) {
  if(isOffWorkers(env) || getDatabaseConfig(env).driver!=="d1") return;
  const db=campaignDatabase(env);
  const now=Date.now();
  await db.batch([
    db.prepare("UPDATE mail_campaigns SET status='paused' WHERE status='active' AND EXISTS(SELECT 1 FROM mail_campaign_recipients r WHERE r.campaign_id=mail_campaigns.id AND r.status='sending' AND r.attempted_at<?)").bind(now-15*60*1000),
    db.prepare("UPDATE mail_campaign_recipients SET status='review',error='Interrupted attempt; verify delivery before sending again' WHERE status='sending' AND attempted_at<?").bind(now-15*60*1000),
    db.prepare("UPDATE mail_campaign_recipients SET status='cancelled' WHERE status='pending' AND campaign_id IN (SELECT id FROM mail_campaigns WHERE status='cancelled')"),
    db.prepare("UPDATE mail_campaigns SET status='completed' WHERE status IN ('active','paused') AND NOT EXISTS(SELECT 1 FROM mail_campaign_recipients r WHERE r.campaign_id=mail_campaigns.id AND r.status IN ('pending','sending'))")
  ]);
  const active=await db.prepare("SELECT c.id FROM mail_campaigns c WHERE c.status='active' AND EXISTS(SELECT 1 FROM mail_campaign_recipients r WHERE r.campaign_id=c.id AND r.status='pending') AND NOT EXISTS(SELECT 1 FROM mail_campaign_recipients r WHERE r.campaign_id=c.id AND r.status='sending') AND (SELECT COUNT(*) FROM mail_campaign_recipients WHERE attempted_at>=?)<? ORDER BY c.created_at LIMIT 20").bind(now-86400000,CAMPAIGN_DAILY_LIMIT).all<{id:string}>();
  for(const c of active.results) await wakeCampaign(env,c.id);
}

/** One recipient per wake: keeps work bounded and preserves the atomic rolling quota and duplicate guard. */
export async function processCampaignQueue(env:CloudflareEnv,campaignId:string) {
  const db=campaignDatabase(env);
  const row=await db.prepare("UPDATE mail_campaign_recipients SET status='sending',attempted_at=? WHERE id=(SELECT r.id FROM mail_campaign_recipients r JOIN mail_campaigns c ON c.id=r.campaign_id WHERE r.campaign_id=? AND r.status='pending' AND c.status='active' AND NOT EXISTS(SELECT 1 FROM mail_campaign_recipients s WHERE s.campaign_id=c.id AND s.status='sending') ORDER BY r.id LIMIT 1) AND status='pending' AND (SELECT COUNT(*) FROM mail_campaign_recipients WHERE attempted_at>=?)<? RETURNING *").bind(Date.now(),campaignId,Date.now()-86400000,CAMPAIGN_DAILY_LIMIT).first<Row>();
  if(!row) return;
    const c=await db.prepare("SELECT * FROM mail_campaigns WHERE id=?").bind(row.campaign_id).first<Campaign>();
    if(!c) return;
    if(c.status!=="active"){
      await db.prepare("UPDATE mail_campaign_recipients SET status=?,attempted_at=NULL WHERE id=? AND status='sending'").bind(c.status==="cancelled"?"cancelled":"pending",row.id).run();
      return;
    }
    try{
      const [owner]=await getDb(env).select({role:users.role,disabled:users.disabled,deletedAt:users.deletedAt}).from(users).where(eq(users.id,c.user_id)).limit(1);
      if(!owner || owner.role!=="admin" || owner.disabled || owner.deletedAt) throw new Error("Campaign owner is no longer an active administrator");
      const sender=await getAuthorizedSenderAddress(env,{userId:c.user_id,mailboxId:c.mailbox_id,from:c.sender});
      const recipient=JSON.parse(row.fields) as CampaignRecipient;
      const provider=await db.prepare("SELECT provider FROM campaign_delivery_providers WHERE campaign_id=?").bind(c.id).first<{provider:string}>();
      const content={subject:renderCampaignTemplate(c.subject,recipient),text:campaignText(c.body,recipient),html:campaignHtml(c.body,recipient)};
      let result:{messageId:string};
      if(provider?.provider==="zoho"){
        await assertNoSuppressedRecipients(env,sender.fromAddr,[recipient.email]);
        const credentials=await loadZoho(env,c.sender);
        result=await sendZohoTransactional({...credentials,from:c.sender,to:recipient.email,...content,reference:row.id});
      } else {
        if((await getOutboundProviderConfig(env,sender.fromAddr)).provider!=="cloudflare") throw new Error("Sender is no longer configured for Cloudflare");
        result=await sendEmail(env,{userId:c.user_id,mailboxId:c.mailbox_id,from:c.sender,to:recipient.email,...content,automatic:true});
      }
      await db.prepare("UPDATE mail_campaign_recipients SET status='accepted',message_id=?,error=NULL WHERE id=? AND status='sending'").bind(result.messageId,row.id).run();
    }catch(error){
      // Never guess whether a provider received an interrupted attempt. Stop this campaign
      // until its owner reviews the error; continue only with remaining unsent recipients.
      await db.batch([
        db.prepare("UPDATE mail_campaign_recipients SET status='review',error=? WHERE id=? AND status='sending'").bind((error instanceof Error?error.message:"Unknown send error").slice(0,500),row.id),
        db.prepare("UPDATE mail_campaigns SET status='paused' WHERE id=? AND status='active'").bind(c.id)
      ]);
    }
    await finishCampaign(db,c.id);
    const next=await db.prepare("SELECT c.id FROM mail_campaigns c WHERE c.id=? AND c.status='active' AND EXISTS(SELECT 1 FROM mail_campaign_recipients r WHERE r.campaign_id=c.id AND r.status='pending') AND (SELECT COUNT(*) FROM mail_campaign_recipients WHERE attempted_at>=?)<?").bind(c.id,Date.now()-86400000,CAMPAIGN_DAILY_LIMIT).first();
    if(next) await wakeCampaign(env,c.id);
}
