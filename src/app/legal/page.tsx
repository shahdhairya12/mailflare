import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/design-system";

export const metadata: Metadata = { title: "Legal | Mail" };

const sections = [
  { id: "service", title: "Service information", body: "Mail by Shah Dhairya is an independently customized deployment of the Mailflare open-source email application. Accounts and mailbox permissions are administered by the operator of this workspace." },
  { id: "privacy", title: "Privacy and data handling", body: "To provide email functionality, the application processes account information, authentication sessions, messages and attachments. Your deployment may use configured hosting, storage, email delivery and authentication providers. Contact the workspace administrator for the applicable retention practices, provider details, access requests and deletion procedures. This notice does not promise a specific retention period or data residency." },
  { id: "use", title: "Acceptable use", body: "Use only accounts and mailboxes that you are authorized to access. Do not use this service for unauthorized access, abuse, phishing or unsolicited bulk email. Keep your credentials secure and report suspected account compromise to the administrator." },
  { id: "availability", title: "Service availability", body: "Email delivery depends on the configured infrastructure, domain records and external providers. No uptime, delivery or backup guarantee is stated here." },
  { id: "license", title: "Open-source license", body: "This modified edition is distributed under the GNU Affero General Public License, version 3. The original Mailflare project and contributors retain their respective copyrights. The software is provided without warranty to the extent permitted by the license and applicable law. You may copy, modify and redistribute it subject to the license terms. Corresponding source and license information are available on the About page." },
  { id: "contact", title: "Contact and support", body: "For account access, security issues, or questions about this deployment, contact your workspace administrator. The developer website is shahdhairyah.in." },
];

export default function LegalPage() {
  return (
    <div className="safe-area min-h-dvh flex flex-col bg-canvas text-fg">
      <header className="border-b border-line bg-surface"><div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-8"><Link href="/" className="flex items-center gap-3"><img src="/mail-brand-icon.webp" width={40} height={40} alt="" className="rounded-xl" /><span><span className="block font-semibold">Mail</span><span className="block text-xs text-fg-muted">By Shah Dhairya</span></span></Link><Button variant="outline" asChild><Link href="/">Back to Mail</Link></Button></div></header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-8">
        <div className="mb-8"><p className="text-xs font-semibold uppercase tracking-wide text-accent-strong">Transparency &amp; information</p><h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Legal center</h1><p className="mt-3 text-sm leading-6 text-fg-secondary">Service information, privacy notes, acceptable use and open-source licensing.</p></div>
        <div className="grid gap-6 lg:grid-cols-4">
          <nav aria-label="Legal sections" className="self-start rounded-2xl border border-line bg-surface p-4 lg:sticky lg:top-6"><p className="mb-3 text-sm font-semibold">On this page</p><div className="flex flex-col gap-3">{sections.map(section=><a key={section.id} href={"#"+section.id} className="text-sm text-fg-secondary hover:text-accent-strong focus-visible:outline-2 focus-visible:outline-focus">{section.title}</a>)}</div></nav>
          <article className="min-w-0 space-y-6 rounded-3xl border border-line bg-surface p-5 sm:p-8 lg:col-span-3">
            {sections.map(section=><section key={section.id} id={section.id} className="scroll-mt-6 border-b border-line pb-5 last:border-b-0 last:pb-0"><h2 className="text-lg font-semibold">{section.title}</h2><p className="mt-2 text-sm leading-7 text-fg-secondary">{section.body}</p>{section.id==="license"&&<Link href="/about" className="mt-3 inline-block text-sm font-medium text-accent-strong underline">About, source and license notices</Link>}{section.id==="contact"&&<a href="https://shahdhairyah.in" target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-sm font-medium text-accent-strong underline">Developer website</a>}</section>)}
          </article>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
