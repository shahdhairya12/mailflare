"use client";

import { SettingsHeading } from "@/components/settings/settings-heading";
import { useLanguage } from "@/components/language-provider";
import { PasswordSettings } from "@/components/settings/password-settings";
import { PasskeySettings } from "@/components/settings/passkey-settings";
import { TwoStepSettings } from "@/components/settings/two-step-settings";
import { SecurityOverview } from "@/components/settings/security-overview";
import { BrowserSessionSettings } from "@/components/settings/browser-session-settings";
import { DeviceSettings } from "@/components/settings/device-settings";

export default function SecuritySettingsPage() {
	const { t } = useLanguage();
	return <div className="space-y-8 pb-4">
		<section className="space-y-4">
			<SettingsHeading title={t("settingsPage.security.title")} description={t("settingsPage.security.description")} />
			<SecurityOverview />
			<div className="space-y-6 rounded-2xl border border-line bg-surface p-4 sm:p-6">
				<div>
					<h2 className="text-lg font-semibold text-fg">{t("signIn.methodsTitle")}</h2>
					<p className="mt-1 text-sm text-fg-muted">{t("signIn.methodsDescription")}</p>
				</div>
				<div className="space-y-4">
					<h3 className="text-sm font-semibold text-fg">{t("signIn.passwordTitle")}</h3>
					<PasswordSettings />
				</div>
				<div id="passkeys" className="scroll-mt-6 space-y-4 border-t border-line pt-6">
					<div>
						<h3 className="text-sm font-semibold text-fg">{t("passkey.settingsTitle")}</h3>
						<p className="mt-1 text-sm text-fg-muted">{t("passkey.settingsDescription")}</p>
					</div>
					<PasskeySettings />
				</div>
			</div>
			<div id="two-step" className="scroll-mt-6 rounded-2xl border border-line bg-surface p-4 sm:p-6">
				<TwoStepSettings />
			</div>
			<BrowserSessionSettings />
			<div className="space-y-4 rounded-2xl border border-line bg-surface p-4 sm:p-6">
				<div>
					<h2 className="text-lg font-semibold text-fg">{t("settingsPage.security.devices")}</h2>
					<p className="mt-1 text-sm text-fg-muted">{t("settingsPage.security.devicesDescription")}</p>
				</div>
				<DeviceSettings />
			</div>
		</section>
	</div>;
}
