import { expect, test } from "@playwright/test";

test("local app lock gates installed mode without changing the browser website", async ({ page }) => {
	await page.addInitScript(() => {
		localStorage.setItem("mail:installed-app-preferences:v1", JSON.stringify({ method: "password", timeout: 0, privateAlerts: true, gestures: true, haptics: false }));
		sessionStorage.setItem("mail:install-popup-dismissed-v3", "1");
	});
	await page.goto("/");
	await expect(page.locator("[data-public-home]")).toBeVisible();
	await expect(page.locator("[data-mail-app-locked]")).toHaveCount(0);
	await expect(page.getByRole("navigation", { name: "Installed app navigation" })).toHaveCount(0);

	await page.addInitScript(() => {
		const original = window.matchMedia.bind(window);
		window.matchMedia = (query: string) => {
			const result = original(query);
			if (query === "(display-mode: standalone)") Object.defineProperty(result, "matches", { value: true });
			return result;
		};
	});
	await page.goto("/inbox");
	await expect(page.getByRole("heading", { name: "Mail is locked" })).toBeVisible();
	await expect(page.getByLabel("Account password")).toBeVisible();
	await expect(page.getByRole("button", { name: "Use passkey" })).toBeVisible();
	await expect(page.getByRole("navigation", { name: "Installed app navigation" })).toHaveCount(0);
});
