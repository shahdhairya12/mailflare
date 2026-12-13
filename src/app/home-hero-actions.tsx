"use client";

import Link from "next/link";
import { ArrowRight } from "@/components/icons";
import { useLanguage } from "@/components/language-provider";
import { Button } from "@/design-system";
import { useHomeAuth } from "./home-auth";

export function HomeHeroActions() {
	const { t } = useLanguage();
	const hasUser = !!useHomeAuth();

	return (
		<div className="mt-8 flex flex-col gap-3 sm:flex-row">
			<Button size="lg" asChild className="h-12 rounded-xl px-6 font-semibold">
				<Link href={hasUser ? "/inbox" : "/register"}>
					{hasUser ? t("home.openDashboard") : t("home.createAccount")}
					<ArrowRight className="h-4 w-4" />
				</Link>
			</Button>
			<Button size="lg" variant="outline" asChild className="h-12 rounded-xl border-line bg-surface px-6 font-semibold">
				<Link href={hasUser ? "/inbox" : "/login"}>
					{hasUser ? t("home.viewInbox") : t("home.logIn")}
				</Link>
			</Button>
		</div>
	);
}
