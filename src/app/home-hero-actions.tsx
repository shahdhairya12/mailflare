"use client";

import Link from "next/link";
import { ArrowRight } from "@/components/icons";
import { useLanguage } from "@/components/language-provider";
import { Button } from "@/design-system";
import { InstallMailApp } from "@/components/providers";
import { useHomeAuth } from "./home-auth";

export function HomeHeroActions() {
  const { t } = useLanguage();
  const hasUser = !!useHomeAuth();
  return (
    <div className="mt-6 sm:mt-8">
    <div className="flex flex-wrap items-center gap-3">
      <Button size="lg" asChild className="h-12 w-full rounded-xl px-4 font-semibold sm:w-auto sm:px-6">
        <Link href={hasUser ? "/inbox" : "/login"}>{hasUser ? t("home.openDashboard") : t("home.logIn")}<ArrowRight className="h-4 w-4" /></Link>
      </Button>
      <Button size="lg" variant="outline" asChild className="h-12 w-full rounded-xl px-4 sm:w-auto sm:px-6"><Link href="/#features">Explore features</Link></Button>
    </div>
    <InstallMailApp className="mt-4" />
    </div>
  );
}
