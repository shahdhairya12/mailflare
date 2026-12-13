import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { PublicHeader } from "@/components/public-header";
import { FileText, ShieldCheck, ArrowRight } from "@/components/icons";
import { Button } from "@/design-system";

export const metadata: Metadata = { title: "Legal | Mail" };

const sections = [
  { id: "service", title: "Service information", body: "Mail by Shah Dhairya is an independently customized deployment of the Mailflare open-source email application. Accounts and mailbox permissions are administered by the operator of this workspace." },
  { id: "privacy", title: "Privacy and data handling", body: "To provide email functionality, the application processes account information, authentication sessions, messages and attachments. Your deployment may use configured hosting, storage, email delivery and authentication providers. Contact the workspace administrator for the applicable retention practices, provider details, access requests and deletion procedures. This notice does not promise a specific retention period or data residency." },
  { id: "use", title: "Acceptable use", body: "Use only accounts and mailboxes that you are authorized to access. Do not use this service for unauthorized access, abuse, phishing or unsolicited bulk email. Keep your credentials secure and report suspected account compromise to the administrator." },
  { id: "availability", title: "Service availability", body: "Email delivery depends on the configured infrastructure, domain records and external providers. No uptime, delivery or backup guarantee is stated here." },
  { id: "license", title: "Open-source license", body: "This modified edition is distributed under the GNU Affero General Public License, version 3. The original Mailflare project and contributors retain their respective copyrights. The software is provided without warranty to the extent permitted by the license and applicable law. You may copy, modify and redistribute it subject to the license terms. Corresponding source code and license notices are available below." },
  { id: "contact", title: "Contact and support", body: "For account access, security issues, or questions about this deployment, contact your workspace administrator. The developer website is shahdhairyah.in." },
];

export default function LegalPage() {
  return (
    <div className="safe-area min-h-dvh flex flex-col bg-canvas text-fg">
      <PublicHeader appName="Mail" iconUrl="/mail-brand-icon.webp" current="legal" actions={<Button asChild className="rounded-xl"><Link href="/login">Sign in<ArrowRight className="h-4 w-4" /></Link></Button>} />
      <main className="flex-1">
        <section className="border-b border-line bg-accent-surface">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-4 py-12 sm:px-8">
            <div className="max-w-2xl"><p className="text-xs font-semibold uppercase tracking-wide text-accent-strong">Trust &amp; transparency</p><h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">Legal Center</h1><p className="mt-4 text-sm leading-7 text-fg-secondary sm:text-base">Service information, privacy, responsible use and the open-source terms of this independent deployment.</p></div>
            <span aria-hidden="true" className="flex h-24 w-24 items-center justify-center rounded-3xl border border-line bg-surface text-accent shadow-sm"><ShieldCheck className="h-12 w-12" /></span>
          </div>
        </section>
        <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-8"><div className="flex flex-wrap gap-2">{[{id:"privacy",label:"Privacy"},{id:"use",label:"Acceptable use"},{id:"license",label:"Licensing"},{id:"contact",label:"Support"}].map(item=><Button key={item.id} variant="outline" size="sm" asChild><a href={"#"+item.id}>{item.label}</a></Button>)}</div></div>
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-8 lg:grid-cols-4">
          <aside className="self-start space-y-4 lg:sticky lg:top-6">
            <nav aria-label="Legal sections" className="rounded-2xl border border-line bg-surface p-4"><p className="mb-3 flex items-center gap-2 text-sm font-semibold"><FileText className="h-4 w-4 text-accent" />Contents</p><div className="flex flex-col gap-1">{sections.map((section,index)=><a key={section.id} href={"#"+section.id} className="flex items-start gap-2 rounded-lg px-3 py-2 text-sm text-fg-secondary hover:bg-accent-tint hover:text-accent-strong focus-visible:outline-2 focus-visible:outline-focus"><span className="text-xs text-fg-muted">0{index+1}</span>{section.title}</a>)}</div></nav>
            <div className="rounded-2xl border border-line bg-surface-subtle p-4"><p className="text-sm font-semibold">Questions about access?</p><p className="mt-2 text-xs leading-5 text-fg-secondary">Contact your workspace administrator for deployment-specific information.</p></div>
          </aside>
          <article className="min-w-0 space-y-4 lg:col-span-3">
            {sections.map((section,index)=><section key={section.id} id={section.id} className="scroll-mt-6 rounded-2xl border border-line bg-surface p-5 sm:p-8"><p className="text-xs font-semibold text-accent-strong">SECTION 0{index+1}</p><h2 className="mt-2 text-xl font-semibold tracking-tight">{section.title}</h2><p className="mt-3 text-sm leading-7 text-fg-secondary">{section.body}</p>{section.id==="license"&&<div className="mt-4 space-y-3 rounded-xl border border-line bg-surface-subtle p-4"><p className="text-sm font-semibold">Open-source notices</p><p className="text-xs leading-5 text-fg-secondary">Network users may obtain the corresponding source and license here.</p><div className="flex flex-wrap gap-2"><Button asChild variant="outline"><a href="https://github.com/shahdhairya12/mailflare" target="_blank" rel="noopener noreferrer">Source repository</a></Button><Button asChild variant="outline"><a href="https://github.com/shahdhairya12/mailflare/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">AGPL-3.0 license</a></Button><Button asChild variant="outline"><a href="https://mailflare.co/" target="_blank" rel="noopener noreferrer">Original project</a></Button></div></div>}{section.id==="contact"&&<Button asChild variant="outline" className="mt-4"><a href="https://shahdhairyah.in" target="_blank" rel="noopener noreferrer">Developer website<ArrowRight className="h-4 w-4" /></a></Button>}</section>)}
          </article>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
