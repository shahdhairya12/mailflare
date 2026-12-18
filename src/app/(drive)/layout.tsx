"use client";

import { SiteFooter } from "@/components/site-footer";
import { SkipToContent } from "@/components/skip-to-content";
import { Suspense } from "react";
import { AuthGuard } from "@/components/auth/auth-guard";
import { ComposeProvider } from "@/components/compose/compose-context";
import { LicenseIndicator } from "@/components/license-indicator";
import { MailSearchProvider } from "@/components/mail-search/mail-search-context";
import { MailboxProvider } from "@/components/mailbox-provider";
import { MailboxSelector } from "@/components/mailbox-selector";
import { SidebarAside, MobileMenuButton } from "@/components/sidebar-aside";
import { SidebarHeader } from "@/components/sidebar-header";
import { SidebarResizeBoundary } from "@/components/sidebar-resize-boundary";
import { SidebarProvider, useSidebar } from "@/components/sidebar-state";
import { ShortcutsProvider } from "@/components/shortcuts";
import { DriveNav } from "./drive-nav";
import { RouteTitle } from "@/components/route-title";

function DriveFrame({ children }: { children: React.ReactNode }) {
	const { mobile, toggle } = useSidebar();
	// Same grid and sidebar width as the dashboard, so the menu and the search line up and resizing carries over.
	return (
		<div className="safe-area grid h-dvh grid-cols-[minmax(0,1fr)] overflow-hidden bg-canvas transition-[grid-template-columns] md:grid-cols-[var(--sidebar-width)_minmax(0,1fr)]" style={{ transitionDuration: "var(--sidebar-transition-duration)" }}>
			<SkipToContent />
			<SidebarAside>
				<div className="flex h-full min-h-0 flex-col">
					<div className="shrink-0 px-3 pt-4"><SidebarHeader href="/inbox" /></div>
					<Suspense fallback={null}><DriveNav onNavigate={mobile ? toggle : undefined} /></Suspense>
				</div>
				<SidebarResizeBoundary />
			</SidebarAside>
			<div className="flex min-h-0 min-w-0 flex-col">
				<header className="flex h-16 w-full shrink-0 items-center gap-1 border-b border-line bg-surface px-2 sm:gap-2 sm:px-4 md:gap-3 text-sm">
					<MobileMenuButton className="ml-0 sm:ml-2" />
					<div id="drive-header-slot" className="flex min-w-0 flex-1 items-center" />
					<LicenseIndicator />
					<MailboxSelector />
				</header>
				<main id="main-content" tabIndex={-1} className="focus:outline-none min-h-0 min-w-0 flex-1 overflow-hidden p-2 sm:p-3">{children}</main>
				<SiteFooter compact />
			</div>
		</div>
	);
}

export default function DriveLayout({ children }: { children: React.ReactNode }) {
	return (
		<AuthGuard requireFeature="drive">
			<SidebarProvider mobileOverlay>
				<MailboxProvider>
					<ComposeProvider>
						<MailSearchProvider>
							<ShortcutsProvider>
							  <RouteTitle />
								<DriveFrame>{children}</DriveFrame>
							</ShortcutsProvider>
						</MailSearchProvider>
					</ComposeProvider>
				</MailboxProvider>
			</SidebarProvider>
		</AuthGuard>
	);
}
