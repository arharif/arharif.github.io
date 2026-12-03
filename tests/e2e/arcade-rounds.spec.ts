import { test, expect } from "@playwright/test";
import { activeGames } from "../../src/components/arcade/entertainment/catalogue";

test("the catalogue loads original covers, filters and persisted favorites", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/games");
  await expect(page.getByRole("heading", { name: "X1 Arcade." })).toBeVisible();
  await expect(page.locator(".arcade-game-card")).toHaveCount(20);
  for (const card of await page.locator(".arcade-card-art img").all()) {
    await card.scrollIntoViewIfNeeded();
    await expect
      .poll(() => card.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0))
      .toBe(true);
  }
  await page.getByRole("button", { name: "Sports", exact: true }).click();
  await expect(page.locator(".arcade-game-card")).toHaveCount(4);
  await page.getByRole("searchbox", { name: "Search games" }).fill("bowling");
  const card = page.locator(".arcade-game-card");
  await expect(card).toHaveCount(1);
  await card.getByRole("button", { name: /Add to favorites/ }).click();
  await page.reload();
  await page.getByRole("button", { name: "Favorites", exact: true }).click();
  await expect(card).toHaveCount(1);
  await expect(card.getByRole("heading")).toHaveText("X1 Bowling");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

const inputs: Record<string, { key: string; stat: string; duration: number }> = {
  "x1-football": { key: "Space", stat: "Shot power", duration: 320 },
  "x1-super-adventure": { key: "w", stat: "Time", duration: 500 },
  "neon-racing": { key: "w", stat: "Speed", duration: 630 },
  "city-driver": { key: "w", stat: "Speed", duration: 490 },
  "x1-basketball": { key: "Space", stat: "Power (aim 65%)", duration: 410 },
  "grand-adventure": { key: "w", stat: "Time", duration: 1250 },
  "speed-kart": { key: "w", stat: "Speed", duration: 580 },
  "skyline-runner": { key: "Space", stat: "To helipad", duration: 490 },
  "space-explorer": { key: "Space", stat: "Speed", duration: 570 },
  "flight-simulator": { key: "Shift", stat: "Flaps", duration: 410 },
  "x1-tennis": { key: "w", stat: "Ball", duration: 1500 },
  "x1-chess": { key: "ArrowRight", stat: "Cursor", duration: 410 },
  "mountain-rider": { key: "Shift", stat: "Speed", duration: 590 },
  "lost-kingdom": { key: "w", stat: "Daylight", duration: 1250 },
  "battle-arena": { key: "Shift", stat: "Dash", duration: 420 },
  "neon-maze": { key: "Space", stat: "Hints used", duration: 420 },
  "ocean-explorer": { key: "Shift", stat: "Depth", duration: 570 },
  "x1-bowling": { key: "Space", stat: "Power", duration: 620 },
  "gravity-shift": { key: "ArrowLeft", stat: "Field", duration: 430 },
  "survival-island": { key: "Shift", stat: "Water", duration: 1280 },
};

for (const game of activeGames) {
  test(
    game.title + " renders and handles its own controls, pause and restart",
    async ({ page, browserName }) => {
      test.skip(browserName !== "chromium", "Chromium is the WebGL rendering fixture");
      test.setTimeout(45_000);
      if (activeGames.indexOf(game) % 2) await page.setViewportSize({ width: 390, height: 844 });
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.goto("/games?game=" + game.key);
      const room = page.getByRole("dialog", { name: game.title, exact: true });
      await room.getByRole("button", { name: "Start game", exact: true }).click();
      const canvas = room.locator("canvas[data-ready=true]");
      await expect(canvas).toBeVisible({ timeout: 15000 });
      expect(await room.evaluate(dialog => dialog.scrollWidth <= dialog.clientWidth + 1)).toBe(true);
      expect(
        await canvas.evaluate((element: HTMLCanvasElement) => Boolean(element.getContext("webgl2"))),
      ).toBe(true);
      const action = inputs[game.key];
      const stat = room
        .locator(".arcade-hud > div")
        .filter({ has: page.getByText(action.stat, { exact: true }) })
        .locator("dd");
      const before = await stat.innerText();
      await canvas.focus();
      await page.keyboard.down(action.key);
      try {
        await expect(stat).not.toHaveText(before, { timeout: action.duration + 3200 });
      } finally {
        await page.keyboard.up(action.key);
      }
      await room.getByRole("button", { name: "Pause", exact: true }).click();
      await expect(room.getByRole("heading", { name: "Paused" })).toBeVisible();
      const stopped = await stat.innerText();
      await page.waitForTimeout(180);
      await expect(stat).toHaveText(stopped);
      await room.getByRole("button", { name: "Resume game", exact: true }).click();
      await room.getByRole("button", { name: "Restart", exact: true }).click();
      await expect(canvas).toBeVisible({ timeout: 15000 });
      await room.getByRole("button", { name: "Exit game", exact: true }).click();
      await expect(room).toHaveCount(0);
      expect(errors).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    },
  );
}

test("touch bowling releases a ball, records pins and supports fullscreen and quality changes", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "Chromium is the WebGL rendering fixture");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/games?game=x1-bowling");
  const room = page.getByRole("dialog", { name: "X1 Bowling" });
  await room.getByRole("button", { name: "Start game" }).click();
  await room.getByLabel("Graphics").selectOption("performance");
  await expect(room.locator("canvas[data-ready=true]")).toBeVisible({ timeout: 15000 });
  await room.getByRole("button", { name: "Fullscreen", exact: true }).click();
  await expect(room.getByRole("button", { name: "Exit fullscreen" })).toBeVisible();
  await room.getByRole("button", { name: "Exit fullscreen" }).click();
  const bowl = room.getByRole("button", { name: "Bowl", exact: true });
  await bowl.scrollIntoViewIfNeeded();
  const box = (await bowl.boundingBox())!;
  const touch = await page.context().newCDPSession(page);
  await touch.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }],
  });
  await expect(room.getByLabel("Game statistics")).not.toContainText("Power0%");
  await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect(room.locator(".arcade-status")).toContainText(/Strike|Spare|\d+ pins/, { timeout: 13000 });
});

test("chess accepts a legal move and rejects a repeated illegal selection", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "Chromium is the WebGL rendering fixture");
  await page.goto("/games?game=x1-chess");
  await page.getByRole("button", { name: "Start game" }).click();
  await expect(page.locator("canvas[data-ready=true]")).toBeFocused({ timeout: 15000 });
  for (const key of ["Space", "ArrowUp", "ArrowUp", "Space"]) {
    await page.keyboard.press(key);
    await page.waitForTimeout(120);
  }
  await expect(page.getByLabel("Game statistics")).toContainText("Moves2", { timeout: 10000 });
  await page.keyboard.press("Space");
  await expect(page.getByLabel("Game statistics")).toContainText("Moves2");
});

test("unsupported WebGL gives a recovery message", async ({ page }) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (...args: Parameters<typeof getContext>) {
      return String(args[0]).startsWith("webgl") ? null : getContext.apply(this, args);
    } as typeof getContext;
  });
  await page.goto("/games?game=x1-football");
  await page.getByRole("button", { name: "Start game" }).click();
  await expect(page.getByRole("alert")).toContainText("WebGL could not start");
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
});
