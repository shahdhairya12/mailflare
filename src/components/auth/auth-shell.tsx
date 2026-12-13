"use client";

import { useState } from "react";
import { useBranding } from "@/components/branding-provider";
import { LanguageSelector } from "@/components/language-selector";
import type { AuthShellProps } from "./types";

export function AuthShell({
  icon: Icon,
  title,
  description,
  children,
  footer,
  steps,
}: AuthShellProps) {
  const branding = useBranding();
  const [iconUrl, setIconUrl] = useState(branding.iconUrl);
  const [iconFailed, setIconFailed] = useState(false);
  const [brandingIconUrl, setBrandingIconUrl] = useState(branding.iconUrl);

  // Start over with the new icon whenever the branding icon changes.
  if (brandingIconUrl !== branding.iconUrl) {
    setBrandingIconUrl(branding.iconUrl);
    setIconUrl(branding.iconUrl);
    setIconFailed(false);
  }

  return (
    <div className="safe-area flex min-h-dvh items-center justify-center bg-canvas text-fg sm:p-6 lg:p-10">
      <main className="mx-auto grid min-h-dvh w-full max-w-5xl grid-rows-[auto_1fr] overflow-hidden bg-surface sm:min-h-0 sm:rounded-3xl sm:border sm:border-line sm:shadow-xl lg:grid-cols-2 lg:grid-rows-none">
        <section className="flex min-w-0 flex-col gap-6 border-b border-line bg-accent-surface p-6 sm:p-10 lg:border-e lg:border-b-0 lg:p-12">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-surface shadow-sm">
              {iconFailed ? (
                <Icon className="h-8 w-8 text-accent" />
              ) : (
                <img
                  src={iconUrl}
                  onError={() => {
                    if (iconUrl !== "/icon-96.png") setIconUrl("/icon-96.png");
                    else setIconFailed(true);
                  }}
                  alt=""
                  className="h-8 w-8 object-contain"
                />
              )}
            </span>
            <span className="truncate text-lg font-semibold tracking-tight text-fg">
              {branding.appName}
            </span>
          </div>

          <div className="lg:my-auto">
            <h1 className="max-w-md text-3xl font-semibold leading-tight tracking-tight text-fg sm:text-4xl">
              {title}
            </h1>
            {description && (
              <p className="mt-4 max-w-md text-base leading-7 text-fg-secondary">
                {description}
              </p>
            )}
          </div>

          <div className="mt-auto hidden pt-8 lg:block">
            <LanguageSelector variant="text" />
          </div>
        </section>

        <section className="flex min-w-0 flex-col justify-start p-6 sm:justify-center sm:p-10 lg:p-12">
          {steps && (
            <div className="mb-6 flex flex-wrap gap-2 text-xs font-semibold">
              {steps.map((step, index) => (
                <span key={step.label} className="flex items-center gap-2">
                  <span
                    className={
                      step.active ? "rounded-full bg-accent-tint px-3 py-1 text-accent-strong" : "px-3 py-1 text-fg-muted"
                    }
                  >
                    {index + 1} {step.label}
                  </span>
                  {index < steps.length - 1 && (
                    <span className="text-fg-subtle">/</span>
                  )}
                </span>
              ))}
            </div>
          )}
          <div className="w-full">{children}</div>
          {footer && (
            <div className="mt-8 border-t border-line pt-6 text-sm font-medium text-accent-strong">
              {footer}
            </div>
          )}
          <div className="mt-auto pt-8 lg:hidden">
            <LanguageSelector variant="text" />
          </div>
        </section>
      </main>
    </div>
  );
}
