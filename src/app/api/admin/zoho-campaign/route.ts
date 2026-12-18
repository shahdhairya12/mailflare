import { z } from "zod";
import { getEnv } from "@/lib/cloudflare";
import { requireSessionUser } from "@/lib/api/auth";
import { isPrimaryAdmin } from "@/lib/auth/admin";
import { hasValidSessionMutationOrigin } from "@/lib/auth/origin";
import { getAuthorizedSenderAddress } from "@/lib/email/sender";
import { readJsonBody } from "@/lib/http/request";
import { ZOHO_REGIONS,getZohoStatus,validateAndSaveZoho,removeZoho } from "@/lib/campaigns/zoho";

const senderSchema=z.object({mailboxId:z.string().min(1).max(200),from:z.string().email().max(254)});
const saveSchema=senderSchema.extend({region:z.enum(ZOHO_REGIONS),apiKey:z.string().min(10).max(2100),confirmTest:z.literal(true)});
const json=(value:unknown,status=200)=>Response.json(value,{status,headers:{"Cache-Control":"no-store"}});
async function handle(request:Request) {
  const env=getEnv(),auth=await requireSessionUser(env,request);
  if(auth.error)return auth.error;
  if(!isPrimaryAdmin(auth.user))return json({error:"Only the primary administrator can manage Zoho credentials"},403);
  if(request.method!=="GET"&&!hasValidSessionMutationOrigin(request))return json({error:"Invalid origin"},403);
  try{
    const query=new URL(request.url).searchParams;
    const raw=request.method==="GET"?{mailboxId:query.get("mailboxId"),from:query.get("from")}:await readJsonBody(request,8192);
    const sender=senderSchema.parse(raw);
    await getAuthorizedSenderAddress(env,{userId:auth.user.id,...sender});
    if(request.method==="PUT"){
      const input=saveSchema.parse(raw);
      return json(await validateAndSaveZoho(env,input.from,input.region,input.apiKey));
    }
    if(request.method==="DELETE")await removeZoho(env,sender.from);
    return json(await getZohoStatus(env,sender.from));
  }catch(error){
    return json({error:error instanceof z.ZodError?"Choose a valid sender, data center and API token, and confirm the test":error instanceof Error?error.message:"Zoho setup failed"},400);
  }
}
export const GET=handle;
export const PUT=handle;
export const DELETE=handle;
