import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { frameworkIds } from "../../src/academic/console/editions";
import { themeModes } from "../../src/lib/palettes";
import { modules, working } from "../../src/academic/pro/officeModel";
test.use({ reducedMotion: "reduce" });
for (const [idx, f] of frameworkIds.entries())
  test("V5 editable lifecycle · " + f, async ({ page }) => {
    test.setTimeout(95000);
    const width = [1440, 390, 768, 320, 1280, 1024][idx % 6];
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript(
      (t) => localStorage.setItem("theme", t),
      themeModes[idx % themeModes.length],
    );
    const key = "x1-academic-console-v1-" + f + ":case-copy-v4-demo";
    const read = () =>
      page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), key);
    const tab = async (name: string) => {
      await page.locator(".tabs").getByText(name, { exact: true }).click();
      await expect(page.locator(".tabs [aria-current]")).toHaveText(name);
      await expect(page.locator(".context")).toContainText("Fictional demo");
      await expect(page.locator("main h1").first()).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        name,
      ).toBeLessThanOrEqual(width);
    };
    await page.goto("/x1-academic/?desk=frameworks");
    await page
      .getByRole("link", { name: "Try demo", exact: true })
      .nth(idx)
      .click();
    await expect(page.locator(".context")).toContainText(
      "Saved on this device",
    );
    const seed = await read();
    expect(seed.engagement.lead).toBe("Rharif Anass");
    await expect(page.locator(".course")).toBeVisible();
    await tab("Boardroom");
    const baseline = await page.locator(".kpis strong").nth(1).innerText();
    await tab("Plan");
    await page.locator(".phase-strip button").first().click();
    await page.locator(".ticket-board button").first().click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("title", { exact: true }).fill("Updated charter");
    await dialog.getByLabel("estimate", { exact: true }).fill("22");
    await dialog.getByText("Save package").click();
    await expect(page.locator(".timeline button").first()).toContainText(
      "Updated charter",
    );
    await page.getByLabel("Available hours").first().fill("16");
    await expect(page.getByText(/Over capacity/).first()).toBeVisible();
    await tab("Scope");
    await page.getByLabel("name for asset 1", { exact: true }).fill("New site");
    await tab("Assess");
    const row = page.locator(".editable tbody tr").first();
    await expect(row).toContainText("Draft");
    const id = await row.locator("th button").innerText();
    await row.locator("select").nth(1).selectOption({ index: 2 });
    await row.locator("th button").click();
    page.once("dialog", (d) => d.accept());
    await dialog.getByText("Reassess", { exact: true }).click();
    await expect(dialog).toContainText("Supplementary assessment");
    await dialog
      .getByRole("combobox", {
        name: f === "nist-csf-2" ? "Current Profile" : "Finding",
        exact: true,
      })
      .selectOption({ index: 1 });
    await dialog
      .getByLabel("Procedure and results")
      .fill("Sample 09 checked against the inventory");
    await dialog
      .getByLabel("Evidence reference", { exact: true })
      .fill("V5-sample");
    await dialog.getByLabel("Action", { exact: true }).fill("Review exception");
    await dialog
      .getByLabel("Action owner", { exact: true })
      .fill("Case reviewer 2");
    await page.keyboard.press("Escape");
    await tab("Evidence");
    await page.getByLabel("Search evidence", { exact: true }).fill("V5-sample");
    await page.locator(".connected-register tbody a").first().click();
    await dialog
      .getByRole("combobox", { name: "Evidence review", exact: true })
      .selectOption("Reviewed");
    await expect(
      dialog.getByLabel("Evidence reference", { exact: true }),
    ).toHaveValue("V5-sample");
    await page.keyboard.press("Escape");
    await tab("Risks");
    await page.getByLabel("Owner", { exact: true }).fill("Operations lead");
    await page.getByText("Save risk", { exact: true }).click();
    await expect(page.getByText("Risk saved", { exact: true })).toBeVisible();
    await tab("Roadmap");
    await page
      .getByLabel(id + " action due", { exact: true })
      .fill("2027-02-17");
    await page
      .getByRole("region", { name: "Corrective delivery" })
      .getByText(id, { exact: true })
      .click();
    await dialog
      .getByLabel("Retest results", { exact: true })
      .fill("Additional sample needed");
    await dialog
      .getByRole("combobox", { name: "Retest outcome", exact: true })
      .selectOption("Inconclusive");
    await page.keyboard.press("Escape");
    await tab("Boardroom");
    await expect(page.locator(".kpis strong").nth(1)).not.toHaveText(baseline);
    await page
      .locator(".intelligence-filters")
      .getByRole("combobox", { name: "Owner", exact: true })
      .selectOption("Case reviewer 2");
    await page.getByText("View filtered references and evidence").click();
    await expect(page.locator(".record.external")).toHaveCount(1);
    const file = page.waitForEvent("download");
    await page.getByText("Export selection CSV").click();
    const csv = await readFile(await (await file).path(), "utf8");
    expect(csv).toContain("V5-sample");
    expect(csv).toContain('"Rows","1"');
    await page.reload();
    await expect(page.locator(".brief-priorities")).toBeVisible();
    const saved = await read();
    expect(saved.assets[0].name).toBe("New site");
    expect(saved.engagement.tasks[0].estimate).toBe(22);
    expect(saved.engagement.tasks[0].title).toBe("Updated charter");
    expect(saved.risks[0].owner).toBe("Operations lead");
    expect(saved.findings.entries[id]).toMatchObject({
      reference: "V5-sample",
      result: "Inconclusive",
      committed: "No",
      due: "2027-02-17",
    });
    expect(saved.findings.revisions.length).toBeGreaterThan(
      seed.findings.revisions.length,
    );
    await page.getByText("Reset demo", { exact: true }).click();
    await page.getByText("Cancel", { exact: true }).first().click();
    expect((await read()).assets[0].name).toBe("New site");
    await page.getByText("Reset demo", { exact: true }).click();
    await page.getByText("Back up & confirm", { exact: true }).click();
    await expect(page.getByText("Demo reset.", { exact: true })).toBeVisible();
    const restored = await read();
    const comparable = (p: any) => ({ ...p, identity: undefined });
    expect(comparable(restored)).toEqual(comparable(seed));
    expect(restored.identity.id).not.toBe(seed.identity.id);
  });
