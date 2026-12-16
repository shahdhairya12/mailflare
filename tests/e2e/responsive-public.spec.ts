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
      await page.addInitScript(() => sessionStorage.setItem("mail:install-popup-dismissed-v3", "1"));
      await page.goto("/");
      const home = page.locator("[data-public-home]");
      await expect(home).toBeVisible();
      await expect(home.getByRole("link", { name: "Explore features" })).toBeVisible();
      const popup = page.getByRole("dialog", { name: "Install Mail App" });
      if (await popup.isVisible()) await popup.getByRole("button", { name: "Not now" }).click();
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

test("eligible browser receives a real install action and can dismiss it", async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => document.querySelector("dialog[aria-labelledby='mail-install-title']") !== null);
  await page.evaluate(() => {
    const event = new Event("beforeinstallprompt", { cancelable: true });
    Object.defineProperties(event, {
      prompt: { value: () => { document.body.dataset.installInvoked = "yes"; return Promise.resolve(); } },
      userChoice: { value: Promise.resolve({ outcome: "accepted" }) },
    });
    window.dispatchEvent(event);
  });
  const popup = page.getByRole("dialog", { name: "Install Mail App" });
  await expect(popup).toBeVisible();
  await popup.getByRole("button", { name: "Install App" }).click();
  await expect(page.locator("body")).toHaveAttribute("data-install-invoked", "yes");
  await expect(popup).not.toBeVisible();
});
test("Not now dismisses the installation popup without installing", async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => document.querySelector("dialog[aria-labelledby='mail-install-title']") !== null);
  await page.evaluate(() => {
    const event = new Event("beforeinstallprompt", { cancelable: true });
    Object.defineProperties(event, {
      prompt: { value: () => { document.body.dataset.installInvoked = "yes"; return Promise.resolve(); } },
      userChoice: { value: Promise.resolve({ outcome: "dismissed" }) },
    });
    window.dispatchEvent(event);
  });
  const popup = page.getByRole("dialog", { name: "Install Mail App" });
  await expect(popup).toBeVisible();
  await popup.getByRole("button", { name: "Not now" }).click();
  await expect(popup).not.toBeVisible();
  await expect(page.locator("body")).not.toHaveAttribute("data-install-invoked", "yes");
  expect(await page.evaluate(() => sessionStorage.getItem("mail:install-popup-dismissed-v3"))).toBe("1");
});

test("installation invitation appears on arrival without a native install event", async ({ page }) => {
  await page.addInitScript(() => window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true));
  await page.goto("/");
  const popup = page.getByRole("dialog", { name: "Install Mail App" });
  await expect(popup).toBeVisible();
  await expect(popup.getByRole("button", { name: "Install App" })).toBeEnabled();
  await popup.getByRole("button", { name: "Install App" }).click();
  await expect(popup.getByRole("status")).toContainText(/browser has not offered direct installation|Safari requires/);
  await popup.getByRole("button", { name: "Not now" }).click();
  await expect(popup).not.toBeVisible();
});
