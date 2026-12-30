import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
test.use({
  viewport: { width: 390, height: 840 },
  hasTouch: true,
  reducedMotion: "reduce",
});
for (const [route, name] of [
  ["field-missions", "Investigation workbench"],
  ["knowledge-atlas", "Relationship map"],
  ["decision-lab", "Resource allocation"],
]) {
  test(
    name + " · validate, revise, undo, reload and reset",
    async ({ page }) => {
      await page.goto("/" + route + "/");
      const box = page.getByRole("region", { name, exact: true });
      const button = (label: string) =>
        box.getByRole("button", { name: label });
      await expect(box).toBeVisible();
      const [validate, success, undo, reset] =
        route === "knowledge-atlas"
          ? [
              "Validate chain",
              "Chain connected",
              "Undo connection",
              "Reset map",
            ]
          : route === "decision-lab"
            ? [
                "Evaluate allocation",
                "Within the staffing",
                "Undo allocation",
                "Reset allocation",
              ]
            : [
                "Check finding",
                "Interval and records verified",
                "Undo evidence edit",
                "Reset case file",
              ];
      await button(validate).tap();
      const feedback = box.getByRole("status");
      await expect(feedback).toBeVisible();
      await expect(feedback).not.toContainText(success);
      if (route === "field-missions") {
        await button("08:10").tap();
        await button("08:22").press("Enter");
        await box.getByLabel("Elapsed minutes").fill("12");
        await box
          .getByLabel("Finding and limitation")
          .fill("Restoration did not reconcile every outstanding transaction.");
      } else if (route === "knowledge-atlas") {
        for (const k of ["Risk", "Safeguard", "Evidence"])
          await box.getByRole("combobox",{ name:k,exact:true }).selectOption("0");
      } else {
        for (const label of ["processing", "checks"]) {
          const lever = box.getByRole("slider", { name: new RegExp(label) });
          await lever.press("ArrowRight");
          await lever.press("ArrowRight");
        }
      }
      await button(validate).tap();
      await expect(feedback).toContainText(success);
      await button(undo).tap();
      await button(validate).press("Enter");
      await expect(feedback).not.toContainText(success);
      await page.reload();
      await expect(box).toBeVisible();
      if (route === "field-missions")
        await expect(box.getByLabel("Elapsed minutes")).toHaveValue("12");
      else if (route === "knowledge-atlas")
        await expect(box.getByRole("combobox",{ name:"Risk",exact:true })).toHaveValue("0");
      else
        await expect(
          box.getByRole("slider", { name: /processing/ }),
        ).toHaveValue("2");
      page.once("dialog", (d) => d.accept());
      await button(reset).tap();
      await button(validate).tap();
      await expect(feedback).not.toContainText(success);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(390);
      const issues = await new AxeBuilder({ page })
        .include('section[aria-label="' + name + '"]')
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(
        issues.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
      ).toEqual([]);
    },
  );
}
