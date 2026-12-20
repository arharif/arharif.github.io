import { expect, test } from "@playwright/test";

test("a real WebGL loss pauses the same round and restoration allows safe resume", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "Requires the Chromium WebGL fixture");
  test.setTimeout(60000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 760, height: 800 });
  await page.goto("/games?game=x1-super-adventure");
  await page.getByRole("button", { name: "Start game" }).click();
  const ready = page.locator("canvas[data-ready=true]");
  await expect(ready).toBeVisible({ timeout: 15000 });
  const hud = page.getByLabel("Game statistics");
  await expect(page.locator(".arcade-fps")).toHaveText(/^\d+ FPS$/, { timeout: 10000 });
  const canvas = await ready.elementHandle();
  const extension = await canvas!.evaluateHandle(
    (element) => (element as HTMLCanvasElement).getContext("webgl2")!.getExtension("WEBGL_lose_context")!,
  );
  await extension.evaluate((driver) => driver.loseContext());
  await expect(page.getByRole("alert")).toContainText("Graphics interrupted");
  const paused = await hud.innerText();
  await expect(ready).toHaveAttribute("data-renderer","lightweight");
  await extension.evaluate((driver) => driver.restoreContext());
  await expect(page.getByRole("heading", { name: "Paused" })).toBeVisible({ timeout: 10000 });
  expect(await hud.innerText()).toBe(paused);
  await page.getByRole("button", { name: "Resume game" }).click();
  await expect(ready).toBeVisible();
  await expect.poll(() => hud.innerText()).not.toBe(paused);
  expect(await canvas!.evaluate((el) => el.isConnected)).toBe(true);
  await page.getByRole("button", { name: "Restart", exact: true }).click();
  await page.getByText("Restart round",{exact:true}).click();
  await expect.poll(() => canvas!.evaluate((el) => el.isConnected)).toBe(false);
  await expect(ready).toBeVisible({ timeout: 15000 });
  expect(errors).toEqual([]);
});

test("blocked graphics still starts the requested game and retains it in recent games", async ({
  browser,
}) => {
  const ctx = await browser.newContext({ hasTouch: true, viewport: { width: 360, height: 740 } });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = new Proxy(original, {
      apply(fn, node, args) {
        if (args[0] === "webgl2") throw new Error("Canvas access denied");
        return Reflect.apply(fn, node, args);
      },
    });
  });
  await page.goto("/games?game=neon-racing");
  await page.getByRole("button",{name:"Start game"}).tap()
  const canvas=page.locator('canvas[data-ready=true]')
  await expect(canvas).toHaveAttribute("data-renderer","lightweight")
  await expect(canvas).toHaveAccessibleName("Neon Racing play area")
  await page.getByText(/Retry 3D/).tap()
  await expect(page.getByText("Resume game")).toBeVisible()
  await page.getByText("Resume game").tap()
  await expect(canvas).toBeFocused()
  expect(await page.evaluate(() => Number(localStorage.getItem("x1-arcade-started:neon-racing")))).toBeGreaterThan(0);
  await ctx.close();
});
