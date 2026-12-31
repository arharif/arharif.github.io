import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
const key = "x1-academic-console-v1-itgc:case-copy-v4-demo";
const route =
  "/x1-academic/?desk=plan&standard=itgc&mode=demo&case=practice-v4";
test.use({ reducedMotion: "reduce" });
test("historical case stays intact until confirmed, recoverable after replacement", async ({
  page,
}) => {
  await page.goto(route);
  await expect(page.locator(".context")).toContainText("Saved on this device");
  const before = await page.evaluate((k) => {
    const p = JSON.parse(localStorage.getItem(k)!);
    p.name = "Earlier review";
    p.risks = p.risks.slice(0, 3);
    delete p.identity;
    const raw = JSON.stringify(p);
    localStorage.setItem(k, raw);
    return raw;
  }, key);
  await page.reload();
  await page.getByText("Reset demo", { exact: true }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Earlier review" }),
  ).toContainText("3 risks");
  expect(await page.evaluate((k) => localStorage.getItem(k), key)).toBe(before);
  const apply = page.getByText("Back up & confirm");
  await apply.click();
  await expect(page.getByText("Demo reset.", { exact: true })).toBeVisible();
  expect(
    await page.evaluate((k) => localStorage.getItem("x1:recovery:1:" + k), key),
  ).toBe(before);
  await page.reload();
  await page.getByText("Project tools", { exact: true }).click();
  await page.getByText("Restore previous copy").click();
  await apply.click();
  await expect(
    page.getByText("Earlier copy restored.", { exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      (k) => JSON.parse(localStorage.getItem(k)!).risks.length,
      key,
    ),
  ).toBe(3);
});
test("corrupt demo is exportable and never falls through to work", async ({
  page,
}) => {
  await page.goto("/");
  await page.evaluate((k) => localStorage.setItem(k, "{partial"), key);
  await page.goto(route);
  const file = page.waitForEvent("download");
  await page.getByText("Export original").click();
  expect(await readFile(await (await file).path(), "utf8")).toBe("{partial");
  expect(await page.evaluate((k) => localStorage.getItem(k), key)).toBe(
    "{partial",
  );
  await expect(page.locator(".context")).toHaveCount(0);
});
test("quota failure prevents replacement", async ({ page }) => {
  await page.goto(route);
  await expect(page.locator(".context")).toContainText("Saved on this device");
  const raw = await page.evaluate((k) => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, v) {
      if (key.startsWith("x1:recovery:")) throw new Error("Quota");
      write.call(this, key, v);
    };
    return localStorage.getItem(k);
  }, key);
  await page.getByText("Reset demo", { exact: true }).click();
  await page.getByText("Back up & confirm").click();
  await expect(page.getByText(/Replacement cancelled/)).toBeVisible();
  expect(await page.evaluate((k) => localStorage.getItem(k), key)).toBe(raw);
});
for(const edited of [false,true]) test("a named workspace keeps its identity across reset and recovery, edited="+edited, async ({ page }) => {
  await page.goto("/x1-academic/?desk=workspaces");
  await page.getByLabel("Engagement name").fill("Harbour");
  await page.getByLabel("Lead", { exact: true }).fill("Assurance");
  await page.getByText("New engagement", { exact: true }).click();
  const name = page.getByLabel("Project or organisation");
  await expect(name).toHaveValue("Harbour");
  if (edited) { await name.fill("Harbour review"); await name.blur(); }
  const location = page.url();
  for (const action of ["Reset project", "Restore previous copy"]) {
    await page.getByText("Project tools", { exact: true }).click();
    await page.getByText(action, { exact: true }).click();
    await page.getByText("Back up & confirm").click();
    if (action === "Reset project") await expect(name).not.toHaveValue(edited?"Harbour review":"Harbour");
    else await expect(name).toHaveValue(edited?"Harbour review":"Harbour");
    await page.reload();
    await expect(page).toHaveURL(location);
  }
  await expect(name).toHaveValue(edited?"Harbour review":"Harbour");
});
