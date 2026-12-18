import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { MailPlus, Users, ArrowRight } from "@/components/icons";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/design-system";
import { getEnv } from "@/lib/cloudflare";
import { hasAdminAccount } from "@/lib/auth/setup";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Create account | Mail" };

export default async function RegisterPage() {
  // Preserve the first-run setup guard. Never treat an unavailable database as permission to register.
  const configured = await hasAdminAccount(getEnv()).catch(() => null);
  if (configured === false) redirect("/setup");
  return (
    <AuthShell icon={MailPlus} title="Create an account" description="Get access to your Mail workspace." footer={<Link href="/legal" className="hover:underline">Legal information</Link>}>
      <div className="space-y-5">
        <div className="rounded-2xl border border-line bg-surface-subtle p-4">
          <div className="flex items-start gap-3"><Users className="mt-1 h-5 w-5 shrink-0 text-accent" /><div><h2 className="font-semibold">Administrator-managed accounts</h2><p className="mt-2 text-sm leading-6 text-fg-secondary">Ask your workspace administrator to create your email account and provide your sign-in details. Public self-registration is not enabled for an existing workspace.</p></div></div>
        </div>
        {configured === null && <p role="status" className="text-sm text-fg-muted">Setup status is temporarily unavailable. Please contact your administrator or try again later.</p>}
        <Button asChild className="h-12 w-full rounded-xl"><Link href="/login">Already have an account? Sign in <ArrowRight className="h-4 w-4" /></Link></Button>
        <Button asChild variant="outline" className="h-12 w-full rounded-xl"><Link href="/">Back to homepage</Link></Button>
      </div>
    </AuthShell>
  );
}