test("Office · validate, retry, reload all ten lessons", async ({ page }) => {
  test.setTimeout(65000);
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/x1-academic/?desk=labs");
  await page.getByRole("link",{name:/Network Defence/}).click();
  await page.locator(".packet-practice > summary").click();
  const lab = page.locator("#networking");
  for (const [i, [title, , , keys]] of modules.entries()) {
    await expect(lab.locator("h3")).toHaveText(title);
    await lab.getByText("Validate configuration").click();
    await expect(lab.getByRole("status")).toContainText("Retry");
    page.once("dialog", d=>d.accept());
    await lab.getByText("Reset configuration").click();
    for (const [j, k] of keys.entries())
      await lab.locator("select").nth(j).selectOption(String(working[k]));
    await lab.getByText("Validate configuration").click();
    await expect(lab.getByRole("status")).toContainText("Validated");
    if (i < 9) await lab.getByText("Next lesson").click();
  }
  await page.goto("/x1-academic/?desk=labs&item=network");
  await page.reload();
  await expect(lab).toContainText("10 / 10 complete");
  await expect(lab).toContainText("20 recent attempts");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
});
test("Isolated practice import, bad input protection, failed save retry and restoration", async ({
  page,
}) => {
  const url =
    "/x1-academic/?desk=scope&standard=itgc&mode=demo&case=practice-v4";
  await page.goto(url);
  await expect(page.locator(".context")).toContainText("Saved on this device");
  const backup = page.waitForEvent("download");
  await page.getByRole("button", { name: "Backup", exact: true }).click();
  const snapshot = await readFile(await (await backup).path());
  const asset = page.getByLabel("name for asset 1", { exact: true });
  const original = await asset.inputValue();
  await page.evaluate(() => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (k.endsWith("-demo")) {
        Storage.prototype.setItem = write;
        throw new Error("Space exhausted");
      }
      return write.call(this, k, v);
    };
  });
  await asset.fill("Training site B");
  await expect(page.locator(".context")).toContainText("Save failed");
  await page.getByText("Retry save", { exact: true }).click();
  await page.reload();
  await expect(asset).toHaveValue("Training site B");
  await page.getByText("Project tools", { exact: true }).click();
  const upload = (buffer: Buffer) =>
    page.getByLabel("Import matching project").setInputFiles({
      name: "backup.json",
      mimeType: "application/json",
      buffer,
    });
  for (const [bad, reason] of [
    ["{", "Invalid project"],
    ['{"__proto__":{}}', "Invalid project key"],
    [" ".repeat(3000001), "up to 3 MB"],
  ]) {
    await upload(Buffer.from(bad));
    await expect(page.locator(".note[role=alert]").first()).toContainText(
      reason,
    );
    await expect(asset).toHaveValue("Training site B");
  }
  await upload(snapshot);
  await page.getByText("Project tools", { exact: true }).click();
  await page.getByText("Back up & confirm").click();
  await page.reload();
  await expect(asset).toHaveValue(original);
  await page.goto(url.replace("practice-v4", "completed-v4"));
  await expect(asset).toHaveValue(original);
});
test("Offline copy restores the workspace without caching private URLs", async ({
  page,
  context,
  browserName,
}) => {
  test.setTimeout(85000);
  await page.goto(
    "/x1-academic/?desk=scope&standard=itgc&mode=demo&case=practice-v4",
  );
  const asset = page.getByLabel("name for asset 1", { exact: true });
  await asset.fill("Fictional annex");
  await page.getByText("Project tools", { exact: true }).click();
  await page.getByText("Prepare offline copy", { exact: true }).click();
  await expect(page.getByText(/Offline copy ready/)).toBeVisible({
    timeout: 50000,
  });
  const paths = await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    return (
      await Promise.all(
        (await caches.keys()).map(async (name) =>
          (await (await caches.open(name)).keys()).map((r) => r.url),
        ),
      )
    ).flat();
  });
  expect(paths.length).toBeGreaterThan(5);
  expect(
    paths.some((path) => /\?|login|admin|account\//.test(path)),
  ).toBeFalsy();
  if (browserName === "chromium") {
    await context.setOffline(true);
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(asset).toHaveValue("Fictional annex");
    await page.locator(".tabs").getByText("Assess", { exact: true }).click();
    await expect(page.locator(".assessment-register")).toBeVisible();
    await context.setOffline(false);
  }
});

test("A child ticket remains in its work package after reload and exports its parent", async ({
  page,
}) => {
  await page.goto(
    "/x1-academic/?desk=plan&standard=dora&mode=demo&case=practice-v4",
  );
  await page.getByText("Add work package", { exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Parent work package").selectOption("P1");
  await dialog
    .getByLabel("title", { exact: true })
    .fill("Inspect fallback agreement");
  await dialog.getByLabel("blocked", { exact: true }).check();
  await dialog.getByText("Save package", { exact: true }).click();
  await page.reload();
  await page.locator(".phase-strip button").first().click();
  await expect(page.locator(".ticket-board button")).toHaveCount(2);
  await page.locator(".metrics button").filter({ hasText: "Blocked" }).click();
  await expect(page.locator(".ticket-board button")).toHaveCount(1);
  await expect(page.locator(".ticket-board")).toContainText(
    "Inspect fallback agreement",
  );
  const file = page.waitForEvent("download");
  await page.getByText("Export schedule & resources").click();
  const csv = await readFile(await (await file).path(), "utf8");
  expect(
    csv.split("\n").find((line) => line.includes("Inspect fallback agreement")),
  ).toContain('"P1"');
});
