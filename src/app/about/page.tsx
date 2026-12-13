import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { PublicHeader } from "@/components/public-header";
import { Button } from "@/design-system";
import { ArrowRight, Globe2, Mail, ShieldCheck, Users, KeyRound, CalendarDays } from "@/components/icons";

export const metadata: Metadata = { title: "About | Mail" };

export default function AboutPage() {
  return (
    <div className="safe-area min-h-dvh flex flex-col bg-canvas text-fg">
      <PublicHeader appName="Mail" iconUrl="/mail-brand-icon.webp" actions={<Button asChild className="rounded-xl"><Link href="/login">Sign in<ArrowRight className="h-4 w-4" /></Link></Button>} />
      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-10 sm:px-8">
        <section className="grid items-center gap-8 rounded-3xl border border-line bg-accent-surface p-6 sm:p-10 lg:grid-cols-2">
          <div><p className="text-xs font-semibold uppercase tracking-wide text-accent-strong">About Mail</p><h1 className="mt-3 text-4xl font-semibold tracking-tight">An independent workspace for meaningful communication.</h1><p className="mt-4 max-w-xl text-sm leading-7 text-fg-secondary">Mail by Shah Dhairya is an independently customized and self-hosted email workspace, designed to bring everyday conversations, identity and collaboration together.</p><Button variant="outline" asChild className="mt-6"><Link href="/legal">Legal information<ArrowRight className="h-4 w-4" /></Link></Button></div>
          <div className="flex flex-col items-center justify-center gap-4"><img src="/mail-brand-artwork.webp" width={192} height={192} alt="Mail by Shah Dhairya" className="h-48 w-48 rounded-3xl object-contain shadow-lg" /><div className="text-center"><p className="text-2xl font-semibold">Mail</p><p className="text-sm text-fg-muted">By Shah Dhairya</p></div></div>
        </section>
        <section aria-label="Our approach" className="grid gap-4 sm:grid-cols-3">
          {[{icon:Mail,title:"Focused communication",body:"A dedicated workspace for your everyday email."},{icon:Globe2,title:"Your own identity",body:"Custom domains and administrator-managed accounts."},{icon:ShieldCheck,title:"Account access",body:"Password and enrolled passkey support."}].map(({icon:Icon,title,body})=><article key={title} className="rounded-2xl border border-line bg-surface p-5"><Icon className="mb-4 h-6 w-6 text-accent" /><h2 className="font-semibold">{title}</h2><p className="mt-2 text-sm leading-6 text-fg-secondary">{body}</p></article>)}
        </section>
        <section className="grid gap-4 rounded-3xl border border-line bg-surface p-6 sm:grid-cols-3"><div><Users className="mb-3 h-5 w-5 text-accent" /><h2 className="font-semibold">Collaboration</h2><p className="mt-2 text-sm text-fg-secondary">Shared mailboxes with authorized access.</p></div><div><KeyRound className="mb-3 h-5 w-5 text-accent" /><h2 className="font-semibold">Account protection</h2><p className="mt-2 text-sm text-fg-secondary">Password, passkey and configured additional verification.</p></div><div><CalendarDays className="mb-3 h-5 w-5 text-accent" /><h2 className="font-semibold">Everyday tools</h2><p className="mt-2 text-sm text-fg-secondary">Calendar and Drive when enabled by your administrator.</p></div></section>
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-6"><div><h2 className="font-semibold">Built and deployed by Shah Dhairya</h2><p className="mt-1 text-sm text-fg-muted">Independent software development and deployment.</p></div><Button asChild variant="outline"><a href="https://shahdhairyah.in" target="_blank" rel="noopener noreferrer">Developer website<ArrowRight className="h-4 w-4" /></a></Button></section>
      </main>
      <SiteFooter />
    </div>
  );
}
