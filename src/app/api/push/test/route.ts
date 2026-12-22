import { NextResponse } from "next/server";
import { z } from "zod";
import { getEnv } from "@/lib/cloudflare";
import { requireSessionUser } from "@/lib/api/auth";
import { getSessionFromToken, getSessionTokenFromRequestHeaders } from "@/lib/auth/session";
import { hasValidSessionMutationOrigin } from "@/lib/auth/origin";
import { isSupportedPushEndpoint, sendDeviceTestPush } from "@/lib/push/server";

const schema = z.object({ endpoint: z.string().url().max(4096) });

export async function POST(request: Request) {
	if (!hasValidSessionMutationOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
	const env = getEnv();
	const auth = await requireSessionUser(env, request);
	if (auth.error) return auth.error;
	const session = await getSessionFromToken(env, getSessionTokenFromRequestHeaders(request));
	if (!session || session.userId !== auth.user.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	const parsed = schema.safeParse(await request.json().catch(() => null));
	if (!parsed.success || !isSupportedPushEndpoint(parsed.data.endpoint)) return NextResponse.json({ error: "Invalid device" }, { status: 400 });
	// Separate namespace key from login requests. No arbitrary message, recipient or URL is accepted.
	if (!env.LOGIN_RATE_LIMIT) return NextResponse.json({ error: "Test service temporarily unavailable" }, { status: 503 });
	const allowed = await env.LOGIN_RATE_LIMIT.limit({ key: "push-test:" + auth.user.id }).catch(() => ({ success: false }));
	if (!allowed.success) return NextResponse.json({ error: "Too many tests. Try again later." }, { status: 429 });
	const result = await sendDeviceTestPush(env, auth.user.id, session.id, parsed.data.endpoint);
	return NextResponse.json(result, { status: result.ok ? 200 : 502 });
}
