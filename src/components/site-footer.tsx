import Link from "next/link";

export function SiteFooter({ compact = false }: { compact?: boolean }) {
  const credit = <span>Built and deployed by <a href="https://shahdhairyah.in" target="_blank" rel="noopener noreferrer" className="font-semibold text-fg hover:underline focus-visible:outline-2 focus-visible:outline-focus">Shah Dhairya</a> <span className="text-fg-muted">(shahdhairyah.in)</span></span>;
  const linkClass = "rounded text-fg-secondary hover:text-fg hover:underline focus-visible:outline-2 focus-visible:outline-focus";
  if (compact) return <footer className="shrink-0 border-t border-line bg-surface px-3 py-2 text-xs text-fg-muted"><div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center">{credit}<Link href="/about" className={linkClass}>About</Link><Link href="/legal" className={linkClass}>Legal</Link></div></footer>;
  return (
    <footer className="shrink-0 border-t border-line bg-surface text-sm text-fg-muted">
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <div className="flex flex-col justify-between gap-6 py-8 sm:flex-row sm:items-start">
          <div className="max-w-sm"><Link href="/" className="inline-flex items-center gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-focus"><img src="/mail-brand-icon.webp" width={40} height={40} alt="" className="rounded-xl" /><span><span className="block text-xl font-semibold tracking-tight text-fg">Mail</span><span className="block text-xs">By Shah Dhairya</span></span></Link><p className="mt-3 text-sm leading-6">Your email. Your identity. Your workspace.</p></div>
          <div className="flex flex-wrap gap-x-10 gap-y-5">
            <nav aria-label="Product links" className="flex flex-col gap-2"><p className="font-semibold text-fg">Workspace</p><Link href="/" className={linkClass}>Home</Link><Link href="/login" className={linkClass}>Sign in</Link><Link href="/#features" className={linkClass}>Features</Link></nav>
            <nav aria-label="Information links" className="flex flex-col gap-2"><p className="font-semibold text-fg">Information</p><Link href="/about" className={linkClass}>About</Link><Link href="/legal" className={linkClass}>Legal Center</Link><Link href="/legal#privacy" className={linkClass}>Privacy</Link></nav>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-4 text-xs">{credit}<span>Independent self-hosted edition</span></div>
      </div>
    </footer>
  );
}
