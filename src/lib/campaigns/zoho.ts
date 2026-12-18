import { getDatabaseConfig } from "@/db/with-database";
import { isOffWorkers } from "@/lib/runtime";

export const ZOHO_REGIONS = ["in","com","eu","com.au","jp","com.cn"] as const;
export type ZohoRegion = typeof ZOHO_REGIONS[number];
type Credential = { sender:string; region:ZohoRegion; encrypted_key:string; validated_at:number };
type ZohoEnv = CloudflareEnv & { ZOHO_CAMPAIGN_ENCRYPTION_KEY?:string };
function db(env:CloudflareEnv) {
  if(isOffWorkers(env)||getDatabaseConfig(env).driver!=="d1") throw new Error("Zoho campaigns require Cloudflare Workers and D1");
  return env.DB_PRIMARY??env.DB;
}
export function zohoEncryptionReady(env:CloudflareEnv) { return ((env as ZohoEnv).ZOHO_CAMPAIGN_ENCRYPTION_KEY?.length??0)>=32; }
async function key(env:CloudflareEnv) {
  if(!zohoEncryptionReady(env)) throw new Error("Zoho credential encryption is not configured");
  const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode((env as ZohoEnv).ZOHO_CAMPAIGN_ENCRYPTION_KEY));
  return crypto.subtle.importKey("raw",digest,"AES-GCM",false,["encrypt","decrypt"]);
}
const b64=(value:Uint8Array)=>btoa(Array.from(value,x=>String.fromCharCode(x)).join(""));
const unb64=(value:string)=>Uint8Array.from(atob(value),x=>x.charCodeAt(0));
export async function getZohoDomainStatus(env:CloudflareEnv,hostname:string) {
  const records=await db(env).prepare("SELECT sender,region,validated_at FROM campaign_zoho_credentials WHERE substr(sender,instr(sender,'@')+1)=? ORDER BY validated_at DESC LIMIT 20").bind(hostname.toLowerCase()).all<{sender:string;region:string;validated_at:number}>();
  return {configured:records.results.length>0,senders:records.results.map(row=>({sender:row.sender,region:row.region,validatedAt:row.validated_at}))};
}
export async function getZohoStatus(env:CloudflareEnv,sender:string) {
  const row=await db(env).prepare("SELECT sender,region,validated_at FROM campaign_zoho_credentials WHERE sender=?").bind(sender.toLowerCase()).first<Pick<Credential,"sender"|"region"|"validated_at">>();
  return {configured:!!row,region:row?.region??null,validatedAt:row?.validated_at??null,encryptionReady:zohoEncryptionReady(env)};
}
export function normalizeZohoToken(value:string) {
  const token=value.trim().replace(/^zoho-enczapikey\s+/i,"");
  if(token.length<10||token.length>2000||/\s|[\x00-\x1f\x7f]/.test(token)) throw new Error("Enter a valid Zoho Send Mail API token");
  return token;
}
export async function sendZohoTransactional(input:{region:ZohoRegion;token:string;from:string;to:string|string[];cc?:string[];bcc?:string[];subject:string;text:string;html:string;reference:string}) {
  if(!ZOHO_REGIONS.includes(input.region)) throw new Error("Unsupported Zoho data center");
  let response:Response;
  try {
    response=await fetch("https://cpaas.zoho."+input.region+"/v1.1/email",{
      method:"POST",redirect:"manual",signal:AbortSignal.timeout(20000),
      headers:{"Authorization":"Zoho-enczapikey "+normalizeZohoToken(input.token),"Content-Type":"application/json","Accept":"application/json"},
      body:JSON.stringify({from:{address:input.from},to:(Array.isArray(input.to)?input.to:[input.to]).map(address=>({email_address:{address}})),...(input.cc?.length?{cc:input.cc.map(address=>({email_address:{address}}))}:{}),...(input.bcc?.length?{bcc:input.bcc.map(address=>({email_address:{address}}))}:{}),subject:input.subject,textbody:input.text,htmlbody:input.html,client_reference:input.reference,track_opens:false,track_clicks:false})
    });
  } catch { throw new Error("Zoho connection interrupted; check provider logs before retrying"); }
  const result=await response.json().catch(()=>null) as {request_id?:string;data?:Array<{code?:string}>;error?:unknown}|null;
  if(!response.ok||!result||result.error) {
    // Never expose provider payloads that may echo credentials or recipient data.
    if(response.status===401||response.status===403) throw new Error("Zoho rejected the token or sending permission; check the API key, region and Agent");
    if(response.status===429) throw new Error("Zoho rate or credit limit reached; check your provider dashboard");
    throw new Error("Zoho did not accept this email (HTTP "+response.status+"); check domain verification, Agent and credits");
  }
  if(typeof result.request_id!=="string"||!result.request_id) throw new Error("Zoho acceptance is uncertain; check provider logs before retrying");
  return {messageId:result.request_id};
}
export async function validateAndSaveZoho(env:CloudflareEnv,sender:string,region:ZohoRegion,rawToken:string) {
  sender=sender.toLowerCase();
  const token=normalizeZohoToken(rawToken);
  const encryptionKey=await key(env);
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const ciphertext=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:new TextEncoder().encode(sender+"|"+region)},encryptionKey,new TextEncoder().encode(token));
  // The operator explicitly requests one self-addressed transactional connection test.
  await sendZohoTransactional({region,token,from:sender,to:sender,subject:"Mail — Zoho connection test",text:"Your requested Zoho CPaaS connection test was submitted.",html:"<p>Your requested Zoho CPaaS connection test was submitted.</p>",reference:crypto.randomUUID()});
  await db(env).prepare("INSERT INTO campaign_zoho_credentials(sender,region,encrypted_key,validated_at) VALUES(?,?,?,?) ON CONFLICT(sender) DO UPDATE SET region=excluded.region,encrypted_key=excluded.encrypted_key,validated_at=excluded.validated_at").bind(sender,region,b64(iv)+"."+b64(new Uint8Array(ciphertext)),Date.now()).run();
  return getZohoStatus(env,sender);
}
export async function removeZoho(env:CloudflareEnv,sender:string) {
  await db(env).prepare("DELETE FROM campaign_zoho_credentials WHERE sender=?").bind(sender.toLowerCase()).run();
}
export async function loadZoho(env:CloudflareEnv,sender:string) {
  const row=await db(env).prepare("SELECT * FROM campaign_zoho_credentials WHERE sender=?").bind(sender.toLowerCase()).first<Credential>();
  if(!row) throw new Error("Configure and validate Zoho CPaaS for this sender first");
  try {
    const [iv,data]=row.encrypted_key.split(".");
    const decrypted=await crypto.subtle.decrypt({name:"AES-GCM",iv:unb64(iv),additionalData:new TextEncoder().encode(row.sender+"|"+row.region)},await key(env),unb64(data));
    return {region:row.region,token:new TextDecoder().decode(decrypted)};
  }catch{throw new Error("Zoho credential cannot be decrypted; reconnect the sender");}
}
