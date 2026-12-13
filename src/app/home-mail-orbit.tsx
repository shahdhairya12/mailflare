import { Globe2, KeyRound, Mail, Users } from "@/components/icons";

const capabilities = [
  { icon: Globe2, title: "Your identity", description: "Custom domains" },
  { icon: KeyRound, title: "Your access", description: "Password & passkeys" },
  { icon: Users, title: "Your team", description: "Shared mailboxes" },
  { icon: Mail, title: "Your conversations", description: "Send & receive" },
];

export function HomeMailOrbit({ appName, artworkUrl }: { appName: string; artworkUrl: string }) {
  return (
    <section aria-label="Mail connected workspace" className="relative isolate overflow-hidden rounded-3xl border border-line bg-accent-surface p-5 sm:p-8">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 flex items-center justify-center overflow-hidden">
        <div className="absolute aspect-square w-full max-w-2xl rounded-full border border-line-strong" />
        <div className="absolute aspect-square w-3/4 max-w-lg rounded-full border border-line-strong bg-accent-tint opacity-60" />
        <div className="absolute aspect-square w-1/2 max-w-sm rounded-full border border-line-strong" />
      </div>
      <div className="grid items-center gap-6 lg:grid-cols-3">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
          {capabilities.slice(0,2).map(({icon:Icon,title,description})=><div key={title} className="flex min-w-0 items-center gap-3 rounded-2xl border border-line bg-surface p-4 shadow-sm"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-tint text-accent"><Icon className="h-5 w-5" /></span><div className="min-w-0"><p className="font-semibold text-sm">{title}</p><p className="mt-1 text-xs text-fg-muted">{description}</p></div></div>)}
        </div>
        <div className="flex flex-col items-center justify-center gap-3 py-4">
          <div className="w-48 max-w-full rounded-3xl border border-line bg-surface p-2 shadow-xl"><img src={artworkUrl} width={192} height={192} alt={appName + " branding"} className="aspect-square w-full rounded-2xl object-contain" /></div>
          <div className="text-center"><p className="text-2xl font-semibold tracking-tight">{appName}</p><p className="mt-1 text-xs text-fg-muted">By Shah Dhairya</p></div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
          {capabilities.slice(2).map(({icon:Icon,title,description})=><div key={title} className="flex min-w-0 items-center gap-3 rounded-2xl border border-line bg-surface p-4 shadow-sm"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-tint text-accent"><Icon className="h-5 w-5" /></span><div className="min-w-0"><p className="font-semibold text-sm">{title}</p><p className="mt-1 text-xs text-fg-muted">{description}</p></div></div>)}
        </div>
      </div>
      <p className="mt-4 text-center text-xs font-medium text-fg-secondary">One identity. One connected workspace.</p>
    </section>
  );
}
