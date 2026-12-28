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
  await p.getByRole("link", { name: "Frameworks", exact: true }).click();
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
test("scope, ratings, separate demo, versioned backup and malformed import", async ({
  page: p,
}) => {
  await visit(p, "scope");
  await p.getByLabel("Project or organisation").fill("Local project");
  await p.getByLabel("Critical service").first().fill("Billing");
  await p.getByRole("link", { name: "Assess", exact: true }).click();
  await p.getByText("Open planning ratings").click();
  await button(p, "current 0 Absent").click();
  await p.getByLabel("Rating rationale").fill("Sampled a missing record");
  await p.reload();
  await expect(button(p, "current 0 Absent")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(p.getByLabel("Rating rationale")).toHaveValue(
    "Sampled a missing record",
  );
  const file = p.waitForEvent("download");
  await button(p, "Backup").click();
  const buffer = await readFile(await (await file).path());
  expect(JSON.parse(buffer.toString()).professional.service).toBe("Billing");
  await p.getByText("Project tools").click();
  const upload = p.locator("[type=file]");
  await upload.setInputFiles({
    name: "bad.json",
    mimeType: "application/json",
    buffer: Buffer.from("{}"),
  });
  await expect(p.getByText(/Invalid project file/)).toBeVisible();
  await upload.setInputFiles({
    name: "project.json",
    mimeType: "application/json",
    buffer,
  });
  await button(p, "Back up & confirm").click();
  await expect(p.getByText("Project imported.")).toBeVisible();
  await visit(p, "assess&mode=demo");
  await expect(p.getByText("Northstar Manufacturing").first()).toBeVisible();
  await visit(p, "maturity");
  await expect(p.locator(".bars").first()).toContainText("1 /");
  await p.locator(".bars").first().click();
  await expect(
    p.getByRole("combobox", { name: "Domain", exact: true }),
  ).not.toHaveValue("");
});
test("risk creation, score drilldown and executive export", async ({
  page: p,
}) => {
  await visit(p, "risks");
  await p.getByLabel("Risk ID").fill("R-04");
  await p.getByLabel("Service / asset").fill("Processing");
  await p.getByLabel("Threat scenario").fill("Loss of availability");
  await button(p, "Save risk").click();
  await expect(p.getByText("Risk saved")).toBeVisible();
  await p.getByLabel("3 likelihood, 3 impact, 1 risks").click();
  await expect(p.locator("h2").filter({ hasText: "R-04" })).toBeVisible();
  await visit(p, "monitor");
  const d = p.waitForEvent("download");
  await button(p, "Executive report").click();
  expect(
    JSON.parse(await readFile(await (await d).path(), "utf8")).risks[0].id,
  ).toBe("R-04");
});
test("evidence, owner and budget blocks, baseline, acceptance and reopening", async ({
  page: p,
}) => {
  await visit(p, "evidence");
  await button(p, "Add evidence").click();
  for (const [k, v] of Object.entries({
    "Source / record reference": "Sample 17",
    "Evidence owner": "Sam",
    Reviewer: "Jo",
    "Evidence extract": "Annual review completed",
    "Exact passage to highlight": "Annual review",
    "Verification procedure": "Cross-check",
    "Observation & limitations": "Confirmed",
    "Valid through": "2031-01-01",
  }))
    await p.getByLabel(k, { exact: true }).fill(v);
  await p
    .getByRole("combobox", { name: "Decision", exact: true })
    .selectOption("Supported");
  await button(p, "Save review").click();
  await expect(p.locator("mark")).toHaveText("Annual review");
  await visit(p, "plan");
  await button(p, "Add task").click();
  await button(p, "Recalculate schedule").click();
  await expect(button(p, "Review baseline")).toBeDisabled();
  await p.locator(".gantt button").first().click();
  await p.getByLabel("Owner", { exact: true }).fill("Morgan");
  await button(p, "Recalculate schedule").click();
  await p.getByLabel("Budget (USD)").fill("1");
  await expect(button(p, "Review baseline")).toBeDisabled();
  await p.getByLabel("Budget (USD)").fill("5000");
  await button(p, "Review baseline").click();
  await p.getByLabel("Approver").fill("Lee");
  await button(p, "Approve baseline").click();
  await p.reload();
  await expect(p.getByText(/Approved baseline/i).first()).toBeVisible();
  await p.locator(".track").first().click();
  await expect(p.getByLabel("Reviewer confirms")).toBeDisabled();
  await p.getByLabel("Acceptance criteria").fill("Check sample");
  await p.getByLabel("Change or milestone").fill("Scope approved");
  await p.getByLabel("Observed test result").fill("Passed");
  await p.getByLabel("Validation evidence").selectOption({ index: 1 });
  await p.getByLabel("Reviewer confirms").check();
  await button(p, "Set quarterly review").click();
  await p.getByLabel("Independent approver").fill("Lee");
  await button(p, "Approve task").click();
  await expect(p.getByText(/Approved by Lee/)).toBeVisible();
  await button(p, "Reopen for retest").click();
  await expect(p.getByText(/Approved by Lee/)).toHaveCount(0);
});
test("gateway rejects invalid rules and stale observations, training stays separate", async ({
  page: p,
}) => {
  await visit(p, "network");
  await expect(p.getByText("Not run")).toHaveCount(2);
  await button(p, "Run validation").click();
  await expect(p.getByText("Fail", { exact: true })).toHaveCount(2);
  await p.getByLabel("Employee → Internal app").selectOption("Allow");
  await p.getByLabel("Guest → Internal app").selectOption("Deny");
  await expect(p.getByText("Not run")).toHaveCount(2);
  await button(p, "Run validation").click();
  await expect(p.getByText("Pass", { exact: true })).toHaveCount(2);
  await expect(p.locator("tbody tr").last()).toContainText("No");
  await p.getByText(/Link training record to/).click();
  await button(p, "Link training record").click();
  await p.getByText("View linked record").click();
  await expect(p.getByText(/1 linked exercises/)).toBeVisible();
  await expect(p.getByText("Missing", { exact: true }).first()).toBeVisible();
});
test("payment preview, pause, confirmed transition, durable checkpoint, replay, archive", async ({
  page: p,
}) => {
  await p.goto("/crisis-room/");
  await button(p, "Start exercise").click();
  await expect(p.locator(".metrics strong").nth(2)).toHaveText("0");
  await expect(p.getByText(/2,040 transfers waiting/)).toBeVisible();
  await p.getByText(/second gateway/).click();
  await expect(p.getByText(/336 transfers waiting/)).toBeVisible();
  await p
    .getByText(/Store new instructions/)
    .first()
    .click();
  await button(p, "Pause").click();
  await expect(button(p, "Apply decision")).toHaveCount(0);
  await button(p, "Resume").click();
  for (let i = 0; i < 3; i++) {
    await p.getByLabel("Decision rationale").fill("Check receipts " + i);
    await button(p, "Apply decision").click();
    await button(p, "Confirm decision").click();
    if (!i) {
      await p.reload();
      await expect(p.locator(".metrics strong").nth(2)).toHaveText("2,040");
      await button(p, "Review checkpoints").click();
      await p.getByText("T+0 · Start").click();
      await expect(p.locator(".metrics strong").nth(2)).toHaveText("0");
      await button(p, "Return to exercise").click();
    }
  }
  await expect(p.getByText("After-action report")).toBeVisible();
  await button(p, "Archive & restart").click();
  await expect(p.getByText(/Archived exercises · 1/)).toBeVisible();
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
test("service comparison and mobile node inspector", async ({ page: p }) => {
  await p.setViewportSize({ width: 390, height: 844 });
  await visit(p, "twins");
  await button(p, "Run scenario").click();
  await expect(p.locator(".canvas .node.Degraded")).toHaveCount(1);
  const contrast = await p.locator(".canvas .node").evaluateAll((groups) => {
    function luminance(fill: string) {
      const [red, green, blue] = (fill.match(/[0-9.]+/g) || []).map(Number).map((v) => {
        const channel = v / 255;
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
    }
    return groups.map((g) => {
      const fg = luminance(getComputedStyle(g.querySelector("text")!).fill);
      const bg = luminance(getComputedStyle(g.querySelector("rect")!).fill);
      return (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05);
    });
  });
  expect(contrast).toHaveLength(6);
  expect(Math.min(...contrast)).toBeGreaterThanOrEqual(4.5);
  await p.getByLabel("Request failover").check();
  await button(p, "Run scenario").click();
  await expect(p.locator("tbody tr")).toHaveCount(2);
  await expect(p.locator("tbody tr").last()).toContainText("70%");
  await p.getByRole("combobox", { name: "Inspect" }).selectOption({ index: 3 });
  await expect(p.getByText("Posts the final balance")).toBeVisible();
  await button(p, "Zoom in").click();
  await button(p, "Reset diagram").click();
  expect(
    await p
      .locator(".canvas")
      .evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
  ).toBe(true);
});
