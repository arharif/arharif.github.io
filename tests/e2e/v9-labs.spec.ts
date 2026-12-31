import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { rooms } from "../../src/academic/pro/labIndex";
const solutions = {
  agent: [2, 1, 2, 1, 2, 1, 2, 1, 2, 2],
  model: [1, 2, 2, 1, 2, 1, 2, 1, 2, 1],
  network: [2, 1, 2, 1, 2, 1, 2, 1, 2, 3],
  pipeline: [2, 1, 2, 1, 2, 1, 2, 1, 2, 2],
};
test.use({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  reducedMotion: "reduce",
});
for (const [id, name] of rooms)
  test("Capstone · " + name, async ({ page }) => {
    test.setTimeout(60000);
    await page.goto("/x1-academic/?desk=labs&item=" + id);
    const lab = page.locator(".simulator"),
      nodes = lab.locator(".lab-diagram button"),
      control = lab.locator("select").last();
    const validate = (i: number) =>
      lab.getByRole("button", { name: "Validate step " + i });
    await expect(nodes).toHaveCount(9);
    await validate(1).press("Enter");
    await expect(lab.getByRole("status")).toContainText("Retry");
    await lab.getByText("Hint", { exact: true }).tap();
    await control.selectOption(String(solutions[id][0]));
    await validate(1).tap();
    await expect(lab.getByRole("status")).toContainText("Retry");
    await lab.getByText("Undo", { exact: true }).tap();
    await expect(control).toHaveValue("0");
    const order =
      id === "model"
        ? [
            [0, 1],
            [2, 5, 4, 3],
            [6, 7, 8],
          ]
        : [
            [0, 1, 2],
            [3, 4, 5],
            [6, 7, 8],
          ];
    for (const [stage, indices] of order.entries()) {
      for (const i of indices) {
        await nodes.nth(i).press("Enter");
        await control.selectOption(String(solutions[id][i]));
      }
      await validate(stage + 1).tap();
      await expect(lab.getByRole("status")).toContainText("Validated");
      await page.reload();
      await expect(lab).toContainText(stage + 1 + " / 4 validated");
    }
    await validate(4).tap();
    await expect(lab.getByRole("status")).toContainText("Retry");
    await page
      .getByLabel("Incident response")
      .selectOption(String(solutions[id][9]));
    await validate(4).press("Enter");
    await page.reload();
    await expect(lab).toContainText("Mission complete");
    await nodes.first().tap();
    await control.selectOption("0");
    await expect(lab).toContainText("0 / 4 validated");
    await lab.getByText("Undo", { exact: true }).tap();
    await expect(lab).toContainText("Mission complete");
    page.once("dialog", (d) => d.accept());
    await lab.getByText("Reset", { exact: true }).tap();
    await expect(control).toHaveValue("0");
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(390);
    const issues = await new AxeBuilder({ page })
      .include(".simulator")
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(
      issues.violations.map((v) => [
        v.id,
        v.nodes.map((n) => [n.target, n.failureSummary]),
      ]),
    ).toEqual([]);
  });
