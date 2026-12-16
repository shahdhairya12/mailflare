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


test("installed fingerprint lock offers the device prompt and recovery methods", async ({page}) => {
	await page.addInitScript(() => {
		const original=window.matchMedia.bind(window);
		window.matchMedia=(query:string)=>{
			const result=original(query);
			if(query==="(display-mode: standalone)") Object.defineProperty(result,"matches",{value:true});
			return result;
		};
		localStorage.setItem("mail:installed-app-preferences:v1",JSON.stringify({method:"device",timeout:0,privateAlerts:true,gestures:true,haptics:false}));
	});
	await page.goto("/inbox");
	await expect(page.getByRole("heading",{name:"Mail is locked"})).toBeVisible();
	await expect(page.getByRole("button",{name:"Unlock with fingerprint / screen lock"})).toBeVisible();
	await page.getByRole("button",{name:"Use account password"}).click();
	await expect(page.getByLabel("Account password")).toBeVisible();
});

test("installed workspace fits its visible area and app settings stays accessible", async ({page}) => {
	await page.setViewportSize({width:360,height:740});
	await page.addInitScript(()=>{
		const original=window.matchMedia.bind(window);
		window.matchMedia=(query:string)=>{
			const result=original(query);
			if(query==="(display-mode: standalone)") Object.defineProperty(result,"matches",{value:true});
			return result;
		};
		localStorage.setItem("mail:app-lock-invited","1");
		sessionStorage.setItem("mail:notification-onboarding-dismissed","1");
	});
	const user={id:"test-admin",name:"Test Admin",email:"admin@example.test",role:"admin",isPrimaryAdmin:true,canManageMailboxes:true,canManageDomains:true,canManageUsers:true,calendarEnabled:true,driveEnabled:true,hasAvatar:false};
	await page.route("**/api/auth/me",route=>route.fulfill({json:{user,hasMailboxes:true,isSetup:true}}));
	for(const pathname of ["/inbox","/admin"]){
		await page.goto(pathname);
		const nav=page.getByRole("navigation",{name:"Installed app navigation"});
		await expect(nav).toBeVisible();
		await expect(nav.getByRole("button",{name:"App settings"})).toBeInViewport();
		await expect(page.getByRole("button",{name:"Open app settings",exact:true})).toBeInViewport();
		await nav.getByRole("button",{name:"App settings"}).click();
		const dialog=page.getByRole("dialog",{name:"App settings"});
		await expect(dialog).toBeVisible();
		await dialog.getByRole("button",{name:"Close",exact:true}).click();
		if(pathname==="/admin"){
			const main=page.locator("#main-content");
			await expect(main).toBeVisible();
			expect(await main.evaluate(el=>{el.scrollTop=10000;return el.scrollTop;})).toBeGreaterThan(0);
		}
	}
});
