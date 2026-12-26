import { test, expect } from "@playwright/test";
import { oralCases } from "../../src/academic/pro/oralCases";
test.use({ reducedMotion: "reduce" });
test("Existing completed workpapers keep their prior exam until reset", async ({
  page,
}) => {
  const key = "x1:academy:v1:nist-csf-2:0";
  await page.goto("/");
  await page.evaluate(
    (k) =>
      localStorage.setItem(
        k,
        JSON.stringify({
          version: 1,
          sector: 0,
          count: "4",
          control: "",
          record: "Legacy case notes on supplier recovery tests.",
          evidence: 2,
          answers: [1, 1, 1],
          tries: 4,
        }),
      ),
    key,
  );
  await page.goto("/x1-academic/?desk=academy&standard=nist-csf-2&item=0");
  await expect(
    page.getByRole("heading", { name: "What establishes scope?" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Download work product" }),
  ).toBeEnabled();
  page.once("dialog", (d) => d.dismiss());
  await page
    .getByLabel("Select a control or outcome")
    .selectOption({ index: 1 });
  await expect(page.locator(".academy textarea")).toHaveValue(/Legacy case/);
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Retry level" }).click();
  await expect(
    page.getByRole("heading", { name: oralCases["nist-csf-2"][0][0] }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Download work product" }),
  ).toBeDisabled();
});
test("Board shows underlying risk and enforces a constrained allocation on a phone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/x1-academic/?desk=board&mode=demo");
  await page
    .getByRole("button", { name: /Impact .*likelihood/ })
    .first()
    .click();
  await page.getByRole("button", { name: "Clear selection" }).click();
  await page
    .getByRole("combobox", { name: "Challenge" })
    .selectOption({ index: 1 });
  const c = page.getByRole("slider", { name: /Continuity/ });
  const a = page.getByRole("slider", { name: /Assurance/ });
  await c.press("End");
  await a.press("End");
  await expect(page.getByText(/100 over budget/)).toBeVisible();
  await c.press("Home");
  await page
    .getByRole("button", {
      name: "0 continuity and 100 assurance",
      exact: true,
    })
    .click();
  await page.getByLabel("Decision owner").fill("Exercise owner");
  await page
    .getByLabel("Decision rationale")
    .fill("Test the underfunded response before ratification.");
  await page.getByRole("button", { name: "Record decision" }).click();
  await page.reload();
  await expect(
    page
      .locator(".academy summary")
      .filter({ hasText: /Allocate 100 fictional units · 40\/100/ }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
});
test("Legacy map has a direct static response without a 404", async ({
  page,
}) => {
  const res = await page.goto("/Security_Mindmap/?preserve=1#markers");
  expect(res?.status()).toBe(200);
  await expect(
    page.getByRole("heading", { name: /Security Mindmap/i }).first(),
  ).toBeVisible();
  await expect(page).toHaveURL(/preserve=1#markers/);
});
test("Courier trial supports keyboard, touch, recovery and one badge per mission", async ({
  browser,
}) => {
  const p = await browser.newPage({
    hasTouch: true,
    viewport: { width: 360, height: 820 },
    reducedMotion: "reduce",
  });
  await p.addInitScript(() => localStorage.setItem("x1:scene:tour", "2d"));
  await p.goto("/world-tour/");
  await p.getByLabel("Difficulty").selectOption("2");
  await p.getByRole("button", { name: "Start adventure", exact: true }).tap();
  const summary = p.locator(".relay summary");
  await summary.tap();
  const cells = p.locator(".relay-grid button");
  await cells.nth(3).tap();
  await expect(p.getByText(/one square vertically/)).toBeVisible();
  await cells.nth(8).tap();
  await p.reload();
  await summary.tap();
  await expect(cells.nth(8)).toHaveAttribute("aria-current", "step");
  await cells.nth(8).press("ArrowUp");
  for (const n of [5, 9, 10, 6, 2, 3]) await cells.nth(n).tap();
  await expect(summary).toContainText("Route badge earned");
  await expect(p.getByText(/0 \/ 20 missions · 0 XP/)).toBeVisible();
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(360);
  await p.getByRole("button", { name: "Restart route" }).tap();
  await p.getByRole("button", { name: /World map/ }).click();
  await expect(p.getByText(/Courier badges · 1 \/ 20/)).toBeVisible();
  await p.close();
});
