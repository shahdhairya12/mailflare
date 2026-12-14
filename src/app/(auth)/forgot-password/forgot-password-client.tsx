"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ArrowRight, KeyRound, Mail, LoaderCircle, CheckCircle2 } from "@/components/icons";
import { useLanguage } from "@/components/language-provider";
import { SignInShell } from "@/components/auth/sign-in-shell";
import { TurnstileField } from "@/components/auth/turnstile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requestPasswordReset } from "./utils";

export function ForgotPasswordClient() {
	const { t } = useLanguage();
	const [error, setError] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);
	const [sent, setSent] = useState(false);
	const [turnstileReset, setTurnstileReset] = useState(0);

	async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setLoading(true);
		setError(null);
		try {
			const result = await requestPasswordReset(new FormData(event.currentTarget));
			if (!result.ok) {
				setError(result.error ?? t("auth.forgot.error"));
				setTurnstileReset((value) => value + 1);
				return;
			}
			setSent(true);
		} catch {
			setError(t("auth.serverUnreachable"));
			setTurnstileReset((value) => value + 1);
		} finally {
			setLoading(false);
		}
	}

	return (
		<SignInShell
			icon={sent ? CheckCircle2 : KeyRound}
			title={sent ? "Check your recovery email" : t("auth.forgot.title")}
			steps={[{label:"Request",active:!sent},{label:"Check email",active:sent},{label:"New password",active:false}]}
			description={
				sent ? undefined : t("auth.forgot.description")
			}
			footer={
				<Link href="/login" className="inline-flex items-center gap-2 text-sm font-medium text-accent-strong hover:underline">
					<ArrowLeft className="h-4 w-4" />{t("auth.backToSignIn")}
				</Link>
			}
		>
			{sent && (
				<div className="space-y-4"><div role="status" className="rounded-2xl border border-success-line bg-success-tint p-4 text-sm text-success"><CheckCircle2 className="mb-3 h-6 w-6"/><p>{t("auth.forgot.sent")}</p></div><p className="text-xs leading-5 text-fg-muted">Check your spam folder as well. If recovery is unavailable, contact your administrator.</p><Button type="button" variant="outline" className="w-full rounded-xl" onClick={()=>{setSent(false);setTurnstileReset(v=>v+1);}}>Use another address or retry</Button></div>
			)}
			{!sent && (
				<form onSubmit={onSubmit} className="space-y-5" aria-busy={loading}>
					<div className="space-y-2">
						<Label htmlFor="email">{t("auth.email")}</Label>
						<div className="relative"><Mail aria-hidden="true" className="pointer-events-none absolute start-3 top-4 h-4 w-4 text-fg-muted"/><Input id="email" name="email" type="email" autoComplete="email" autoCapitalize="none" spellCheck={false} className="h-12 rounded-xl border-line-strong bg-surface-subtle ps-10" disabled={loading} required autoFocus /></div>
						<p className="text-xs text-fg-muted">{t("auth.forgot.hint")}</p>
					</div>
					{error && (
						<p role="alert" className="rounded-2xl border border-danger-line bg-danger-tint px-4 py-3 text-sm font-medium text-danger-strong">{error}</p>
					)}
					<TurnstileField resetSignal={turnstileReset} />
					<Button type="submit" className="h-12 w-full rounded-xl px-6 font-semibold active:scale-[0.98]" disabled={loading}>
						{loading ? <LoaderCircle className="h-4 w-4 animate-spin motion-reduce:animate-none"/> : <ArrowRight className="h-4 w-4"/>}{loading ? t("auth.sending") : t("auth.sendReset")}
					</Button>
				</form>
			)}
		</SignInShell>
	);
}
