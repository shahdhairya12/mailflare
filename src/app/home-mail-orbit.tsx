import { Globe2, KeyRound, Mail, Users } from "@/components/icons";

const capabilities = [
  { icon: Globe2, title: "Your identity", description: "Custom domains" },
  { icon: KeyRound, title: "Your access", description: "Password & passkeys" },
  { icon: Users, title: "Your team", description: "Shared mailboxes" },
  { icon: Mail, title: "Your conversations", description: "Send & receive" },
];

export function HomeMailOrbit({ appName, artworkUrl }: { appName: string; artworkUrl: string }) {
  return (
    <section aria-label="Mail connected workspace" className="overflow-hidden rounded-3xl border border-line bg-surface shadow-lg">
      <div className="relative isolate flex min-h-64 flex-col items-center justify-center overflow-hidden bg-accent-surface px-5 py-10 sm:min-h-80">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 flex items-center justify-center overflow-hidden">
          <div className="absolute aspect-square w-full rounded-full border border-line-strong opacity-60" />
          <div className="absolute aspect-square w-3/4 rounded-full border border-line-strong bg-accent-tint opacity-70" />
          <div className="absolute aspect-square w-1/2 rounded-full border border-line-strong" />
        </div>
        <div className="w-40 max-w-full rounded-3xl border border-line bg-surface p-2 shadow-xl sm:w-48"><img src={artworkUrl} width={192} height={192} alt={appName + " branding"} className="aspect-square w-full rounded-2xl object-contain" /></div>
        <p className="mt-4 text-2xl font-semibold tracking-tight">{appName}</p><p className="mt-1 text-xs font-medium text-fg-muted">By Shah Dhairya</p>
      </div>
      <div className="grid grid-cols-2 gap-px border-t border-line bg-line">
        {capabilities.map(({icon:Icon,title,description})=><div key={title} className="min-w-0 bg-surface p-4 sm:p-5"><Icon className="mb-2 h-5 w-5 text-accent" /><p className="text-sm font-semibold">{title}</p><p className="mt-1 text-xs leading-5 text-fg-muted">{description}</p></div>)}
      </div>
      <p className="border-t border-line px-4 py-3 text-center text-xs font-medium text-fg-secondary">One identity. One connected workspace.</p>
    </section>
  );
}
