"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
	browserSupportsWebAuthn,
	browserSupportsWebAuthnAutofill,
	startAuthentication,
	WebAuthnAbortService,
} from "@simplewebauthn/browser";
import { ArrowRight, Eye, EyeOff, KeyRound, LoaderCircle, Mail, ShieldCheck } from "@/components/icons";
import { useLanguage } from "@/components/language-provider";
import { SignInShell } from "@/components/auth/sign-in-shell";
import { Button, Input, Label } from "@/design-system";
import { TurnstileField } from "@/components/auth/turnstile";
import { authErrorText } from "@/lib/auth/error-messages";
import { isPasskeyCancellation } from "@/lib/auth/webauthn/browser-errors";
import {
	finishPasskeyLogin,
	requestPasskeyLoginOptions,
	submitLogin,
	submitMfaCode,
	submitPasskeyLogin,
	submitPasskeyMfa,
} from "./utils";

export function LoginClient({ adding = false }: { adding?: boolean }) {
  const { t } = useLanguage();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [turnstileReset, setTurnstileReset] = useState(0);
  // Set once the password is accepted for an account with a second factor.
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [methods, setMethods] = useState<string[]>([]);
  const [code, setCode] = useState("");
  const runningRef = useRef(false);
  const passwordSubmitRef = useRef(false);
  const mfaSubmitRef = useRef(false);

  const finish = useCallback((redirect?: string) => {
    router.replace(redirect ?? "/inbox");
    router.refresh();
  }, [router]);

  // Offer saved passkeys through the browser's credential picker. This is
  // conditional mediation: it never opens a modal on its own.
  useEffect(() => {
    let cancelled = false;
    if (!browserSupportsWebAuthn()) return;
    void (async () => {
      try {
        if (!(await browserSupportsWebAuthnAutofill())) return;
        const options = await requestPasskeyLoginOptions();
        if (cancelled || !options.options || !options.ceremonyToken) return;
        const response = await startAuthentication({
          optionsJSON: options.options as Parameters<typeof startAuthentication>[0]["optionsJSON"],
          useBrowserAutofill: true,
        });
        if (cancelled || runningRef.current) return;
        runningRef.current = true;
        setLoading(true);
        const { ok, data } = await finishPasskeyLogin(options, response);
        if (ok) finish(data.redirect);
      } catch {
        // No credential chosen, a cancelled prompt, or an unavailable
        // autofill surface is not an error on page load.
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
      WebAuthnAbortService.cancelCeremony();
    };
  }, [finish]);

  async function onPasskey() {
    if (!browserSupportsWebAuthn()) {
      setError(t("passkey.browserUnsupported"));
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const { ok, data } = await submitPasskeyLogin();
      if (!ok) {
        setError(authErrorText(data.code, t, "passkey.loginFailed"));
        return;
      }
      finish(data.redirect);
    } catch (err) {
      setError(isPasskeyCancellation(err) ? t("authError.passkeyCancelled") : t("authError.passkeyUnavailable"));
    } finally {
      setLoading(false);
    }
  }

  async function onPasskeyMfa() {
    if (!challengeToken) return;
    setLoading(true);
    setError(null);
    try {
      const { ok, data } = await submitPasskeyMfa(challengeToken);
      if (!ok) {
        if (data.code === "passkey_expired") {
          setChallengeToken(null);
          setMethods([]);
        }
        setError(authErrorText(data.code, t, "passkey.loginFailed"));
        return;
      }
      finish(data.redirect);
    } catch (err) {
      setError(isPasskeyCancellation(err) ? t("authError.passkeyCancelled") : t("authError.passkeyUnavailable"));
    } finally {
      setLoading(false);
    }
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if(passwordSubmitRef.current)return;
    passwordSubmitRef.current=true;
    setLoading(true);
    setError(null);

    try {
      const { ok, data } = await submitLogin(new FormData(e.currentTarget));
      if (!ok) {
        setError(authErrorText(data.code, t, "auth.loginFailed"));
        setTurnstileReset((value) => value + 1);
        return;
      }
      if (data.mfaRequired && data.challengeToken) {
        setChallengeToken(data.challengeToken);
        setMethods(data.methods ?? []);
        return;
      }
      finish(data.redirect);
    } catch (error) {
      setError(
        error instanceof DOMException && error.name === "TimeoutError"
          ? t("auth.loginTimeout")
          : t("auth.loginUnreachable"),
      );
      setTurnstileReset((value) => value + 1);
    } finally {
      passwordSubmitRef.current=false;
      setLoading(false);
    }
  }

  async function onSubmitCode(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!challengeToken || mfaSubmitRef.current) return;
    mfaSubmitRef.current=true;
    setLoading(true);
    setError(null);
    try {
      const { ok, data } = await submitMfaCode(challengeToken, code);
      if (!ok) {
        if (data.code === "passkey_expired") {
          setChallengeToken(null);
          setMethods([]);
          setCode("");
        }
        setError(authErrorText(data.code, t, "auth.codeMismatch"));
        return;
      }
      finish(data.redirect);
    } catch {
      setError(t("auth.loginUnreachable"));
    } finally {
      mfaSubmitRef.current=false;
      setLoading(false);
    }
  }

  if (challengeToken) {
    // An empty method list means the server did not say, so keep the code
    // field: it is the only method that can still work.
    const hasCodeMethods = methods.length === 0 || methods.includes("totp") || methods.includes("recovery");
    const canUsePasskey = methods.includes("passkey");
    const description = canUsePasskey
      ? hasCodeMethods
        ? t("auth.mfaPasskeyOrCodeDescription")
        : t("auth.mfaPasskeyDescription")
      : methods.length === 0 || methods.includes("recovery")
        ? t("auth.mfaDescription")
        : t("auth.mfaCodeDescription");
    const codeLabel = methods.includes("recovery") ? t("auth.codeOrRecovery") : t("auth.codeLabel");
    return (
      <SignInShell
        icon={ShieldCheck}
        title={t("auth.mfaTitle")}
        description={description}
      >
        <form onSubmit={onSubmitCode} className="space-y-5">
          {canUsePasskey && (
            <div className="space-y-4">
              <Button
                type="button"
                className="h-12 w-full rounded-xl"
                disabled={loading}
                onClick={() => void onPasskeyMfa()}
              >
                <KeyRound className="h-4 w-4" />
                {t("passkey.usePasskey")}
              </Button>
              {hasCodeMethods && (
                <p className="text-center text-xs uppercase tracking-wide text-fg-muted">{t("passkey.orCode")}</p>
              )}
            </div>
          )}
          {hasCodeMethods && (
            <>
              <div className="space-y-2">
                <Label htmlFor="code">{codeLabel}</Label>
                <Input
                  id="code"
                  name="code"
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                  inputMode="text"
                  autoComplete="one-time-code"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  autoFocus
                  placeholder={t("auth.codePlaceholder")}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? "mfa-error" : undefined}
                  required={hasCodeMethods}
                />
              </div>
              <Button type="submit" className="h-12 w-full rounded-xl px-6 active:scale-[0.98]" disabled={loading}>
                {loading ? t("auth.verifying") : t("auth.verify")}
              </Button>
            </>
          )}
          {error && (
            <p id="mfa-error" role="alert" className="rounded-xl border border-danger-line bg-danger-tint px-4 py-3 text-sm font-medium text-danger-strong">
              {error}
            </p>
          )}
          {!hasCodeMethods && (
            <p className="text-xs leading-5 text-fg-muted">{t("passkey.lostAllHint")}</p>
          )}
          <Button
            type="button"
            variant="ghost"
            className="w-full text-center text-sm text-fg-muted hover:text-fg"
            onClick={() => {
              setChallengeToken(null);
              setMethods([]);
              setCode("");
              setError(null);
            }}
          >
            {t("auth.backToSignIn")}
          </Button>
        </form>
      </SignInShell>
    );
  }

  return (
    <SignInShell
      icon={Mail}
      title={adding ? t("auth.addAnother") : "Welcome back"}
      description={
        adding
          ? t("auth.addDescription")
          : t("auth.signInDescription")
      }
    >
      <form method="post" onSubmit={onSubmit} className="space-y-5" aria-busy={loading}>
        <div className="space-y-2">
          <Label htmlFor="email">{t("auth.email")}</Label>
          <div className="relative">
            <Mail aria-hidden="true" className="pointer-events-none absolute start-3 top-4 h-4 w-4 text-fg-muted" />
            <Input id="email" name="email" type="email" autoComplete="username webauthn" autoCapitalize="none" spellCheck={false} className="h-12 rounded-xl border-line-strong bg-surface-subtle ps-10" aria-invalid={error ? true : undefined} aria-describedby={error ? "login-error" : undefined} required />
          </div>
        </div>
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Label htmlFor="password">{t("auth.password")}</Label>
            <Link href="/forgot-password" className="rounded text-xs font-medium text-accent-strong hover:underline focus-visible:outline-2 focus-visible:outline-focus">{t("auth.forgotPassword")}</Link>
          </div>
          <div className="relative">
            <KeyRound aria-hidden="true" className="pointer-events-none absolute start-3 top-4 h-4 w-4 text-fg-muted" />
            <Input id="password" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" className="h-12 rounded-xl border-line-strong bg-surface-subtle ps-10 pe-12" aria-invalid={error ? true : undefined} aria-describedby={error ? "login-error" : undefined} required />
            <Button type="button" variant="ghost" size="icon" className="absolute end-1 top-1 h-10 w-10 rounded-lg text-fg-muted" aria-label={showPassword ? "Hide password" : "Show password"} title={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} onClick={() => setShowPassword((visible) => !visible)}>
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </Button>
          </div>
        </div>
        {error && <p id="login-error" role="alert" className="rounded-xl border border-danger-line bg-danger-tint px-4 py-3 text-sm font-medium text-danger-strong">{error}</p>}
        <TurnstileField resetSignal={turnstileReset} />
        <Button type="submit" className="h-12 w-full rounded-xl font-semibold shadow-md" disabled={loading}>
          {loading ? <LoaderCircle className="h-4 w-4 animate-spin motion-reduce:animate-none" /> : null}
          {loading ? t("auth.signingIn") : t("auth.signIn")}
          {!loading && <ArrowRight className="h-4 w-4" />}
        </Button>
        <div className="flex items-center gap-3 text-xs text-fg-muted"><span className="h-px flex-1 bg-line" />{t("passkey.or")}<span className="h-px flex-1 bg-line" /></div>
        <Button type="button" variant="outline" className="h-12 w-full rounded-xl border-line-strong bg-surface-subtle" disabled={loading} onClick={() => void onPasskey()}><KeyRound className="h-4 w-4" />{t("passkey.signIn")}</Button>
        <details className="rounded-xl border border-line bg-surface-subtle p-3 text-center">
          <summary className="cursor-pointer text-xs font-medium text-fg-muted underline underline-offset-2 hover:text-fg">{t("passkey.cantUse")}</summary>
          <p className="mt-2 rounded-xl border border-line bg-surface-subtle px-4 py-3 text-start text-xs leading-5 text-fg-muted">{t("passkey.lostAllHint")}</p>
        </details>
      </form>
    </SignInShell>
  );
}
