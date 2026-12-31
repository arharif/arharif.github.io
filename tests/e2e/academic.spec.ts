import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
const base = "/x1-academic";
for (const route of [
  "/learning",
  "/labs/framework-explorer",
  "/labs/risk-decision",
  "/labs/cyber-incident",
  "/labs/ai-experiment",
  "/labs/ciso-boardroom",
  "/learning/risk-assessment",
  "/resources",
  "/knowledge-graph",
]) {
  test(`accessibility and 320px layout ${route || "home"}`, async ({
    page,
  }) => {
    await page.goto(`${base}${route}?previous=1`);
    await expect(page.locator(".xpro main h1")).toBeVisible();
    const results = await new AxeBuilder({ page })
      .include(".xpro")
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(
      results.violations.map((item) => ({
        id: item.id,
        nodes: item.nodes.map((node) => node.target),
      })),
    ).toEqual([]);
    await page.getByRole("button", { name: "Open theme selector" }).click();
    await page.getByRole("menuitemradio", { name: "Activate Obsidian Graphite" }).click();
    const darkResults = await new AxeBuilder({ page })
      .include(".xpro")
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(
      darkResults.violations.map((item) => ({
        id: item.id,
        nodes: item.nodes.map((node) => node.failureSummary),
      })),
    ).toEqual([]);
    await page.setViewportSize({ width: 320, height: 720 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    await page.getByRole("button", { name: "Open navigation", exact: true }).click();
    await expect(
      page.getByRole("dialog", { name: "Academic navigation" }),
    ).toBeVisible();
    const first = await page.locator("#drawer-rail a").nth(0).boundingBox();
    const second = await page.locator("#drawer-rail a").nth(1).boundingBox();
    expect(second!.y).toBeGreaterThanOrEqual(first!.y + first!.height);
    await page.setViewportSize({ width: 768, height: 1024 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.keyboard.press("Tab");
    expect(
      await page.evaluate(() =>
        ["A", "BUTTON", "INPUT", "SELECT", "TEXTAREA", "SUMMARY"].includes(
          document.activeElement?.tagName || "",
        ),
      ),
    ).toBe(true);
  });
}
