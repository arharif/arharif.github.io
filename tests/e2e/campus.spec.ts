import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { frameworkIds, names } from "../../src/academic/console/editions";
test.use({ reducedMotion: "reduce" });
test.beforeEach(({ page }) => {
  page.setDefaultTimeout(9000);
});
const root = "/x1-academic/";
const assess = root + "assess-simulate/?standard=";
for (const f of frameworkIds)
  test(
    "Campus · " + f + " · project, evidence, plan and briefing",
    async ({ page }) => {
      test.setTimeout(65000);
      await page.goto(root + "?classic=1&standard=" + f);
      await expect(page.locator("h1")).toHaveText(names[f]);
      await page.getByText("Try guided demo", { exact: true }).click();
      const box = page.locator(".a2-inspector");
      await expect(box).toBeVisible();
      await expect(page.locator(".a2-saved")).toContainText("Fictional demo");
      const key = "x1-academic-console-v1-" + f + "-work";
      expect(
        await page.evaluate((k) => localStorage.getItem(k), key),
      ).toBeNull();
      await page.goto(assess + f + "&view=scope&project=personal");
      await expect(page.locator(".a2-saved")).toContainText("Personal project");
      await page
        .getByLabel(
          f === "nist-csf-2" ? "Current Profile scope" : "Assessment scope",
          { exact: true },
        )
        .fill("Synthetic scope");
      await page
        .locator(".a2-duo > section")
        .last()
        .locator("textarea")
        .first()
        .fill("Practice note");
      await page.getByText("Assess in-scope items →").click();
      const id = (await box.locator("h2").innerText()).split(" · ")[0];
      await box
        .getByRole("combobox", { name: "Current", exact: true })
        .selectOption("0");
      await box
        .getByRole("combobox", { name: "Target", exact: true })
        .selectOption("3");
      await box.getByLabel("Rating rationale").fill("Synthetic test");
      await box.getByRole("button", { name: "Decision", exact: true }).click();
      await box
        .getByLabel("Finding", { exact: true })
        .fill("Illustrative finding");
      await page.reload();
      await expect(
        box.getByRole("combobox", { name: "Current", exact: true }),
      ).toHaveValue("0");
      await expect(box.getByLabel("Rating rationale")).toHaveValue(
        "Synthetic test",
      );
      const stage = page.locator(".a2-path");
      await stage.getByText("Validate").click();
      await box.getByLabel("Evidence reference").fill("Synthetic reference");
      await box.getByLabel("Reviewer", { exact: true }).fill("Test reviewer");
      await box.getByText("Record review snapshot").click();
      await box.getByLabel("Evidence reference").fill("Amended reference");
      await expect(box.getByLabel("Reviewer", { exact: true })).toHaveValue("");
      await page.reload();
      await expect(box).toContainText("Synthetic reference");
      await expect(box.getByLabel("Evidence reference")).toHaveValue(
        "Amended reference",
      );
      await stage.getByText("Plan").click();
      await expect(page).toHaveURL(/implement-plan/);
      await expect(stage.locator("[aria-current]")).toContainText("Plan");
      await stage.getByText("Report").click();
      const save = page.waitForEvent("download");
      await page.getByText("Download editable briefing").click();
      const report = await readFile(await (await save).path(), "utf8");
      expect(report).toContain(id);
      expect(report).toContain("Synthetic scope");
      expect(report).toContain("Practice note");
      expect(report).toContain("Illustrative finding");
      await page.goto(assess + f + "&view=bench&demo=1");
      await expect(page.locator(".a2-inspector")).toBeVisible();
      expect(
        await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), key),
      ).toMatchObject({
        demo: false,
        assessments: {
          [id]: { note: "Amended reference", current: 0, target: 3 },
        },
      });
    },
  );
test("Payments case · attach each simulation result and reload the memo", async ({
  page,
}) => {
  test.setTimeout(85000);
  page.on("dialog", (d) => d.accept());
  await page.goto(root + "?area=cases&case=0");
  for (let i = 0; i < 8; i++) {
    await page.locator(".a2-duo article a").nth(i).click();
    const pin = page.locator(".a2-casepin");
    await expect(pin).toBeVisible();
    if (i === 1) {
      const box = page.locator(".a2-inspector");
      await box
        .getByRole("combobox", { name: "Current", exact: true })
        .selectOption("1");
      await box.getByLabel("Rating rationale").fill("Illustrative case");
    }
    if (i === 2)
      for (let j = 0; j < 3; j++)
        await page.getByRole("button", { name: /^Apply/ }).click();
    if (i === 3)
      await page.getByRole("slider", { name: "Incoming demand" }).press("End");
    if (i === 5) {
      await page.getByText("New record", { exact: true }).click();
      await page.getByText("Fill fictional example").click();
      await page.getByText("Save record").click();
    }
    await pin.getByText("Attach snapshot").click({ timeout: 7000 });
    await expect(pin).toContainText("Snapshot saved.");
    await pin.getByText("Return to case").click();
    await expect(
      page.getByText("Case memo · " + (i + 1) + " of 8 snapshots"),
    ).toBeVisible();
  }
  await page.reload();
  await expect(page.getByText("Case memo · 8 of 8 snapshots")).toBeVisible();
  const save = page.waitForEvent("download");
  await page.getByText("Download case memo").click();
  const memo = await readFile(await (await save).path(), "utf8");
  expect(memo).toContain("Illustrative case");
  expect(memo).not.toContain("No snapshot");
});

