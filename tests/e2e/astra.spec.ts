import { test, expect } from "@playwright/test";
import { frameworkIds } from "../../src/academic/console/editions";
import { readFile } from "node:fs/promises";
const desk = "/x1-academic/?desk=";
test.use({ reducedMotion: "reduce" });
for (const [k, f] of frameworkIds.entries())
  test("A01 A02 • " + f + " four learning levels", async ({ page }) => {
    test.setTimeout(90000);
    for (let r = 0; r < 4; r++) {
      await page.goto(desk + "academy&standard=" + f + "&item=" + r);
      await page
        .getByLabel("Industry environment")
        .selectOption(String((k + r) % 6));
      await page.getByRole("button", { name: /Policy signed/ }).click();
      await expect(page.getByText(/A policy establishes/)).toBeVisible();
      await page.getByRole("button", { name: /Test log/ }).click();
      for (let i = 0; i < 3; i++) {
        const b = page
          .locator(".academy .answer")
          .nth(i * 2 + ((k + r + i) % 2));
        await b.click();
      }
      await page
        .locator(".academy textarea")
        .fill(
          "Review the operating sample and retest missing dependencies with the assigned owner.",
        );
      await page.getByLabel("Case calculation").fill("999");
      await expect(page.getByText(/80\/100/)).toBeVisible();
      const expected = [4, 3, 6, 13, 2, 10, 6, 9, 17, 5, 10][k];
      await page.getByLabel("Case calculation").fill(String(expected));
      await page.reload();
      await expect(page.getByText(/100\/100/)).toBeVisible();
      const file = page.waitForEvent("download");
      await page.getByRole("button", { name: "Download work product" }).click();
      const saved = JSON.parse(
        await readFile(await (await file).path(), "utf8"),
      );
      expect(saved.framework).toBe(f);
      expect(saved.score).toBe(100);
      expect(saved.caseReview.result).toBe(expected);
      expect(saved.decisions.length).toBe(3);
      if (process.env.ASTRA_EVIDENCE)
        await page.screenshot({
          path: process.env.ASTRA_EVIDENCE + "/" + f + r + ".jpg",
          quality: 75,
          fullPage: true,
        });
    }
  });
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
for (const name of ["threat-model", "oversight"])
  for (const mode of ["2d", "3d"])
    test(
      "Studio " + name + " " + mode + " all five missions",
      async ({ page, browserName }) => {
        test.setTimeout(220000);
        test.skip(
          mode === "3d" && browserName !== "chromium",
          "Dedicated WebGL 2 runner",
        );
        await page.addInitScript(
          (m) => localStorage.setItem("x1:scene:studio", m),
          mode,
        );
        for (let i = 0; i < 5; i++) {
          await page.goto(desk + name + "&mission=" + i);
          const run = page.getByRole("button", { name: "Run simulation" });
          await run.click();
          await expect(page.getByText(/Hold ·/).first()).toBeVisible();
          if (mode === "3d")
            await expect(page.getByText("3D ready")).toBeVisible();
          if (name === "oversight") {
            for (const b of await page
              .locator(".studio input[type=checkbox]")
              .all())
              await b.check();
            await page
              .getByRole("combobox", { name: "Simulation state" })
              .selectOption("Paused");
            await page
              .getByRole("combobox", { name: "Committee decision" })
              .selectOption("Defer");
            await page.locator(".studio input[type=range]").press("End");
          } else {
            const nodes = page.getByRole("combobox", {
              name: "Inspect source",
            });
            for (let j = 0; j < (await nodes.locator("option").count()); j++) {
              await nodes.selectOption({ index: j });
              await page
                .getByRole("combobox", { name: "Scope", exact: true })
                .selectOption(i ? "Scoped" : "Read");
              for (const box of await page
                .locator(".studio input[type=checkbox]")
                .all())
                await box.check();
              const data = page.getByRole("combobox", {
                name: "Classification",
              });
              if (await data.count()) await data.selectOption("Public");
            }
          }
          await page
            .locator(".studio textarea")
            .fill(
              "Reject out-of-scope requests and escalate uncertainty to the service owner.",
            );
          await run.click();
          await expect(
            page.getByText("Passed · 100/100", { exact: true }).first(),
          ).toBeVisible();
          const file = page.waitForEvent("download");
          await page.getByRole("button", { name: "Export review" }).click();
          expect(
            JSON.parse(await readFile(await (await file).path(), "utf8")).report
              .passed,
          ).toBe(true);
          if (process.env.ASTRA_EVIDENCE)
            await page.screenshot({
              path: process.env.ASTRA_EVIDENCE + "/" + name + mode + i + ".jpg",
              fullPage: true,
              quality: 78,
            });
          await page.reload();
          await expect(
            page.getByText("Passed · 100/100", { exact: true }).first(),
          ).toBeVisible();
        }
      },
    );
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
