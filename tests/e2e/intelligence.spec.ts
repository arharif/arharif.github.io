import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import Excel from "exceljs";
import JSZip from "jszip";
import { themeModes, palettes } from "../../src/lib/palettes";
import { frameworkIds } from "../../src/academic/console/editions";

test.use({ reducedMotion: "reduce" });
test("World is searchable once, opens the original campaign and preserves its checkpoint", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/games/");
  const hero = page.locator(".world-feature");
  await expect(hero.getByRole("link", { name: "Play" })).toBeInViewport();
  await page.getByLabel("Search games").fill("AI Guardian Adventure");
  await expect(page.locator(".arcade-game-card")).toHaveCount(1);
  await page
    .locator(".arcade-game-card")
    .getByRole("button", { name: /Play World/ })
    .click();
  await expect(page).toHaveURL(/\/world-tour\/$/);
  await page.getByRole("button", { name: "Start adventure" }).click();
  await page.waitForFunction(() => !!localStorage.getItem("x1:guardian:v1"));
  const raw = await page.evaluate(() => localStorage.getItem("x1:guardian:v1"));
  await page.goto("/games/");
  await hero.getByRole("link", { name: "Continue" }).click();
  await expect(page.locator(".guardian h1")).toBeVisible();
  expect(
    await page.evaluate(() => localStorage.getItem("x1:guardian:v1")),
  ).toBe(raw);
});
test("All methods have a gold guided demo in every persisted theme", async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.goto("/x1-academic/?desk=frameworks");
  for (const [i, mode] of themeModes.entries()) {
    await page.getByRole("button", { name: "Open theme selector" }).click();
    const choices = page.getByRole("menuitemradio");
    await expect(choices).toHaveCount(9);
    await expect(choices.nth(i)).toHaveAccessibleName("Activate "+palettes[mode][0]);
    await choices.nth(i).click();
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-palette", mode);
    const demos = page.locator("main .card-actions .btn.demo");
    await expect(demos).toHaveCount(frameworkIds.length);
    expect(
      await demos.evaluateAll((links, slot) =>
        links.every(
          (a) =>
            getComputedStyle(a).backgroundColor === (slot ? "rgb(233, 189, 88)" : "rgb(244, 198, 78)") &&
            getComputedStyle(a).color === (slot ? "rgb(44, 33, 11)" : "rgb(33, 27, 11)"),
        ),i
      ),
    ).toBe(true);
  }
});
test("PCI denominator reconciliation, document values and no cross-framework result transfer", async ({
  page,
}) => {
  test.setTimeout(65000);
  const base = "/x1-academic/?standard=pci-dss&mode=demo&desk=";
  await page.goto(base + "board");
  const brief = page.locator(".brief-priorities");
  for (const value of ["238 / 250 (95.2%)", "6 / 9 (66.7%)", "6 / 250 (2.4%)"])
    await expect(brief).toContainText(value);
  for (const label of ["Excel workpapers", "PowerPoint brief"]) {
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: label }).click();
    const file = await download;
    if (label.startsWith("Excel")) {
      const book = new Excel.Workbook();
      await book.xlsx.readFile(await file.path());
      expect(book.getWorksheet("Coverage")?.getCell("B3").text).toBe(
        "6 / 9 (66.7%)",
      );
      expect(book.getWorksheet("Findings")?.rowCount).toBe(251);
      expect(book.getWorksheet("Responsibility")?.rowCount).toBe(7);
      for (const sheet of book.worksheets)
        sheet.eachRow((row) =>
          row.eachCell((c) => expect(c.formula).toBeUndefined()),
        );
    } else {
      const zip = await JSZip.loadAsync(await readFile(await file.path()));
      expect(
        await zip.file("ppt/slides/slide3.xml")?.async("string"),
      ).toContain("238 / 250 (95.2%)");
    }
  }
  await page.goto(base + "evidence");
  const reg = page.locator(".connected-register");
  await reg.getByText("Link a control and its evidence").click();
  await reg.getByLabel("Target reference").selectOption({ index: 1 });
  for (const label of [
    "Shared service and scope",
    "Mapping rationale",
    "Mapping limitations",
    "Mapping reviewer",
  ])
    await reg.getByLabel(label).fill("Simulated review of access");
  await reg.getByRole("button", { name: "Record link" }).click();
  await page.reload();
  await expect(reg.getByText(/→ NIST CSF 2.0/)).toBeVisible();
  const source = await reg.locator("code").innerText();
  for (const mode of ["demo", "work"]) {
    await page.goto(
      "/x1-academic/?standard=nist-csf-2&mode=" + mode + "&desk=evidence",
    );
    await reg
      .getByText("Review shared evidence from another engagement")
      .click();
    await reg.getByLabel("Source engagement ID").fill(source);
    await reg.getByRole("button", { name: "Find shared references" }).click();
    if (mode === "demo")
      await expect(reg.getByText("Test target independently →")).toBeVisible();
    else
      await expect(reg.getByText(/No unambiguous active source/)).toBeVisible();
  }
  await page.goto("/x1-academic/?standard=nist-csf-2&mode=work&desk=board");
  await expect(page.locator(".kpis strong").nth(1)).toHaveText("Unavailable");
});

test("Arcade cards and controls reflow at double magnification", async ({ page }) => {
  await page.goto("/games/");
  await expect(page.locator(".pv-grid .pv-card").first()).toBeVisible();
  await page.evaluate(() => { document.documentElement.style.zoom = "2"; });
  for (const width of [640, 768, 1280]) {
    await page.setViewportSize({ width, height: 880 });
    await expect.poll(() => page.evaluate(() =>
      document.documentElement.scrollWidth <= innerWidth + 1 &&
      Array.from(document.querySelectorAll(".pv-nav button,.pv-card")).every(
        el => el.getBoundingClientRect().right <= innerWidth + 1,
      ),
    )).toBe(true);
  }
});

test("only dated captures within one assessment boundary form a trend", async ({page}) => {
  const base = "/x1-academic/?standard=pci-dss&mode=demo&desk=";
  await page.goto(base + "board");
  const capture = page.getByRole("button", {name:"Capture snapshot",exact:true});
  await expect(page.locator(".brief-priorities")).toContainText("Checkout administrator account takeover");
  await capture.click();
  await page.reload();
  await expect(capture).toBeVisible();
  await expect(page.getByText(/Change in assessed count/)).toHaveCount(0);
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem("x1-academic-console-v1-pci-dss-demo")!));
  const saved = await read();
  expect(saved.history).toEqual([]);
  expect(saved.findings.history).toHaveLength(1);
  await capture.click();
  await expect(page.getByText(/Change in assessed count 0/)).toBeVisible();
  await page.goto(base + "scope");
  await page.locator(".method-scope input").first().fill("Revised processor boundary");
  await page.goto(base + "board");
  await capture.click();
  await expect(page.getByText(/Baseline changed or unavailable/)).toBeVisible();
  const after = await read();
  expect(after.findings.history[0]).toEqual(saved.findings.history[0]);
  expect(after.findings.history[2].assessed).toBe(0);
  expect(after.findings.revisions).toHaveLength(12);
});
