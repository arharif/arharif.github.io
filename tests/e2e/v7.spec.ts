import { test, expect } from "@playwright/test";
import { frameworkIds, names } from "../../src/academic/console/editions";
test.use({ reducedMotion: "reduce" });
for (const [index, f] of frameworkIds.entries())
  test("V7 course and walkthrough · " + f, async ({ page }) => {
    test.setTimeout(35000);
    await page.setViewportSize({
      width: [360, 768, 1440][index % 3],
      height: 920,
    });
    await page.goto("/x1-academic/course/" + f + "/");
    await expect(page).toHaveTitle(names[f] + " course · X1 Academic");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      /^index/,
    );
    await expect(page.locator(".course")).toBeVisible();
    await page
      .getByRole("link", { name: "Try demo", exact: true })
      .click({ timeout: 5000 });
    await expect(page).toHaveURL(new RegExp("desk=learn&standard=" + f));
    const guide = page.locator(".walk-v7");
    const click = (name: string) =>
      guide.getByRole("button", { name, exact: true }).click({ timeout: 5000 });
    await click("Start guide");
    await click("Next");
    await expect(guide).toContainText("Stage 2 of 8");
    await click("Back");
    await expect(guide).toContainText("Stage 1 of 8");
    for (let i = 1; i <= 8; i++) {
      await expect(guide).toContainText("Stage " + i + " of 8");
      await expect(
        page.locator("[data-guided]").first(),
        "step " + i,
      ).toBeVisible();
      await click("Show me");
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      if (i === 3) {
        await click("Skip guide");
        await page.reload();
        await click("Resume guide");
      }
      await click(i === 8 ? "Finish guide" : "Next");
    }
    await page.reload();
    await expect(guide).toContainText("Replay guide");
    await click("Replay guide");
    await expect(guide).toContainText("Stage 1 of 8");
  });
