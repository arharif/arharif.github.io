import {test,expect} from "@playwright/test";

test("World search and the historical campaign link reach the same game",async({page})=>{
  await page.addInitScript(()=>localStorage.setItem("x1:scene:tour","2d"));
  await page.goto("/search/?q=AI%20Guardian%20Adventure");
  await page.getByRole("link",{name:/World — AI Guardian Adventure/}).first().click();
  await expect(page).toHaveURL(/\/world-tour\/?$/);
  await page.goto("/games/?game=world-campaign");
  await expect(page.getByRole("button",{name:/Watch introduction/})).toBeVisible();
});

test("Only a ready sandbox dismisses the loading notice",async({page})=>{
  await page.goto("/games/?game=chrono-jump");
  await expect(page.frameLocator("iframe").getByRole("button",{name:"Start",exact:true})).toBeVisible();
  await expect(page.locator(".independent [role=status]")).toHaveCount(0);
  await page.route("**/independent/digital-maze.html",r=>r.fulfill({status:404,body:"Unavailable"}));
  await page.clock.install();
  await page.goto("/games/?game=digital-maze");
  const status=page.locator(".independent [role=status]");
  await expect(status).toContainText("Loading");
  await page.clock.fastForward(12500);
  await expect(status).toContainText("unavailable");
  await page.getByRole("button",{name:"Close game"}).click();
  await expect(page.locator("iframe")).toHaveCount(0);
});
