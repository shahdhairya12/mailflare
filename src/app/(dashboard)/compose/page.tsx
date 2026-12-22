"use client";

import { useLanguage } from "@/components/language-provider";
import { ComposeForm } from "@/components/compose/compose-form";

export default function ComposePage() {
	const { t } = useLanguage();
	return (
		<div className="h-full overflow-auto bg-canvas p-3 sm:p-6">
			<div className="mx-auto mb-4 max-w-5xl">
				<h1 className="text-2xl font-semibold tracking-tight text-fg">{t("compose.pageTitle")}</h1>
				<p className="mt-1 text-sm text-fg-muted">{t("compose.pageDescription")}</p>
			</div>
			<div className="mx-auto max-w-5xl"><ComposeForm mode="page" /></div>
		</div>
	);
}
