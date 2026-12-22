import { NextResponse } from "next/server";
import { and, desc, eq, gt, ne } from "drizzle-orm";
import { getDb } from "@/db";
import { sessions } from "@/db/schema";
import { getEnv } from "@/lib/cloudflare";
import { requireSessionUser } from "@/lib/api/auth";
import { getSessionFromToken, getSessionTokenFromRequestHeaders } from "@/lib/auth/session";
import { hasValidSessionMutationOrigin } from "@/lib/auth/origin";

const headers = {"Cache-Control":"no-store"};

export async function GET(request:Request) {
 const env=getEnv();
 const auth=await requireSessionUser(env,request);
 if(auth.error)return auth.error;
 const current=await getSessionFromToken(env,getSessionTokenFromRequestHeaders(request));
 if(!current||current.userId!==auth.user.id)return NextResponse.json({error:"Unauthorized"},{status:401,headers});
 const db=getDb({DB:env.DB_PRIMARY??env.DB});
 const rows=await db.select({id:sessions.id,createdAt:sessions.createdAt,expiresAt:sessions.expiresAt}).from(sessions).where(and(eq(sessions.userId,auth.user.id),gt(sessions.expiresAt,new Date()))).orderBy(desc(sessions.createdAt)).limit(100);
 return NextResponse.json({sessions:rows.map(row=>({...row,current:row.id===current.id}))},{headers});
}

export async function DELETE(request:Request) {
 const env=getEnv();
 const auth=await requireSessionUser(env,request);
 if(auth.error)return auth.error;
 if(!hasValidSessionMutationOrigin(request))return NextResponse.json({error:"Invalid origin"},{status:403,headers});
 const current=await getSessionFromToken(env,getSessionTokenFromRequestHeaders(request));
 if(!current||current.userId!==auth.user.id)return NextResponse.json({error:"Unauthorized"},{status:401,headers});
 const id=new URL(request.url).searchParams.get("id");
 if(!id||id.length>128||id===current.id)return NextResponse.json({error:"Choose another session"},{status:400,headers});
 const db=getDb({DB:env.DB_PRIMARY??env.DB});
 await db.delete(sessions).where(and(eq(sessions.userId,auth.user.id),ne(sessions.id,current.id),id==="all-other"?undefined:eq(sessions.id,id)));
 return NextResponse.json({ok:true},{headers});
}
