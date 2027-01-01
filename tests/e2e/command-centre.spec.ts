import {palettes} from "../../src/lib/palettes";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("saved tools and favourite games follow keyboard users across shells", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const trigger = page.locator(".dest-academic");
  await trigger.focus();
  await page.keyboard.press("Control+k");
  const dialog = page.getByRole("dialog", { name: "Search X1" });
  const input = dialog.getByRole("searchbox");
  await expect(input).toBeFocused();
  await input.fill("Decision Lab");
  await dialog.getByRole("button", { name: "Save DevSecOps Pipeline", exact: true }).click();
  await input.fill("Neon Racing");
  await dialog.getByRole("button", { name: "Save Neon Racing", exact: true }).click();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await page.goto("/x1-academic/?classic=1");
  await expect(page.getByLabel("Search X1 Academic")).toBeVisible();
  await page.keyboard.press("Meta+k");
  await dialog.getByRole("button", { name: "Saved", exact: true }).click();
  await expect(dialog.getByRole("link")).toHaveCount(2);
  await dialog.getByRole("link", { name: "DevSecOps Pipeline" }).click();
  await expect(page).toHaveURL(/desk=labs&item=pipeline$/);
  await page.goto("/games/");
  await page.getByRole("button", { name: "Favorites", exact: true }).click();
  await expect(page.locator(".arcade-game-card h3")).toHaveText("Neon Racing");
  await page.keyboard.press("Control+k");
  await dialog.getByRole("button", { name: "Saved", exact: true }).click();
  await dialog.getByRole("button", { name: "Unsave Neon Racing" }).click();
  await page.keyboard.press("Escape");
  await expect(page.locator(".arcade-game-card")).toHaveCount(0);
});

test("a small touchscreen can use search without persistent storage", async ({ browser }) => {
  const ctx = await browser.newContext({
    viewport: { width: 320, height: 720 },
    hasTouch: true,
    reducedMotion: "reduce",
  });
  const page = await ctx.newPage();
  await page.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw Error("blocked");
      },
    }),
  );
  await page.goto("/");
  await page.getByLabel("Search website").tap();
  const dialog = page.getByRole("dialog", { name: "Search X1" });
  await dialog.getByRole("searchbox").fill("Knowledge Atlas");
  await dialog.getByRole("button", { name: "Save AI Agent Security", exact: true }).tap();
  await expect(dialog.getByRole("alert")).toContainText("storage");
  await expect(dialog.getByRole("button", { name: "Save AI Agent Security", exact: true })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  await dialog.getByRole("button", { name: "Continue", exact: true }).tap();
  expect(await dialog.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
  await dialog.getByLabel("Close search").tap();
  await page.locator(".dest-games").tap();
  await expect(page.locator(".x1-arcade")).toBeVisible();
  await ctx.close();
});

test("new gateway responds to pointing, respects reduced motion and passes automated contrast checks", async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.goto("/");
  const card = page.locator(".dest-insights");
  await card.hover({ position: { x: 45, y: 100 } });
  await expect.poll(() => card.evaluate((e) => e.style.getPropertyValue("--light-x"))).not.toBe("");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(card).toHaveCSS("transform", "none");
  for (const theme of Object.values(palettes).map(p=>p[0])) {
    await page.getByLabel("Open theme selector").click();
    await page.getByLabel("Activate " + theme, { exact: true }).click();
    const audit = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(audit.violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual([]);
  }
});

test("reading history and saved articles follow the reader into the command centre", async ({ page }) => {
  await page.goto("/insights-innovation");
  await page.getByRole("button", { name: "Bookmark Freedom and Identity in Anime" }).click();
  await page.getByRole("link", { name: /Freedom and Identity in Anime/ }).click();
  // The listing also has a Remove bookmark button. Wait for the actual reader
  // to finish before leaving, otherwise navigation can cancel the article load.
  const reader = page.locator(".article-page");
  await expect(reader.getByRole("heading", { name: "Freedom and Identity in Anime", level: 1 })).toBeVisible();
  await expect(reader.getByRole("button", { name: /Remove bookmark/ })).toHaveAttribute("aria-pressed", "true");
  await page.goto("/");
  await page.getByLabel("Search website").click();
  const dialog = page.getByRole("dialog", { name: "Search X1" });
  await dialog.getByRole("button", { name: "Saved", exact: true }).click();
  await dialog.getByRole("button", { name: "Unsave Freedom and Identity in Anime" }).click();
  await dialog.getByRole("button", { name: "Continue", exact: true }).click();
  await dialog.getByRole("link", { name: "Freedom and Identity in Anime" }).click();
  await expect(reader.getByRole("heading", { name: "Freedom and Identity in Anime", level: 1 })).toBeVisible();
  await expect(reader.getByRole("button", { name: "Bookmark Freedom and Identity in Anime", exact: true })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
});

test("sound requires a gesture and stops on game entry", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "Chromium headless audio fixture");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const command = page.getByLabel("Search website");
  await command.click();
  const sound = page.getByRole("button", { name: "Ambient sound" });
  await expect(sound).toHaveAttribute("aria-pressed", "false");
  await sound.click();
  await expect(sound).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await page.locator(".dest-games").click();
  await page.getByRole("button", { name: "Play X1 Bowling", exact: true }).click();
  await page.getByLabel("Exit game").click();
  await command.click();
  await expect(sound).toHaveAttribute("aria-pressed", "false");
});
