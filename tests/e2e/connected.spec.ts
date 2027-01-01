import { expect, test, type Page } from "@playwright/test";
import { network, rotate, flip } from "../../src/experiences/puzzles";

test.use({ reducedMotion: "reduce" });
test("solve three other trials from visible inputs and unlock the library", async ({ page }) => {
  test.setTimeout(60000);
  await page.goto("/arcade-trials/");
  const tiles = page.locator(".xp-board button");
  await expect(tiles).toHaveCount(9);
  const labels = await tiles.evaluateAll((all) => all.map((b) => b.getAttribute("aria-label")!));
  for (const [i, target] of network(3).entries()) {
    let mask = ["north", "east", "south", "west"].reduce(
      (m, d, k) => (labels[i].includes(d) ? m | (1 << k) : m),
      0,
    );
    for (let j = 0; j < 3 && mask !== target; j++) {
      await tiles.nth(i).press("Enter");
      mask = rotate(mask);
    }
  }
  await expect(page.getByText(/Stage complete/)).toBeVisible();
  await page.goto("/world-tour/");
  await page.getByRole("link",{name:/Legacy challenges/}).click();
  await expect(page.getByText(/Forgotten Library · Open/)).toBeEnabled();
  await page.goto("/arcade-trials/?id=1");
  await expect(tiles).toHaveCount(9);
  const start = await tiles.evaluateAll((all) => all.map((b) => Number(b.textContent === "◆")));
  for (let i = 0; i < 512; i++) {
    let grid = start;
    const steps = [];
    for (let k = 0; k < 9; k++)
      if ((i >> k) & 1) {
        steps.push(k);
        grid = flip(grid, k, 3);
      }
    if (grid.every(Boolean)) {
      for (const k of steps) await tiles.nth(k).click();
      break;
    }
  }
  await expect(page.getByText(/Stage complete/)).toBeVisible();
  await page.locator(".xp select").selectOption("3");
  await expect(page.getByText("Hide pattern and begin")).toBeVisible();
  const numbers = await tiles.allTextContents();
  await page.getByText("Hide pattern and begin").click();
  for (const k of ["1", "2", "3", "4"]) await tiles.nth(numbers.indexOf(k)).click();
  await expect(page.getByText(/Stage complete/)).toBeVisible();
  await page.reload();
  await expect(page.getByText(/3 of 12 stages cleared/)).toBeVisible();
});
test("command search and existing Assistant guide users into an activity", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".destination")).toHaveCount(3);
  await page.keyboard.press("Control+k");
  const dialog = page.getByRole("dialog", { name: "Search X1" });
  await dialog.getByRole("searchbox").fill("Crisis Room");
  await dialog.getByRole("link", { name: "Network Defence" }).click();
  await expect(page.locator(".xpro h1")).toHaveText("Cyber Labs");
  await page.getByLabel("Open X1 assistant").click();
  await expect(page.locator(".assistant-welcome-body")).toBeVisible();
  const input = page.getByLabel("Ask X1 about this website");
  await input.fill("How do I play Memory Matrix?");
  await input.press("Enter");
  await expect(
    page.locator(".assistant-source").filter({ hasText: "Memory Matrix" }).first(),
  ).toHaveAttribute("href", "/arcade-trials?id=3");
});
