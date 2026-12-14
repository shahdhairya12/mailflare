import { CalendarDays, Folder, Globe2, Inbox, KeyRound, Mail, ShieldCheck, Users } from "@/components/icons";

const capabilities = [
  { icon: Globe2, title: "Custom domains", description: "Your email identity" },
  { icon: KeyRound, title: "Passkey support", description: "Flexible sign-in" },
  { icon: Users, title: "Shared mailboxes", description: "Work together" },
];

export function HomeMailOrbit({ appName, artworkUrl }: { appName: string; artworkUrl: string }) {
  return (
    <section aria-label="Mail workspace illustration" className="overflow-hidden rounded-3xl border border-line bg-surface shadow-xl">
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-2"><img src={artworkUrl} width={32} height={32} alt="" className="h-8 w-8 rounded-lg object-contain"/><span className="truncate text-sm font-semibold">{appName}</span></div>
        <span className="rounded-full border border-line bg-surface-subtle px-2 py-1 text-[10px] font-medium text-fg-muted">Workspace preview</span>
      </div>
      <div className="relative isolate overflow-hidden bg-linear-to-br from-accent-tint via-accent-surface to-surface p-4 sm:p-6">
        <div aria-hidden="true" className="absolute -end-20 -top-24 -z-10 h-72 w-72 rounded-full border border-line-strong opacity-40"/>
        <div className="grid gap-3 sm:grid-cols-[3.5rem_minmax(0,1fr)]">
          <div aria-hidden="true" className="hidden flex-col items-center gap-4 rounded-2xl border border-line bg-surface py-5 text-fg-muted sm:flex"><span className="rounded-xl bg-accent-tint p-2 text-accent-strong"><Inbox className="h-5 w-5"/></span><CalendarDays className="h-5 w-5"/><Folder className="h-5 w-5"/><Users className="h-5 w-5"/></div>
          <div className="min-w-0 rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-5">
            <div className="flex items-center justify-between gap-2"><div><p className="text-xs text-fg-muted">Your workspace</p><p className="mt-1 text-2xl font-semibold tracking-tight">Inbox</p></div><span className="rounded-xl bg-accent-tint p-3 text-accent-strong"><Mail className="h-6 w-6"/></span></div>
            <div className="mt-5 space-y-2">{["Conversations","Calendar","Drive"].map((label,i)=><div key={label} className="flex items-center gap-3 rounded-xl border border-line bg-surface-subtle p-3"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-surface text-accent">{i===0?<Mail className="h-4 w-4"/>:i===1?<CalendarDays className="h-4 w-4"/>:<Folder className="h-4 w-4"/>}</span><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{label}</p><div aria-hidden="true" className="mt-2 h-1.5 w-3/5 rounded-full bg-surface-strong"/></div></div>)}</div>
            <div className="mt-4 flex items-center gap-2 text-xs text-fg-muted"><ShieldCheck className="h-4 w-4 text-accent"/>Access controlled by your account</div>
          </div>
        </div>
      </div>
      <div className="grid gap-px bg-line sm:grid-cols-3">{capabilities.map(({icon:Icon,title,description})=><div key={title} className="min-w-0 bg-surface p-4"><Icon className="mb-2 h-5 w-5 text-accent"/><p className="text-sm font-semibold">{title}</p><p className="mt-1 text-xs text-fg-muted">{description}</p></div>)}</div>
    </section>
  );
}
