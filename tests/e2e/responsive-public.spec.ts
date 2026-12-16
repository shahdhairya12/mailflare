import { expect, test } from "@playwright/test";

const publicRoutes = ["/", "/login", "/forgot-password", "/about", "/legal"];

for (const width of [320, 390, 768, 1440]) {
  test.describe(`Responsive public pages at ${width}px`, () => {
    test.use({ viewport: { width, height: 800 } });
    test("public pages render without horizontal overflow", async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", error => errors.push(error.message));
      for (const route of publicRoutes) {
        const response = await page.goto(route);
        expect(response?.ok(), route).toBeTruthy();
        await expect(page.locator("h1").first()).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), route).toBeLessThanOrEqual(1);
      }
      expect(errors).toEqual([]);
    });

    test("home navigation and installation do not cover page controls", async ({ page }) => {
      await page.goto("/");
      const home = page.locator("[data-public-home]");
      await expect(home).toBeVisible();
      await expect(home.getByRole("link", { name: "Explore features" })).toBeVisible();
      const install = home.getByRole("complementary", { name: "Install Mail app" });
      await expect(install).toBeVisible();
      expect(await install.evaluate(el => getComputedStyle(el).position)).not.toBe("fixed");
      if (width < 1280) {
        const menu = page.locator("summary").filter({ hasText: "Explore Mail" });
        await expect(menu).toBeVisible();
        await menu.click();
        const mobile = page.getByRole("navigation", { name: "Mobile navigation" });
        await expect(mobile.getByRole("link", { name: "Features" })).toBeVisible();
        await mobile.getByRole("link", { name: "Features" }).click();
        await expect(page.locator("#features")).toBeInViewport();
      } else {
        await expect(page.getByRole("navigation", { name: "Main navigation" })).toBeVisible();
      }
    });
  });
}
