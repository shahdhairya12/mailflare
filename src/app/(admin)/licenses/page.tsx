import Link from "next/link";
import { CheckCircle2, ShieldCheck, Users, Palette, Mail, KeyRound } from "@/components/icons";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/design-system";
import { LicenseActivation } from "./license-activation";
import { getSelfHostedEntitlements } from "@/lib/licenses/local-edition";

export default function LicensesPage() {
  const features = getSelfHostedEntitlements();
  const items = [
    { icon: Users, title: "Unlimited accounts", description: "No application seat cap. Administrators still manage account creation.", enabled: features.canManageAccounts && features.accountSeatLimit === null },
    { icon: Mail, title: "Shared mailboxes", description: "Share inboxes and assign mailbox permissions to authorized users.", enabled: features.canShareMailboxes },
    { icon: Palette, title: "Custom branding", description: "Set the workspace name and logo in Branding.", enabled: features.canCustomizeBranding },
    { icon: Mail, title: "Email forwarding", description: "Configure forwarding for supported accounts.", enabled: features.canForwardEmail },
  ];
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <p className="text-sm font-semibold text-accent-strong">Mail / By Shah Dhairya</p>
        <h1 className="text-3xl font-semibold tracking-tight text-fg">License / Upgrade</h1>
        <p className="text-sm leading-6 text-fg-secondary">Manage the capabilities of this independently maintained self-hosted workspace.</p>
      </header>
      <Card className="border-line bg-accent-surface">
        <CardHeader className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-on-fill"><ShieldCheck className="h-6 w-6" /></span>
            <Badge className="bg-success-tint text-success">Included locally</Badge>
          </div>
          <CardTitle className="text-2xl">Self-Hosted Enterprise Edition</CardTitle>
          <CardDescription>No activation key or subscription is required for the local features listed below. This is not an official Mailflare Pro or Team license.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-line bg-surface p-4"><p className="text-xs text-fg-muted">Account seats</p><p className="mt-2 text-xl font-semibold text-fg">{features.accountSeatLimit === null ? "Unlimited" : features.accountSeatLimit}</p></div>
          <div className="rounded-xl border border-line bg-surface p-4"><p className="text-xs text-fg-muted">Access duration</p><p className="mt-2 text-xl font-semibold text-fg">Self-hosted</p></div>
          <p className="text-xs leading-5 text-fg-muted sm:col-span-2">Your installed fork remains available under its AGPL license. Hosting, provider quotas, storage, external APIs and future maintenance are separate.</p>
        </CardContent>
      </Card>
      <section aria-label="Local features" className="grid gap-3 sm:grid-cols-2">
        {items.map(({ icon: Icon, title, description, enabled }) => (
          <Card key={title} className="border-line bg-surface">
            <CardContent className="space-y-3 p-5">
              <div className="flex items-center justify-between gap-2"><Icon className="h-5 w-5 text-accent" />{enabled && <span className="inline-flex items-center gap-1 text-xs font-semibold text-success"><CheckCircle2 className="h-4 w-4" />Available</span>}</div>
              <h2 className="font-semibold text-fg">{title}</h2><p className="text-sm leading-6 text-fg-secondary">{description}</p>
            </CardContent>
          </Card>
        ))}
      </section>
      <div className="flex flex-wrap gap-3">
        <Button asChild><Link href="/accounts">Manage accounts</Link></Button>
        <Button variant="outline" asChild><Link href="/branding">Customize branding</Link></Button>
      </div>
      <details className="rounded-2xl border border-line bg-surface p-5">
        <summary className="flex cursor-pointer items-center gap-2 font-semibold text-fg"><KeyRound className="h-4 w-4" />Official upstream license (optional)</summary>
        <p className="my-4 text-sm leading-6 text-fg-secondary">Manage a genuinely purchased upstream license separately. Local features do not depend on activation. The original license API and validation are unchanged.</p>
        <LicenseActivation />
      </details>
      <p className="text-xs text-fg-muted"><a className="underline" href="https://github.com/shahdhairya12/mailflare">Source code</a> · <a className="underline" href="https://github.com/shahdhairya12/mailflare/blob/main/LICENSE">AGPL-3.0</a></p>
    </div>
  );
}
