import { NextResponse } from "next/server";
import { z } from "zod";
import { getEnv } from "@/lib/cloudflare";
import { requireSessionUser } from "@/lib/api/auth";
import { hasValidSessionMutationOrigin } from "@/lib/auth/origin";
import { readJsonBody } from "@/lib/http/request";
import { RequestBodyTooLargeError } from "@/lib/http/errors";
import { listCampaigns, campaignDetails, createCampaign, changeCampaign, deleteCampaign, campaignReportCsv } from "@/lib/campaigns/service";

const createSchema=z.object({id:z.string().uuid(),name:z.string().min(1).max(120),mailboxId:z.string().min(1).max(200),from:z.string().email().max(254),csv:z.string().min(1),subject:z.string().min(1).max(998),body:z.string().min(1).max(12000),consent:z.literal(true),provider:z.enum(["cloudflare","zoho"]).optional()});
const actionSchema=z.object({id:z.string().uuid(),action:z.enum(["pause","resume","cancel"])});
const fail=(error:unknown,status=400)=>NextResponse.json({error:error instanceof Error?error.message:"Campaign request failed"},{status});
async function authorize(request:Request){
  const env=getEnv();
  const auth=await requireSessionUser(env,request);
  if(auth.error) return {env,user:null,error:auth.error};
  if(request.method!=="GET"&&!hasValidSessionMutationOrigin(request))return {env,user:null,error:NextResponse.json({error:"Invalid origin"},{status:403})};
  if(auth.user.role!=="admin") return {env,user:null,error:NextResponse.json({error:"Bulk campaigns are available to administrators only"},{status:403})};
  return {env,user:auth.user,error:null};
}
export async function GET(request:Request){
  const {env,user,error}=await authorize(request);
  if(error || !user) return error ?? NextResponse.json({error:"Unauthorized"},{status:401});
  try{
    const url=new URL(request.url),id=url.searchParams.get("id");
    if(id){
      const parsed=z.string().uuid().safeParse(id);
      if(!parsed.success) return fail("Invalid campaign ID");
      if(url.searchParams.get("format")==="csv"){
        const content=await campaignReportCsv(env,user.id,id);
        if(content===null)return NextResponse.json({error:"Campaign not found"},{status:404});
        return new Response(content,{status:200,headers:{"Content-Type":"text/csv; charset=utf-8","Content-Disposition":'attachment; filename="campaign-recipients.csv"',"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
      }
      const page=Math.max(0,Math.min(99,Math.floor(Number(url.searchParams.get("page"))||0)));
      const search=(url.searchParams.get("search")??"").slice(0,180);
      const status=url.searchParams.get("status")??"all";
      const details=await campaignDetails(env,user.id,id,page,search,status);
      return details?NextResponse.json(details,{headers:{"Cache-Control":"no-store"}}):NextResponse.json({error:"Campaign not found"},{status:404});
    }
    return NextResponse.json(await listCampaigns(env,user.id),{headers:{"Cache-Control":"no-store"}});
  }catch(error){return fail(error,503);}
}
export async function POST(request:Request){
  const {env,user,error}=await authorize(request);
  if(error || !user) return error ?? NextResponse.json({error:"Unauthorized"},{status:401});
  try{
    const parsed=createSchema.safeParse(await readJsonBody(request,3*1024*1024));
    if(!parsed.success) return NextResponse.json({error:"Invalid campaign fields; check sender, subject, CSV and consent"},{status:400});
    return NextResponse.json(await createCampaign(env,user.id,parsed.data),{status:201});
  }catch(error){return fail(error,error instanceof RequestBodyTooLargeError?413:400);}
}
export async function PATCH(request:Request){
  const {env,user,error}=await authorize(request);
  if(error || !user) return error ?? NextResponse.json({error:"Unauthorized"},{status:401});
  try{
    const parsed=actionSchema.safeParse(await readJsonBody(request,4096));
    if(!parsed.success) return NextResponse.json({error:"Invalid campaign action"},{status:400});
    await changeCampaign(env,user.id,parsed.data.id,parsed.data.action);
    return NextResponse.json({ok:true});
  }catch(error){return fail(error);}
}

export async function DELETE(request:Request){
  const {env,user,error}=await authorize(request);
  if(error || !user) return error ?? NextResponse.json({error:"Unauthorized"},{status:401});
  try{
    const id=new URL(request.url).searchParams.get("id");
    const parsed=z.string().uuid().safeParse(id);
    if(!parsed.success)return fail("Invalid campaign ID");
    await deleteCampaign(env,user.id,parsed.data);
    return NextResponse.json({ok:true},{headers:{"Cache-Control":"no-store"}});
  }catch(error){return fail(error);}
}
