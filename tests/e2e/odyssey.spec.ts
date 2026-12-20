import { expect, test } from "@playwright/test";

test("a keyboard jump earns a real IndexedDB checkpoint and resumes without a completed round", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "WebGL fixture");
  test.setTimeout(60000);
  await page.setViewportSize({ width: 740, height: 760 });
  await page.clock.install();
  await page.goto("/games?game=x1-super-adventure");
  await page.getByLabel("Challenge",{exact:true}).selectOption("3")
  await expect(page.getByText("Celestial Odyssey · Sunken Gardens")).toBeVisible();
  await page.getByRole("button", { name: "Start game" }).click();
  const canvas = page.locator("canvas[data-ready=true]");
  await expect(canvas).toBeVisible({ timeout: 15000 });
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 1000)));
  await page.keyboard.down("w");
  for (let i = 0; i < 12; i++) await page.clock.fastForward(100);
  await page.keyboard.press("Space");
  for (let i = 0; i < 12; i++) await page.clock.fastForward(100);
  await page.keyboard.up("w");
  for (let i = 0; i < 3; i++) await page.clock.fastForward(100);
  await expect(page.getByLabel("Game statistics")).toContainText("1/3");
  await page.clock.resume();
  await page.reload();
  await page.getByRole("button", { name: /Continue Restore the garden bridge/ }).click();
  await expect(canvas).toBeVisible({ timeout: 15000 });
  await expect(page.getByLabel("Game statistics")).toContainText("1/3");
  const progress = await page.evaluate(
    () =>
      new Promise<{ xp: number; rounds: number }>((resolve, reject) => {
        const req = indexedDB.open("x1-arcade-v1", 1);
        req.onsuccess = () => {
          const db = req.result;
          const read = db.transaction("player").objectStore("player").get("local");
          read.onsuccess = () => {
            resolve(read.result);
            db.close();
          };
          read.onerror = () => reject(read.error);
        };
      }),
  );
  expect(progress.xp).toBe(0);
  expect(progress.rounds).toBe(0);
});
