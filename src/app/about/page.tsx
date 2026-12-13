import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { Button, Card, CardContent, CardHeader, CardTitle } from "@/design-system";

export const metadata: Metadata = { title: "About & legal | Mail" };

export default function AboutPage() {
  return (
    <div className="safe-area flex min-h-dvh flex-col bg-canvas text-fg">
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-10 sm:px-8">
        <Button variant="outline" asChild><Link href="/">Back to Mail</Link></Button>
        <header className="flex items-center gap-4"><img src="/mail-brand-icon.webp" width={56} height={56} alt="" className="rounded-xl" /><div><h1 className="text-3xl font-semibold tracking-tight">Mail</h1><p className="text-sm text-fg-muted">By Shah Dhairya</p></div></header>
        <Card><CardHeader><CardTitle>About this deployment</CardTitle></CardHeader><CardContent className="space-y-3 text-sm leading-6 text-fg-secondary"><p>Mail is an independently customized and self-hosted edition of Mailflare, built and deployed by Shah Dhairya.</p><p>The original Mailflare project and its contributors retain their respective copyrights. This modified edition is available under the GNU Affero General Public License, version 3. The software is provided without warranty, to the extent permitted by law. You may copy, modify and redistribute it under the terms of that license.</p><p>Network users can access the corresponding source and license using the links below.</p><div className="flex flex-wrap gap-3"><Button asChild><a href="https://github.com/shahdhairya12/mailflare" target="_blank" rel="noopener noreferrer">Source repository</a></Button><Button variant="outline" asChild><a href="https://github.com/shahdhairya12/mailflare/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">AGPL-3.0 license</a></Button><Button variant="outline" asChild><a href="https://mailflare.co/" target="_blank" rel="noopener noreferrer">Original project</a></Button></div></CardContent></Card>
      </main>
      <SiteFooter />
    </div>
  );
}