test("Confirmed mappings and Passport links survive JSON restore without rating the destination", async ({
  page,
}) => {
  page.on("dialog", (d) => d.accept());
  await page.goto("/evidence-passport");
  await page.getByText("New record", { exact: true }).click();
  await page.getByText("Fill fictional example").click();
  await page.getByText("Save record").click();
  await page.goto(assess + "nist-csf-2&view=evidence&project=personal");
  const box = page.locator(".a2-inspector");
  await box.getByText("Link an Evidence Passport record").click();
  await box
    .getByRole("combobox", { name: "Saved record" })
    .selectOption({ index: 1 });
  await box.getByText("Confirm reference link").click();
  await expect(box).toContainText("Reference matched");
  await box.getByText("Compare in Control Atlas").click();
  await page
    .getByLabel("Mapping rationale and provenance")
    .fill("Illustrative link for review");
  await page.getByLabel("Mapping reviewer").fill("Reviewer");
  await page.getByText("Confirm reviewed link").click();
  await expect(page.getByText("Reviewed links · 1")).toBeVisible();
  const save = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Project actions", exact: true })
    .first()
    .click();
  await page.getByRole("dialog").getByText("Export project").click();
  const path = await (await save).path();
  const saved = JSON.parse(await readFile(path, "utf8"));
  expect(saved.assessments[saved.mappings[0].origin].passport).toMatch(/^EV-/);
  expect(
    await page.evaluate(() =>
      localStorage.getItem("x1-academic-console-v1-nist-800-53-work"),
    ),
  ).toBeNull();
  await page.getByText("Remove link", { exact: true }).click();
  await expect(page.getByText("Reviewed links · 0")).toBeVisible();
  await page.getByLabel("Import project JSON").setInputFiles(path);
  await page.getByText("Confirm replacement").click();
  await expect(page.getByText("Reviewed links · 1")).toBeVisible();
  await page.reload();
  await expect(
    page.getByText("Illustrative link for review", { exact: false }),
  ).toBeVisible();
});
test("Filtering stays on the edited control and storage contention preserves the earlier write", async ({
  page,
}) => {
  await page.goto(assess + "nist-csf-2&view=bench&project=personal");
  const box = page.locator(".a2-inspector");
  await page
    .getByRole("combobox", { name: "Show", exact: true })
    .selectOption("Missing owner");
  const title = await box.locator("h2").innerText();
  await box.getByLabel("Control owner").pressSequentially("Owner");
  await expect(box.locator("h2")).toHaveText(title);
  await expect(box.getByLabel("Control owner")).toHaveValue("Owner");
  const key = "x1-academic-console-v1-nist-csf-2-work";
  await page.evaluate(
    (k) =>
      localStorage.setItem(
        k,
        JSON.stringify({
          ...JSON.parse(localStorage.getItem(k)!),
          name: "Other tab",
        }),
      ),
    key,
  );
  await box.getByLabel("Rating rationale").fill("Keep me");
  await expect(page.locator(".a2-saved")).toContainText("Save failed");
  await page.getByText("Retry save").click();
  expect(
    await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!).name, key),
  ).toBe("Other tab");
  const save = page.waitForEvent("download");
  await page.getByText("Export recovery copy").click();
  expect(await readFile(await (await save).path(), "utf8")).toContain(
    "Keep me",
  );
});

test("A finding opens the exact remediation task and retains the assessment", async ({
  page,
}) => {
  await page.goto(assess + "nist-csf-2&view=bench&project=personal");
  const inspector = page.locator(".a2-inspector");
  await inspector
    .getByRole("button", { name: "Decision", exact: true })
    .click();
  await inspector
    .getByLabel("Finding", { exact: true })
    .fill("Training observation");
  await inspector.getByText("Create remediation task").click();
  await inspector
    .getByRole("link", { name: /Review GV.OC-01 finding/ })
    .click();
  await expect(page.getByRole("dialog")).toContainText(
    "Review GV.OC-01 finding",
  );
  await page.keyboard.press("Escape");
  await expect(page.locator(".xc-ganttrow").first()).toBeVisible();
  await page.locator(".a2-path").getByText("Validate").click();
  await expect(page.locator(".a2-inspector")).toContainText(
    "Training observation",
  );
});
