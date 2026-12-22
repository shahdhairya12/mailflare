"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { CheckCircle2, Eye, EyeOff, LoaderCircle, LockKeyhole } from "@/components/icons";
import { useLanguage } from "@/components/language-provider";
import { SignInShell } from "@/components/auth/sign-in-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { confirmPasswordReset } from "./utils";

export function ResetPasswordClient() {
	const { t } = useLanguage();
	const token = useSearchParams().get("token") ?? "";
	const [password, setPassword] = useState("");
	const [confirm, setConfirm] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);
	const [done, setDone] = useState(false);
	const [showPassword, setShowPassword] = useState(false);
	const [showConfirm, setShowConfirm] = useState(false);
	const matches = password.length > 0 && password === confirm;

	async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (loading || !token || password.length < 8) return;
		if (password !== confirm) {
			setError(t("auth.reset.mismatch"));
			return;
		}
		setLoading(true);
		setError(null);
		try {
			const result = await confirmPasswordReset(token, password);
			if (!result.ok) {
				setError(result.error ?? t("auth.reset.failed"));
				return;
			}
			setPassword("");
			setConfirm("");
			setDone(true);
		} catch {
			setError(t("auth.serverUnreachable"));
		} finally {
			setLoading(false);
		}
	}

	if (!token) {
		return (
			<SignInShell icon={LockKeyhole} title={t("auth.reset.linkMissing")} description={t("auth.reset.linkMissingDescription")}>
				<Button asChild className="h-12 w-full rounded-xl"><Link href="/forgot-password">{t("auth.reset.requestNew")}</Link></Button>
			</SignInShell>
		);
	}

	return (
		<SignInShell
			icon={done ? CheckCircle2 : LockKeyhole}
			steps={[{label:"Request",active:false},{label:"Check email",active:false},{label:done?"Complete":"New password",active:true}]}
			title={done ? t("auth.reset.updated") : t("auth.reset.chooseNew")}
			description={
				done
					? t("auth.reset.doneDescription")
					: t("auth.reset.description")
			}
			footer={
				done ? (
					<Button asChild className="h-12 w-full rounded-xl"><Link href="/login">{t("auth.reset.goToSignIn")}</Link></Button>
				) : undefined
			}
		>
			{done && <div role="status" className="flex items-center gap-3 rounded-xl border border-success-line bg-success-tint p-4 text-sm font-medium text-success"><CheckCircle2 className="h-5 w-5 shrink-0"/>{t("auth.reset.updated")}</div>}
			{!done && (
				<form onSubmit={onSubmit} className="space-y-5" aria-busy={loading}>
					<div className="space-y-2">
						<Label htmlFor="password">{t("auth.reset.newPassword")}</Label>
						<div className="relative"><Input
							id="password"
							type={showPassword ? "text" : "password"}
							className="h-12 rounded-xl border-line-strong bg-surface-subtle pe-12"
							disabled={loading}
							autoComplete="new-password"
							value={password}
							onChange={(event) => setPassword(event.target.value)}
							minLength={8}
							required
							autoFocus
						/><Button type="button" variant="ghost" className="absolute end-1 top-1 h-10 w-10 rounded-lg p-0 text-fg-muted" aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} onClick={()=>setShowPassword(v=>!v)}>{showPassword ? <EyeOff className="h-4 w-4"/> : <Eye className="h-4 w-4"/>}</Button></div>
					</div>
					<div className="space-y-2">
						<Label htmlFor="confirm">{t("auth.reset.confirm")}</Label>
						<div className="relative"><Input
							id="confirm"
							type={showConfirm ? "text" : "password"}
							className="h-12 rounded-xl border-line-strong bg-surface-subtle pe-12"
							disabled={loading}
							autoComplete="new-password"
							value={confirm}
							onChange={(event) => setConfirm(event.target.value)}
							minLength={8}
							required
						/><Button type="button" variant="ghost" className="absolute end-1 top-1 h-10 w-10 rounded-lg p-0 text-fg-muted" aria-label={showConfirm ? "Hide password" : "Show password"} aria-pressed={showConfirm} onClick={()=>setShowConfirm(v=>!v)}>{showConfirm ? <EyeOff className="h-4 w-4"/> : <Eye className="h-4 w-4"/>}</Button></div>
					</div>
					<div className="space-y-2 rounded-xl border border-line bg-surface-subtle p-3 text-xs"><p className={password.length>=8?"text-success":"text-fg-muted"}>{password.length>=8?"✓":"○"} At least 8 characters</p><p className={matches?"text-success":"text-fg-muted"}>{matches?"✓":"○"} Passwords match</p></div>
					{error && (
						<p role="alert" className="rounded-2xl border border-danger-line bg-danger-tint px-4 py-3 text-sm font-medium text-danger-strong">{error}</p>
					)}
					<Button type="submit" className="h-12 w-full rounded-xl px-6 font-semibold active:scale-[0.98]" disabled={loading || password.length < 8 || !matches}>
						{loading && <LoaderCircle className="h-4 w-4 animate-spin motion-reduce:animate-none"/>}{loading ? t("common.saving") : t("auth.reset.setNew")}
					</Button>
					<Link href="/forgot-password" className="block text-center text-xs font-medium text-accent-strong hover:underline">{t("auth.reset.requestNew")}</Link>
				</form>
			)}
		</SignInShell>
	);
}
