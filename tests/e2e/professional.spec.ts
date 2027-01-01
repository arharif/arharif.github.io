import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { frameworkIds, names } from "../../src/academic/console/editions";
import { readFile } from "node:fs/promises";
const base = "/x1-academic/?desk=";
const visit = async (p: Page, d: string) => {
  await p.goto(base + d);
  await expect(p.locator(".xpro main h1")).toBeVisible();
};
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
test.describe.configure({ timeout: 300000 });
test.beforeEach(async ({ page }) => {
  page.setDefaultTimeout(18000);
});
test("catalogue, global search, all editions and native controls", async ({
  page: p,
}) => {
  await visit(p, "home");
  await p.getByRole("link", { name: "Frameworks Explore 11 courses and guided cases", exact: true }).click();
  await expect(p.locator(".framework")).toHaveCount(11);
  await p.getByLabel("Find a framework").fill("27001");
  await expect(p.locator(".framework")).toHaveCount(1);
  await button(p, "List").click();
  await p.locator(".framework").first().click();
  await expect(p.locator("h1")).toHaveText("ISO/IEC 27001");
  for (const f of frameworkIds) {
    await visit(p, "learn&standard=" + f);
    await expect(p.locator("h1")).toHaveText(names[f]);
    await p.getByLabel("Explore all domains").selectOption({ index: 1 });
    await p.getByText("Try demo").click();
      await p.locator(".tabs").getByText("Assess",{exact:true}).click();
    await expect(p.getByText("Assessment register")).toBeVisible();
    await expect(p.locator(".register-scroll tbody button").first()).toBeVisible();
  }
  await p.getByLabel("Search X1 Academic").fill("PR.AA-05");
  await p.getByLabel("Search X1 Academic").press("Enter");
  await expect(
    p.locator(".external").filter({ hasText: "PR.AA-05" }).first(),
  ).toBeVisible();
});
for (const desk of [
  "home",
  "frameworks",
  "assess",
  "labs",
  "network",
  "twins",
  "crisis",
]) {
  test("accessibility checks on key pages – " + desk, async ({ page: p }) => {
    await visit(p, desk);
    const results = await new AxeBuilder({ page: p })
      .include(".xpro")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(results.violations.map((v) => [desk, v.id, v.nodes.map((n) => n.target)])).toEqual([]);
  });
}
