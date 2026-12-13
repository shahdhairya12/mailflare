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
    <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
      <Button size="lg" asChild className="h-12 rounded-xl px-6 font-semibold">
        <Link href={hasUser ? "/inbox" : "/login"}>{hasUser ? t("home.openDashboard") : t("home.logIn")}<ArrowRight className="h-4 w-4" /></Link>
      </Button>
      <Button size="lg" variant="outline" asChild className="h-12 rounded-xl px-6"><Link href="/#features">Explore features</Link></Button>
    </div>
  );
}
