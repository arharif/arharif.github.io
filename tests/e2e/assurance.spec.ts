import { expect, test } from "@playwright/test";
import ExcelJS from "exceljs";
import { PDFDocument } from "pdf-lib";
import JSZip from "jszip";
import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";

test("a dated DORA test survives reload and reconciles with three project exports", async ({ page }) => {
  test.setTimeout(90000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/x1-academic/assess-simulate?standard=dora&view=assurance");
  const studio = page.locator(".assurance");
  await studio.getByRole("button", { name: /Art. 19 / }).click();
  const editor = page.getByRole("dialog");
  await editor.getByLabel("current Art. 19", { exact: true }).selectOption("1");
  await editor.getByLabel("target Art. 19", { exact: true }).selectOption("3");
  await editor.getByLabel("Evidence status Art. 19", { exact: true }).selectOption("Tested");
  await editor.getByLabel("Control owner", { exact: true }).fill("Sample team");
  await editor.getByLabel("Evidence reference", { exact: true }).fill("CASE-031");
  await editor.getByLabel("Finding", { exact: true }).fill("Review reporting delay");
  await editor.getByText(/Validation and decision/).click();
  await editor.getByLabel("Reviewer", { exact: true }).fill("Review team");
  await editor.getByLabel("Reviewed on").fill("2025-01-01");
  await editor.getByLabel("Valid through").fill("2099-01-01");
  await editor.getByLabel("Test procedure and sample").fill("Inspect timestamps for 15 alerts");
  await editor.getByLabel("Test outcome").selectOption("Passed");
  await editor.getByLabel("Decision maker").fill("Example committee");
  await editor.getByLabel("Decision date").fill("2025-01-05");
  await editor.getByLabel("Decision and rationale").fill("=SAMPLE()");
  await editor.getByLabel("Management response").selectOption("Approved");
  await page.keyboard.press("Escape");
  await page.reload();
  await expect(studio.getByRole("button", { name: /Current passes/ })).toContainText("1");
  await expect(studio.getByRole("button", { name: /Supported at target/ })).toContainText("0");
  await studio.getByRole("button", { name: /Current passes/ }).click();
  await expect(studio.locator("tbody tr")).toHaveCount(1);
  await expect(studio.locator("tbody")).toContainText("Approved");
  for (const [name, ext] of [
    ["PDF briefing", "pdf"],
    ["PowerPoint", "pptx"],
    ["Excel workbook", "xlsx"],
  ]) {
    const pending = page.waitForEvent("download", { timeout: 15000 });
    await studio.getByRole("button", { name, exact: true }).click();
    const file = await pending;
    expect(file.suggestedFilename()).toMatch(new RegExp("\\." + ext + "$"));
    const data = await readFile((await file.path())!);
    if (ext === "pdf") {
      const pdf = await PDFDocument.load(data);
      expect(pdf.getPageCount()).toBe(1);
      expect(pdf.getTitle()).toContain("DORA");
    } else if (ext === "pptx") {
      const zip = await JSZip.loadAsync(data);
      const first = await zip.file("ppt/slides/slide1.xml")!.async("text");
      expect(first).toContain("Current passes");
      expect(first).toContain("1 / 9");
      expect(zip.file("ppt/slides/slide3.xml")).not.toBeNull();
    } else {
      const book = new ExcelJS.Workbook();
      await book.xlsx.readFile((await file.path())!);
      expect(book.getWorksheet("Control Tests")!.getColumn("H").values).toContain("Current pass");
      expect(book.getWorksheet("Management Decisions")!.getCell("I3").value).toBe("'=SAMPLE()");
      expect(book.getWorksheet("Remediation Roadmap")!.getColumn("D").values).toContain("Sample team");
      expect(book.getWorksheet("Evidence Requests")!.getColumn("A").values).not.toContain("Art. 19");
      expect(book.getWorksheet("Gantt")!.rowCount).toBe(book.getWorksheet("Remediation Roadmap")!.rowCount);
    }
  }
  await studio.getByRole("button", { name: /Art. 19 / }).click();
  await editor.getByLabel("Evidence reference", { exact: true }).fill("CASE-032");
  await page.keyboard.press("Escape");
  await expect(studio.getByRole("button", { name: /Current passes/ })).toContainText("0");
  expect(errors).toEqual([]);
});

test("mobile assurance view can filter, search and inspect the fictional project", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/x1-academic/assess-simulate?standard=dora&view=assurance&demo=1");
  const studio = page.locator(".assurance");
  await studio.getByLabel("Search evidence register").fill("Art. 19");
  await expect(studio.locator("tbody tr")).toHaveCount(1);
  await studio.getByLabel("Sort evidence register").selectOption("Largest gap");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const audit = await new AxeBuilder({ page }).include(".assurance").analyze();
  expect(
    audit.violations.filter((v) => v.impact === "serious" || v.impact === "critical")
      .map((v) => [v.id, v.nodes.map((n) => [n.target, n.failureSummary])]),
  ).toEqual([]);
});

for (const [name, plan, assurance] of [
  ["historical bookmark", "/x1-academic/implement-plan?standard=dora&demo=1", "/x1-academic/assess-simulate?standard=dora&view=assurance"],
  ["professional workspace", "/x1-academic/?desk=tool-planner&standard=dora&mode=demo", "/x1-academic/?desk=tool-assurance&standard=dora&mode=demo"],
]) test("a task needs a reviewer before its validation reaches reporting · " + name, async ({ page }) => {
  await page.goto(plan);
  await page.locator(".xc-ganttlabel").first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Progress (%)").fill("100");
  await dialog.getByLabel("Validation reviewer").fill("");
  await dialog.getByLabel("Validation result").selectOption("Passed");
  await dialog.getByText("Save and reschedule").click();
  await expect(dialog.getByRole("alert")).toContainText("reviewer");
  await dialog.getByLabel("Validation evidence or test reference").fill("Plan approved in sample minute 02");
  await dialog.getByLabel("Validation reviewer").fill("Review team");
  await dialog.getByLabel("Validation result").selectOption("Passed");
  await dialog.getByText("Save and reschedule").click();
  await expect(dialog).toHaveCount(0);
  await page.goto(assurance);
  await expect(page.locator(".assurance")).toContainText("1 of 10 tasks validated");
});
