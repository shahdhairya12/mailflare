"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/design-system";
import type { LicenseStatus } from "@/lib/licenses/types";
import { loadLicenseIndicatorStatus } from "./license-indicator-utils";
import { LICENSE_STATUS_CHANGED_EVENT } from "@/lib/licenses/constants";

export function LicenseIndicator() {
	const [license, setLicense] = useState<LicenseStatus | null>(null);

	useEffect(() => {
		let cancelled = false;

		function load() {
			void loadLicenseIndicatorStatus().then((nextLicense) => {
				if (!cancelled) setLicense(nextLicense);
			});
		}

		load();
		window.addEventListener(LICENSE_STATUS_CHANGED_EVENT, load);
		return () => {
			cancelled = true;
			window.removeEventListener(LICENSE_STATUS_CHANGED_EVENT, load);
		};
	}, []);

	if (!license) return null;

	return (
		<Button variant="outline" size="sm" asChild>
      <Link href="/licenses" aria-label="License / Upgrade"><span className="sm:hidden">License</span><span className="hidden sm:inline">License / Upgrade</span></Link>
    </Button>
	);
}
