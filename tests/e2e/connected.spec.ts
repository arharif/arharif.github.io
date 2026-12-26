import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFile } from "node:fs/promises";
import { routes } from "../../src/experiences/registry";
import { mission, weekOf } from "../../src/experiences/missions";
import { network, rotate, flip } from "../../src/experiences/puzzles";

test.use({ reducedMotion: "reduce" });
for (const [width, theme] of [
  [390, "diplomatic-ivory"],
  [1440, "obsidian-graphite"],
] as const) {
  test(
    "activity pages have canonical entries, accessible controls and no overflow at " + width,
    async ({ page }) => {
      test.setTimeout(150000);
      await page.setViewportSize({ width, height: 900 });
      await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      for (const r of routes) {
        const res = await page.goto(r.path + (r.path==="/crisis-room"?"/?classic=1":"/"));
        expect(res?.status()).toEqual(200);
        const tour = r.path === "/world-tour";
        await expect(page.locator(tour ? ".guardian h1" : ".xp h1")).toHaveText(tour ? "Become an AI Guardian" : r.title);
        if (tour) await expect(page.getByRole("button", { name: "Start adventure" })).toBeVisible();
        else await expect(page.locator(".xp > .xp-split,.xp > .xp-picker").first()).toBeVisible();
        await expect(page.locator("link[rel=canonical]")).toHaveAttribute(
          "href",
          "https://arharif.github.io" + r.path,
        );
        expect(await page.evaluate(() => document.documentElement.scrollWidth), r.path).toBeLessThanOrEqual(
          width,
        );
        const result = await new AxeBuilder({ page })
          .include(tour ? ".guardian" : ".xp")
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
          .analyze();
        expect(
          result.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
          r.path,
        ).toEqual([]);
      }
      expect(errors).toEqual([]);
    },
  );
}
async function exported(page: Page, label: string) {
  const file = page.waitForEvent("download");
  await page.getByRole("button", { name: label, exact: true }).click();
  const d = await file;
  return readFile(await d.path(), "utf8");
}
test("evidence inventory, safe export, framework handoff and executive decisions", async ({ page }) => {
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (event) => {
      if (event.blockedURI === "eval") document.documentElement.dataset.blockedEval = "true";
    });
  });
  await page.goto("/evidence-passport/");
  await page.getByText("Fill fictional example").click();
  await page.getByLabel("Owner", { exact: true }).fill("=1+1");
  await page.getByText("Save record").click();
  await expect(page.getByText("Saved on this device.")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Owner", { exact: true })).toHaveValue("=1+1");
  await expect(page.locator("html")).not.toHaveAttribute("data-blocked-eval", "true");
  await page.getByRole("button", { name: /AC-2/ }).click();
  await expect(page.getByRole("link", { name: /Assessment →/ })).toHaveAttribute(
    "href",
    /standard=nist-800-53/,
  );
  expect(await exported(page, "Evidence inventory CSV")).toContain(`"'=1+1"`);
  expect(await exported(page, "Review summary")).toContain("In date");
  await page.goto("/boardroom/");
  await page.getByText("Pin strategy").click();
  await page.getByText("Weight by risk").click();
  await expect(page.getByText(/Pinned budget/)).toBeVisible();
  expect(await exported(page, "Decision memorandum")).toContain("Effectiveness 70%");
  expect(await exported(page, "Roadmap CSV")).toContain("Exercise restoration");
  await page.getByRole("slider", { name: "Available budget" }).press("Home");
  await expect(page.getByText("Roadmap CSV")).toBeDisabled();
});
test("service outages, safety hold, synthetic results and optional reflections", async ({ page }) => {
  await page.goto("/industry-twins/");
  await page.locator(".xp select").selectOption("2");
  await page.getByRole("button", { name: /Safety monitor/ }).click();
  await expect(page.getByText(/Safety hold overrides/)).toHaveCount(2);
  await page.goto("/observatory/");
  const results = page.locator(".xp tbody");
  const before = await results.innerText();
  await page.getByRole("slider", { name: /Decision threshold/ }).press("End");
  await expect.poll(() => results.innerText()).not.toBe(before);
  expect((await exported(page, "Download test rows CSV")).split("\r\n")).toHaveLength(2001);
  await page.goto("/idea-museum/?id=2");
  await page.getByLabel(/Remember this chapter/).check();
  await page.getByText("Next chapter →").click();
  await page.reload();
  await expect(page.getByText("Practice in reverse")).toBeVisible();
  await page.goto("/counterargument/?id=1");
  await page.locator(".xp textarea").fill("<b>Test reflection</b>");
  await page.getByText("Save reflection").click();
  await page.reload();
  await expect(page.locator(".xp textarea")).toHaveValue("<b>Test reflection</b>");
  await page.getByText("Erase reflection").click();
  await page.reload();
  await expect(page.locator(".xp textarea")).toHaveValue("");
});
test("a weekly mission requires reading, decisions and real touch play", async ({ browser }) => {
  const context = await browser.newContext({
    hasTouch: true,
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  try {
    const page = await context.newPage();
    let w = weekOf();
    while (mission(w)[3] !== 2) w--;
    await page.goto("/field-missions/?week=" + w);
    await page.locator(".xp-link").first().tap();
    for (let i = 0; i < 2; i++) await page.getByText("Next chapter →").tap();
    await page.getByText("Finish exhibition").tap();
    await page.getByText("View mission →").tap();
    await page.locator(".xp-link").nth(1).tap();
    for (let i = 0; i < 3; i++) await page.locator(".xp-panel button").first().tap();
    await expect(page.getByText("Performance debrief")).toBeVisible();
    await page.getByText("View mission →").tap();
    await page.locator(".xp-link").nth(2).tap();
    await page.getByText("Pause", { exact: true }).tap();
    await expect(page.locator(".xp-crew")).toHaveCount(0);
    await page.getByText("Resume", { exact: true }).tap();
    for (const s of ["Water", "Water", "Hospital", "Hospital", "Radio"])
      await page.getByLabel("Assign to " + s).tap();
    await expect(page.getByText(/Stage complete/)).toBeVisible();
    await page.getByText("View mission →").tap();
    await page.reload();
    await expect(page.getByText(/emblem earned/)).toBeVisible();
  } finally {
    await context.close();
  }
});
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
  await dialog.getByRole("link", { name: "X1 Crisis Room" }).click();
  await expect(page.locator(".xpro h1")).toHaveText("Payments at cutoff");
  await page.getByLabel("Open X1 assistant").click();
  await expect(page.locator(".assistant-welcome-body")).toContainText("Start untimed");
  const input = page.getByLabel("Ask X1 about this website");
  await input.fill("How do I play Memory Matrix?");
  await input.press("Enter");
  await expect(
    page.locator(".assistant-source").filter({ hasText: "Memory Matrix" }).first(),
  ).toHaveAttribute("href", "/arcade-trials?id=3");
});
