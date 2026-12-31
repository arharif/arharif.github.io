import { test, expect } from "@playwright/test";
import { frameworkIds } from "../../src/academic/console/editions";
import { readFile } from "node:fs/promises";
const desk = "/x1-academic/?desk=";
test.use({ reducedMotion: "reduce" });
test("W01 W02 W03 • independent local records and backup", async ({ page }) => {
  for (const name of ["Harbour", "Civic"]) {
    await page.goto(desk + "workspaces");
    await page.getByLabel("Engagement name").fill(name);
    await page.getByLabel("Lead", { exact: true }).fill("Assurance");
    await page.getByText("New engagement", { exact: true }).click();
    await expect(page.getByLabel("Project or organisation")).toHaveValue(name);
    await page.getByRole("link", { name: "Boardroom", exact: true }).click();
    await expect(page).toHaveURL(/engagement=/);
    await page.getByText("Capture snapshot").click();
  }
  await page.goto(desk + "workspaces");
  await expect(page.getByRole("link", { name: "Open engagement" })).toHaveCount(
    2,
  );
  if (process.env.ASTRA_EVIDENCE)
    await page.screenshot({
      path: process.env.ASTRA_EVIDENCE + "/portfolio.jpg",
      fullPage: true,
    });
  const file = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Backup", exact: true })
    .first()
    .click();
  const path = await (await file).path();
  await page.getByLabel("Restore backup as new").setInputFiles(path);
  await expect(page).toHaveURL(/engagement=/);
  await page.goto(desk + "workspaces");
  await expect(page.getByRole("link", { name: "Open engagement" })).toHaveCount(
    3,
  );
});
test("W04 W05 • boardroom and native downloads", async ({ page }) => {
  await page.goto(desk + "board&mode=demo");
  await page.getByText("Capture snapshot").click();
  for (let i = 0; i < 5; i++) {
    await page
      .getByRole("combobox", { name: /Challenge/ })
      .selectOption({ index: i });
    await page
      .locator(".academy section")
      .last()
      .locator("button")
      .first()
      .click();
    await page
      .getByLabel("Decision owner")
      .fill(i === 0 ? "=1+2" : "Service lead");
    await page
      .getByLabel("Decision rationale")
      .fill("Review service risk before the next change.");
    await page.getByRole("button", { name: "Record decision" }).click();
  }
  await page.reload();
  await expect(
    page.locator(".academy section").last().locator("details"),
  ).toHaveCount(5);
  if (process.env.ASTRA_EVIDENCE)
    await page.screenshot({
      path: process.env.ASTRA_EVIDENCE + "/board.jpg",
      fullPage: true,
    });
  for (const name of ["Excel workpapers", "PowerPoint brief"]) {
    const file = page.waitForEvent("download");
    await page.getByRole("button", { name }).click();
    const d = await file;
    if (process.env.ASTRA_EVIDENCE)
      await d.saveAs(process.env.ASTRA_EVIDENCE + "/" + d.suggestedFilename());
    expect((await readFile(await d.path())).slice(0, 2).toString()).toBe("PK");
  }
});
test("Missing and malformed engagement links never open the personal record", async ({
  page,
}) => {
  for (const id of ["unknown", "00000000-0000-0000-0000-000000000000"]) {
    await page.goto(desk + "scope&standard=nist-csf-2&engagement=" + id);
    await expect(page.getByText("Engagement unavailable")).toBeVisible();
    expect(
      await page.evaluate(() =>
        localStorage.getItem("x1-academic-console-v1-nist-csf-2-work"),
      ),
    ).toBeNull();
  }
});
