import Link from "next/link";

export function SiteFooter({ compact = false }: { compact?: boolean }) {
  return (
    <footer className={`shrink-0 border-t border-line bg-surface text-fg-muted ${compact ? "px-3 py-2 text-xs" : "px-4 py-5 text-sm"}`}>
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center">
        <span>Built and deployed by <a href="https://shahdhairyah.in" target="_blank" rel="noopener noreferrer" className="font-semibold text-fg hover:underline focus-visible:outline-2 focus-visible:outline-focus">Shah Dhairya</a> <span className="text-fg-muted">(shahdhairyah.in)</span></span>
        <span aria-hidden="true" className="text-fg-subtle">·</span>
        <Link href="/about" className="rounded text-fg-muted hover:text-fg hover:underline focus-visible:outline-2 focus-visible:outline-focus">About</Link>
        <Link href="/legal" className="rounded text-fg-muted hover:text-fg hover:underline focus-visible:outline-2 focus-visible:outline-focus">Legal</Link>
      </div>
    </footer>
  );
}
