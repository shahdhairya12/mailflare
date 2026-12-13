import { Globe2, KeyRound, Mail, Users } from "@/components/icons";

const capabilities = [
  { icon: Globe2, title: "Your identity", description: "Custom domains" },
  { icon: KeyRound, title: "Your access", description: "Password & passkeys" },
  { icon: Users, title: "Your team", description: "Shared mailboxes" },
  { icon: Mail, title: "Your conversations", description: "Send & receive" },
];

export function HomeMailOrbit({ appName, artworkUrl }: { appName: string; artworkUrl: string }) {
  return (
    <section aria-label="Mail connected workspace" className="relative isolate min-w-0 overflow-hidden rounded-3xl border border-line bg-surface p-4 shadow-lg sm:p-6">
      <header className="relative flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-accent-strong">The Mail experience</span>
        <span className="text-xs text-fg-muted">Self-hosted by design</span>
      </header>
      <div className="relative isolate mt-6 grid min-w-0 grid-cols-2 items-center gap-3 sm:gap-4">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 flex items-center justify-center overflow-hidden">
          <div className="absolute aspect-square w-full max-w-96 rounded-full border border-line" />
          <div className="absolute aspect-square w-3/4 rounded-full border border-line-strong bg-accent-tint opacity-40" />
          <div className="absolute aspect-square w-1/2 rounded-full border border-line" />
        </div>
        {capabilities.slice(0, 2).map(({ icon: Icon, title, description }) => (
          <div key={title} className="min-w-0 rounded-2xl border border-line bg-surface p-3 shadow-sm sm:p-4">
            <Icon className="mb-2 h-5 w-5 text-accent" />
            <p className="text-sm font-semibold leading-tight">{title}</p>
            <p className="mt-1 text-xs leading-5 text-fg-muted">{description}</p>
          </div>
        ))}
        <div className="col-span-2 flex flex-col items-center justify-center gap-3 py-4">
          <div className="w-40 max-w-full rounded-3xl border border-line bg-surface p-2 shadow-xl sm:w-48">
            <img src={artworkUrl} width={192} height={192} alt={appName + " branding"} className="aspect-square w-full rounded-2xl object-contain" />
          </div>
          <div className="text-center">
            <p className="text-2xl font-semibold tracking-tight">{appName}</p>
            <p className="mt-1 text-xs font-medium text-fg-muted">By Shah Dhairya</p>
          </div>
        </div>
        {capabilities.slice(2).map(({ icon: Icon, title, description }) => (
          <div key={title} className="min-w-0 rounded-2xl border border-line bg-surface p-3 shadow-sm sm:p-4">
            <Icon className="mb-2 h-5 w-5 text-accent" />
            <p className="text-sm font-semibold leading-tight">{title}</p>
            <p className="mt-1 text-xs leading-5 text-fg-muted">{description}</p>
          </div>
        ))}
      </div>
      <div className="mt-6 border-t border-line pt-4 text-center">
        <p className="text-sm font-semibold tracking-tight">Everything connected. Nothing unnecessary.</p>
        <p className="mt-1 text-xs leading-5 text-fg-muted">One workspace, built around your communication.</p>
      </div>
    </section>
  );
}
