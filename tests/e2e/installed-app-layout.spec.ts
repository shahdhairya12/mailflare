import { expect, test } from "@playwright/test";

for (const width of [320, 390]) {
	test.describe("Installed layout at " + width + "px", () => {
		test.use({ viewport: { width, height: 800 }, hasTouch: true, serviceWorkers: "block" });
		test("admin scrolls and Inbox settings remain reachable", async ({ page }) => {
			// Use an isolated mock session; never modify real accounts or email data.
			await page.addInitScript(() => {
				const original = window.matchMedia.bind(window);
				window.matchMedia = (query: string) => {
					const result = original(query);
					if (query === "(display-mode: standalone)") Object.defineProperty(result, "matches", { value: true });
					return result;
				};
				localStorage.setItem("mail:app-lock-invited", "1");
				localStorage.setItem("mail:push-disabled", "1");
				localStorage.removeItem("mail:installed-app-preferences:v1");
				sessionStorage.setItem("mail:install-popup-dismissed-v3", "1");
			});
			await page.route("**/api/auth/me", route => route.fulfill({ json: {
				isSetup: true, hasMailboxes: true, managesDns: true,
				user: { id: "app-layout-test", email: "test@example.test", name: "Layout test", role: "admin", isPrimaryAdmin: true, canManageMailboxes: true, canManageDomains: true, canManageUsers: true, calendarEnabled: true, driveEnabled: true, hasAvatar: false },
			} }));
			await page.goto("/admin");
			const main = page.locator("[data-mail-workspace-shell] main#main-content");
			const nav = page.getByRole("navigation", { name: "Installed app navigation" });
			await expect(main).toBeVisible({ timeout: 20000 });
			await expect(nav).toBeInViewport();
			await expect.poll(() => main.evaluate(el => el.scrollHeight > el.clientHeight)).toBe(true);
			await main.evaluate(el => { el.scrollTop = el.scrollHeight; });
			await expect.poll(() => main.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
			await nav.getByRole("link", { name: "Inbox", exact: true }).click();
			await expect(page).toHaveURL(/\/inbox/);
			const appSettings = nav.getByRole("button", { name: "App settings", exact: true });
			await expect(appSettings).toBeInViewport();
			// Playwright's normal click also checks that Compose or another overlay is not intercepting it.
			await appSettings.click();
			await expect(page.getByRole("dialog", { name: "App settings" })).toBeVisible();
			await page.getByRole("dialog", { name: "App settings" }).getByRole("button", { name: "Close", exact: true }).click();
			await page.getByRole("button", { name: "Open app settings", exact: true }).click();
			await expect(page.getByRole("dialog", { name: "App settings" })).toBeVisible();
		});
	});
}
