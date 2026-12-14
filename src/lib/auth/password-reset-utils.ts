import type { Translator } from "@/lib/i18n/utils";

export function escapeHtml(value: string): string {
	return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function buildPasswordResetEmail(
	t: Translator,
	{ email, appName, link, minutes }: { email: string; appName: string; link: string; minutes: number },
): { subject: string; text: string; html: string } {
	const ignore = t("auth.resetMail.ignore");
	const subject = t("auth.resetMail.subject", { appName });
	const intro = escapeHtml(t("auth.resetMail.intro", { email: "__MAILFLARE_ACCOUNT__", appName })).replace("__MAILFLARE_ACCOUNT__", `<b>${escapeHtml(email)}</b>`);
	const instructions = escapeHtml(t("auth.resetMail.instructions", { minutes }));
	const safeLink = escapeHtml(link);
	return {
		subject: t("auth.resetMail.subject", { appName }),
		text: [
			t("auth.resetMail.intro", { email, appName }),
			"",
			t("auth.resetMail.instructions", { minutes }),
			link,
			"",
			ignore,
		].join("\n"),
		html: `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:0;background:#f1f5f9;color:#172033;font-family:Arial,Helvetica,sans-serif;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f1f5f9;"><tr><td align="center" style="padding:32px 12px;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border:1px solid #dbe4ef;border-radius:20px;"><tr><td style="padding:28px 32px;background:#102347;color:#ffffff;border-radius:20px 20px 0 0;"><p style="margin:0;font-size:23px;font-weight:bold;">${escapeHtml(appName)}</p><p style="margin:6px 0 0;font-size:13px;color:#dbeafe;">${escapeHtml(subject)}</p></td></tr><tr><td style="padding:32px;"><h1 style="margin:0 0 18px;font-size:26px;line-height:1.3;color:#172033;">${escapeHtml(subject)}</h1><p style="font-size:15px;line-height:1.7;margin:0 0 18px;">${intro}</p><p style="font-size:15px;line-height:1.7;margin:0 0 24px;">${instructions}</p><table role="presentation" cellspacing="0" cellpadding="0"><tr><td bgcolor="#1d4ed8" style="border-radius:10px;"><a href="${safeLink}" style="display:inline-block;padding:15px 24px;color:#ffffff;font-weight:bold;font-size:15px;text-decoration:none;">${escapeHtml(subject)}</a></td></tr></table><p style="margin:24px 0 0;font-size:12px;line-height:1.7;word-break:break-all;"><a href="${safeLink}" style="color:#1d4ed8;">${safeLink}</a></p><p style="margin:24px 0 0;padding:16px;background:#f1f5f9;border:1px solid #e2e8f0;border-radius:10px;font-size:13px;line-height:1.7;color:#334155;">${escapeHtml(ignore)}</p></td></tr><tr><td style="border-top:1px solid #e2e8f0;padding:20px 32px;color:#64748b;font-size:12px;">${escapeHtml(appName)}</td></tr></table></td></tr></table></body></html>`,
	};
}

/**
 * The origin a reset link may point at. The link carries a live credential, so it must never come from
 * a header the requester controls. APP_URL wins. Without it, Workers still know their public origin
 * (the edge rejects other Host values), but the self-hosted server builds `request.url` from the Host
 * header, so there is no trusted origin and the caller must not send the mail.
 */
export function trustedResetOrigin(env: { APP_URL?: string; MAILFLARE_RUNTIME?: string }, requestUrl: string): string | null {
	const configured = env.APP_URL?.trim();
	if (configured) {
		try {
			return new URL(configured).origin;
		} catch {
			return null;
		}
	}
	if (env.MAILFLARE_RUNTIME === "node" || env.MAILFLARE_RUNTIME === "vercel") return null;
	return new URL(requestUrl).origin;
}
