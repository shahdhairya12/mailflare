export function SiteFooter({ compact = false }: { compact?: boolean }) {
  return (
    <footer className={`shrink-0 border-t border-line bg-surface text-fg-muted ${compact ? "px-3 py-2 text-xs" : "px-4 py-6 text-sm"}`}>
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-4 gap-y-1 text-center">
        <span>Built and deployed by <a href="https://shahdhairyah.in" target="_blank" rel="noopener noreferrer" className="font-semibold text-fg hover:underline focus-visible:outline-2 focus-visible:outline-focus">Shah Dhairya (shahdhairyah.in)</a></span>
        <span className="flex flex-wrap justify-center gap-3">
          <a href="https://github.com/shahdhairya12/mailflare" target="_blank" rel="noopener noreferrer" className="hover:underline focus-visible:outline-2 focus-visible:outline-focus">Source code</a>
          <a href="https://github.com/shahdhairya12/mailflare/blob/main/LICENSE" target="_blank" rel="noopener noreferrer" className="hover:underline focus-visible:outline-2 focus-visible:outline-focus">AGPL-3.0</a>
        </span>
      </div>
    </footer>
  );
}
