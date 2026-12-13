import Link from "next/link";
import { CheckCircle2, Users, Palette, Mail, KeyRound, ArrowRight, FileText } from "@/components/icons";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from "@/design-system";
import { MailWordmark } from "@/components/mail-wordmark";
import { LicenseActivation } from "./license-activation";
import { getSelfHostedEntitlements } from "@/lib/licenses/local-edition";

export default function LicensesPage() {
  const features = getSelfHostedEntitlements();
  const items = [
    { icon: Users, title: "Unlimited accounts", description: "No local application seat cap. Administrators manage account creation.", enabled: features.canManageAccounts && features.accountSeatLimit === null, href: "/accounts", action: "Manage accounts" },
    { icon: Mail, title: "Shared mailboxes", description: "Assign mailbox access to authorized teammates.", enabled: features.canShareMailboxes },
    { icon: Palette, title: "Custom branding", description: "Personalize the workspace name and logo.", enabled: features.canCustomizeBranding, href: "/branding", action: "Customize branding" },
    { icon: Mail, title: "Email forwarding", description: "Configure forwarding for supported accounts.", enabled: features.canForwardEmail },
  ];
  return (
    <div className="space-y-6">
      <header><p className="text-xs font-semibold uppercase tracking-wide text-accent-strong">Workspace administration</p><h1 className="mt-2 text-3xl font-semibold tracking-tight text-fg">License / Upgrade</h1><p className="mt-2 text-sm leading-6 text-fg-secondary">Manage your independent edition, included capabilities and optional upstream license.</p></header>
      <section className="relative isolate overflow-hidden rounded-3xl border border-line bg-accent-surface p-6 sm:p-8">
        <div aria-hidden="true" className="pointer-events-none absolute -end-24 -top-24 -z-10 h-80 w-80 rounded-full border border-line-strong bg-accent-tint opacity-50" />
        <div className="flex flex-wrap items-center justify-between gap-3"><MailWordmark /><Badge className="border border-success-line bg-success-tint text-success"><CheckCircle2 className="h-4 w-4" />Local edition</Badge></div>
        <div className="mt-6"><p className="text-xs font-semibold uppercase tracking-wide text-accent-strong">Your current edition</p><h2 className="mt-2 text-3xl font-semibold tracking-tight">Self-Hosted Enterprise</h2><p className="mt-3 max-w-lg text-sm leading-6 text-fg-secondary">Included local features require no activation key. This is an independent edition, not an official Mailflare Pro or Team license.</p></div>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-line bg-surface p-4"><p className="text-xs text-fg-muted">Account seats</p><p className="mt-2 text-xl font-semibold">{features.accountSeatLimit === null ? "Unlimited" : features.accountSeatLimit}</p></div>
          <div className="rounded-xl border border-line bg-surface p-4"><p className="text-xs text-fg-muted">Activation key</p><p className="mt-2 text-xl font-semibold">Not required</p></div>
          <div className="rounded-xl border border-line bg-surface p-4"><p className="text-xs text-fg-muted">Installed edition</p><p className="mt-2 text-xl font-semibold">Self-hosted</p></div>
        </div>
      </section>
      <nav aria-label="License shortcuts" className="flex flex-wrap gap-2"><Button variant="outline" asChild size="sm"><Link href="#capabilities">Included features</Link></Button><Button variant="outline" asChild size="sm"><Link href="#upstream-license">License settings</Link></Button><Button variant="outline" asChild size="sm"><Link href="/legal#license">Legal information</Link></Button></nav>
      <section id="capabilities" aria-label="Local features" className="space-y-3">
        <div><h2 className="text-xl font-semibold">Included capabilities</h2><p className="mt-1 text-sm text-fg-muted">These capabilities are available subject to user permissions and configured infrastructure.</p></div>
        <div className="grid gap-3 sm:grid-cols-2">
          {items.map(({icon:Icon,title,description,enabled,href,action})=><Card key={title} className="border-line bg-surface"><CardContent className="space-y-3 p-5"><div className="flex items-center justify-between gap-2"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-tint text-accent"><Icon className="h-5 w-5" /></span><span className={enabled ? "flex items-center gap-1 text-xs font-semibold text-success" : "text-xs text-fg-muted"}>{enabled && <CheckCircle2 className="h-4 w-4" />}{enabled ? "Included" : "Unavailable"}</span></div><h3 className="font-semibold">{title}</h3><p className="text-sm leading-6 text-fg-secondary">{description}</p>{href&&action&&<Button size="sm" variant="outline" asChild><Link href={href}>{action}<ArrowRight className="h-4 w-4" /></Link></Button>}</CardContent></Card>)}
        </div>
      </section>
      <details id="upstream-license" className="rounded-2xl border border-line bg-surface p-5">
        <summary className="flex cursor-pointer items-center gap-3 font-semibold focus-visible:outline-2 focus-visible:outline-focus"><KeyRound className="h-5 w-5 text-accent" />Official upstream license (optional)</summary>
        <p className="my-4 text-sm leading-6 text-fg-secondary">Manage a genuinely purchased upstream license separately. The local edition does not depend on activation; the original validation service remains unchanged.</p>
        <LicenseActivation />
      </details>
      <Card className="border-line bg-surface-subtle"><CardHeader><CardTitle className="flex items-center gap-2 text-base"><FileText className="h-5 w-5 text-accent" />License &amp; infrastructure notes</CardTitle></CardHeader><CardContent className="space-y-3 text-sm leading-6 text-fg-secondary"><p>Your installed fork remains available under its AGPL license. Hosting, provider quotas, storage, external services and maintenance are separate.</p><p>Local capabilities do not grant additional user or mailbox permissions. Existing administrator and access controls still apply.</p><Button variant="outline" asChild><Link href="/legal#license">Read legal information<ArrowRight className="h-4 w-4" /></Link></Button></CardContent></Card>
    </div>
  );
}
