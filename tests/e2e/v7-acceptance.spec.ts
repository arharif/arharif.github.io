import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { frameworkIds } from "../../src/academic/console/editions";
import { themeModes } from "../../src/lib/palettes";

test.use({ reducedMotion: "reduce" });
for (const [idx, f] of frameworkIds.entries())
  test("V7 complete guided engagement · " + f, async ({ page }) => {
    test.setTimeout(95000);
    const width = [1440, 390, 768, 320, 1280, 1024][idx % 6];
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript(
      (t) => localStorage.setItem("theme", t),
      themeModes[idx % 6],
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
    const guide = page.locator(".walk-v7");
    const navigate = (name: string) => guide.getByRole("button",{name,exact:true}).click({timeout:6500});
    await expect(page.locator(".tabs [aria-current]")).toHaveText("Learn");
    await navigate("Start guide");
    await navigate("Next");
    await expect(guide).toContainText("Stage 2 of 8");
    await navigate("Back");
    await expect(guide).toContainText("Stage 1 of 8");
    const seed = await read();
    expect(seed.engagement.lead).toBe("Reda RIFNS");
    await expect(page.locator(".course")).toBeVisible();
    await tab("Boardroom");
    const baseline = await page.locator(".kpis strong").nth(1).innerText();
    await tab("Learn");
    await navigate("Next");
    await expect(guide).toContainText("Stage 2 of 8");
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
    await navigate("Next");
    await expect(guide).toContainText("Stage 3 of 8");
    await expect(page.locator(".tabs [aria-current]")).toHaveText("Scope");
    await page.getByLabel("name for asset 1", { exact: true }).fill("New site");
    await navigate("Next");
    await expect(guide).toContainText("Stage 4 of 8");
    await expect(page.locator(".tabs [aria-current]")).toHaveText("Assess");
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
      .fill("V7-sample");
    await dialog.getByLabel("Action", { exact: true }).fill("Review exception");
    await dialog
      .getByLabel("Action owner", { exact: true })
      .fill("Case reviewer 2");
    await page.keyboard.press("Escape");
    await navigate("Next");
    await expect(guide).toContainText("Stage 5 of 8");
    await expect(page.locator(".tabs [aria-current]")).toHaveText("Evidence");
    await page.getByLabel("Search evidence", { exact: true }).fill("V7-sample");
    await page.locator(".connected-register tbody a").first().click();
    await dialog
      .getByRole("combobox", { name: "Evidence review", exact: true })
      .selectOption("Reviewed");
    await expect(
      dialog.getByLabel("Evidence reference", { exact: true }),
    ).toHaveValue("V7-sample");
    await page.keyboard.press("Escape");
    await navigate("Resume guide");
    await expect(guide).toContainText("Stage 5 of 8");
    await navigate("Next");
    await expect(guide).toContainText("Stage 6 of 8");
    await expect(page.locator(".tabs [aria-current]")).toHaveText("Risks");
    await page.getByLabel("Owner", { exact: true }).fill("Operations lead");
    await page.getByText("Save risk", { exact: true }).click();
    await expect(page.getByText("Risk saved", { exact: true })).toBeVisible();
    await navigate("Next");
    await expect(guide).toContainText("Stage 7 of 8");
    await expect(page.locator(".tabs [aria-current]")).toHaveText("Roadmap");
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
    await navigate("Resume guide");
    await expect(guide).toContainText("Stage 7 of 8");
    await navigate("Next");
    await expect(guide).toContainText("Stage 8 of 8");
    await expect(page.locator(".tabs [aria-current]")).toHaveText("Boardroom");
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
    expect(csv).toContain("V7-sample");
    expect(csv).toContain('"Rows","1"');
    await page.reload();
    await expect(page.locator(".brief-priorities")).toBeVisible();
    await expect(guide).toContainText("Stage 8 of 8");
    await navigate("Skip guide");
    await page.reload();
    await navigate("Resume guide");
    await expect(guide).toContainText("Stage 8 of 8");
    const saved = await read();
    const event = page.waitForEvent("download");
    await page.getByRole("button",{name:"Backup",exact:true}).click();
    const buffer = await readFile(await (await event).path());
    expect(JSON.parse(buffer.toString("utf8"))).toEqual(saved);
    expect(saved.assets[0].name).toBe("New site");
    expect(saved.engagement.tasks[0].estimate).toBe(22);
    expect(saved.engagement.tasks[0].title).toBe("Updated charter");
    expect(saved.risks[0].owner).toBe("Operations lead");
    expect(saved.findings.entries[id]).toMatchObject({
      reference: "V7-sample",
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
    await page.getByText("Project tools",{exact:true}).click();
    await page.getByLabel("Import matching project").setInputFiles({
      name:"engagement.json",mimeType:"application/json",buffer
    });
    await page.getByText("Project tools",{exact:true}).click();
    await page.getByText("Back up & confirm",{exact:true}).click();
    await expect.poll(async()=>comparable(await read())).toEqual(comparable(saved));
    await page.reload();
    await expect(page.locator(".context")).toContainText("Fictional demo");
    expect(comparable(await read())).toEqual(comparable(saved));
  });
