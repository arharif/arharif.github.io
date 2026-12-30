import { test, expect } from "@playwright/test";
import { frameworkIds, names } from "../../src/academic/console/editions";
test.use({ reducedMotion: "reduce" });
for (const [index, f] of frameworkIds.entries())
  test("V7 course and walkthrough · " + f, async ({ page }) => {
    test.setTimeout(35000);
    await page.setViewportSize({
      width: [360, 768, 1440][index % 3],
      height: 920,
    });
    await page.goto("/x1-academic/course/" + f + "/");
    await expect(page).toHaveTitle(names[f] + " course · X1 Academic");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      /^index/,
    );
    await expect(page.locator(".course")).toBeVisible();
    await page
      .getByRole("link", { name: "Try demo", exact: true })
      .click({ timeout: 5000 });
    await expect(page).toHaveURL(new RegExp("desk=learn&standard=" + f));
    const guide = page.locator(".walk-v7");
    const click = (name: string) =>
      guide.getByRole("button", { name, exact: true }).click({ timeout: 5000 });
    await click("Start guide");
    await click("Next");
    await expect(guide).toContainText("Stage 2 of 8");
    await click("Back");
    await expect(guide).toContainText("Stage 1 of 8");
    for (let i = 1; i <= 8; i++) {
      await expect(guide).toContainText("Stage " + i + " of 8");
      await expect(
        page.locator("[data-guided]").first(),
        "step " + i,
      ).toBeVisible();
      await click("Show me");
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      if (i === 3) {
        await click("Skip guide");
        await page.reload();
        await click("Resume guide");
      }
      await click(i === 8 ? "Finish guide" : "Next");
    }
    await page.reload();
    await expect(guide).toContainText("Replay guide");
    await click("Replay guide");
    await expect(guide).toContainText("Stage 1 of 8");
  });
test("Independent appearance and isolated 2048", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const route of ["/world-tour/", "/games/"]) {
    await page.goto(route);
    await expect(page.locator("html")).toHaveAttribute("data-arcade", "true");
    await expect(page.locator(".palette-picker")).toHaveCount(0);
  }
  await page.getByRole("button", { name: "Play 2048", exact: true }).click();
  await expect(page.getByText(/This game has been retired/)).toHaveCount(0);
  const puzzle = page.frameLocator('iframe[title="2048 puzzle"]');
  await expect(puzzle.locator(".tile")).toHaveCount(2);
  await puzzle.locator(".game-container").click();
  for (const key of ["ArrowDown", "ArrowLeft", "ArrowUp", "ArrowRight"])
    await page.keyboard.press(key);
  const key = "x1:arcade:2048:v1";
  await expect
    .poll(() => page.evaluate((k) => localStorage.getItem(k), key))
    .toBeTruthy();
  const stored = await page.evaluate((k) => localStorage.getItem(k), key);
  await page.reload();
  await expect(puzzle.locator(".tile").first()).toBeVisible();
  expect(await page.evaluate((k) => localStorage.getItem(k), key)).toEqual(
    stored,
  );
  expect(
    await puzzle.locator("body").evaluate(() => {
      try {
        return !!parent.localStorage;
      } catch {
        return false;
      }
    }),
  ).toBe(false);
  await puzzle.getByText("New Game").click();
  await expect(puzzle.locator(".tile")).toHaveCount(2);
  await page.getByText("Close game").click();
  await expect(page.locator(".open-puzzle")).toHaveCount(0);
});
test("Safeguards · assign, retest, restore and undo", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 880 });
  await page.goto("/x1-academic/?desk=basics");
  const panel = page.locator(".control-bench");
  const run = panel.getByText("Test safeguards");
  await run.click();
  await expect(panel.getByRole("status").last()).toContainText("0 of 3");
  for (const [i, name] of [
    "Access expiry",
    "Restore rehearsal",
    "Source heartbeat",
  ].entries()) {
    await panel.getByRole("button", { name, exact: true }).press("Enter");
    const asset = panel.locator("article").nth(i);
    await asset.getByRole("button").press("Enter");
    await asset.getByRole("slider").press("Home");
  }
  await run.click();
  await expect(panel.getByRole("status").last()).toContainText("3 of 3");
  await page.reload();
  await run.click();
  await expect(panel.getByRole("status").last()).toContainText("3 of 3");
  page.once("dialog", (d) => d.accept());
  await panel.getByText("Reset safeguards").click();
  await run.click();
  await expect(panel.getByRole("status").last()).toContainText("0 of 3");
  await panel.getByText("Undo assignment or setting").click();
  await run.click();
  await expect(panel.getByRole("status").last()).toContainText("3 of 3");
});
test("Portfolio edits and residual distribution use saved records", async ({
  page,
}) => {
  const path = "/x1-academic/?standard=dora&mode=demo&case=practice-v4&desk=";
  await page.goto(path + "roadmap");
  const edit = async () => {
    await page.getByText(/Prioritised backlog · edit/).click();
    await page
      .locator(".portfolio-v7 details[open] details summary")
      .first()
      .click();
    return page.getByLabel("Delivery project", { exact: true }).first();
  };
  await (await edit()).fill("Fallback rehearsal");
  await page.reload();
  await expect(await edit()).toHaveValue("Fallback rehearsal");
  await page.goto(path + "risks");
  const panel = page.getByRole("region", { name: "Risk intelligence" });
  await expect(panel).toBeVisible();
  const risks = await page.evaluate(
    () =>
      JSON.parse(
        localStorage.getItem("x1-academic-console-v1-dora:case-copy-v4-demo")!,
      ).risks,
  );
  const list = risks.filter((r: any) =>
    ["Open", "In progress"].includes(r.status),
  );
  await expect(panel).toContainText(list.length + " open");
  await panel.getByRole("combobox").selectOption("Accountability");
  const labels = await panel.locator("button").allTextContents();
  expect(labels.reduce((n, s) => n + Number(s.split(" · ").at(-1)), 0)).toBe(
    list.length,
  );
});

import {
  createWorkspace,
  encodeProject,
  projectKey,
} from "../../src/academic/studio/persistence";
test("Versioned file reconciliation cannot replace a live project", async ({
  page,
}) => {
  const raw = encodeProject(createWorkspace("paysecure"), "paysecure");
  const key = projectKey("paysecure");
  await page.goto("/x1-academic/?desk=workspaces");
  await page.getByText("Recover earlier fictional projects").click();
  const upload = async (str: string) =>
    page.getByLabel("Review saved Studio").setInputFiles({
      name: "source.json",
      mimeType: "application/json",
      buffer: Buffer.from(str),
    });
  await upload(raw);
  const review = page.getByRole("region", { name: "Archive comparison" });
  await expect(review).toContainText("paysecure");
  await page.getByLabel("Conversion framework").selectOption("gdpr");
  await expect(review).toContainText("GDPR");
  const download = page.waitForEvent("download");
  await review.getByText("Export reconciliation").click();
  const json = JSON.parse(
    (await import("node:fs")).readFileSync(
      await (await download).path(),
      "utf8",
    ),
  );
  expect(json).toMatchObject({
    version: 1,
    sourceVersion: 2,
    caseId: "paysecure",
    framework: "gdpr",
  });
  await upload("{");
  await expect(review).toHaveCount(0);
  await expect(
    page.getByText(/Incompatible, damaged or expired/),
  ).toBeVisible();
  await page.getByText("Clear comparison").click();
  expect(await page.evaluate((k) => localStorage.getItem(k), key)).toBeNull();
});

for (const f of frameworkIds)
  test(
    "Historical report keeps its selected framework · " + f,
    async ({ page }) => {
      await page.goto("/x1-academic/report?standard=" + f);
      await expect(page).toHaveURL(
        new RegExp("standard=" + f + "&desk=tool-executive&mode=work"),
      );
      await expect(page.locator(".xpro .view-executive")).toBeVisible();
    },
  );

for (const f of frameworkIds)
  test("Delivery window and ledger · " + f, async ({ page }) => {
    const url =
      "/x1-academic/?mode=demo&case=practice-v4&standard=" + f + "&desk=";
    await page.goto(url + "roadmap");
    const board = page.locator(".project-board");
    const show = async () => board.locator("summary").first().click();
    await show();
    const lead = board.getByLabel("Project lead");
    if (await lead.isDisabled())
      await board.locator(".v7-summary button").first().click();
    const current = await board
      .locator('button[aria-pressed="true"]')
      .innerText();
    const save = board.getByText("Save project schedule");
    const finish = board.getByLabel("Project finish");
    const original = await finish.inputValue();
    await finish.fill("2000-01-01");
    await save.click();
    await expect(board.getByRole("alert")).toContainText("ordered");
    await finish.fill(original);
    await lead.fill("Fictional programme manager");
    await save.click();
    await expect(board.getByText("Undo schedule")).toBeVisible();
    await page.reload();
    await show();
    await board.getByRole("button", { name: current, exact: true }).click();
    await expect(lead).toHaveValue("Fictional programme manager");
    await page.goto(url + "risks");
    const risk = page.getByRole("region", { name: "Risk intelligence" });
    const box = risk.getByRole("combobox");
    await box.selectOption({ index: 5 });
    const total = await risk.locator("button").allTextContents();
    const count = total.reduce((n, s) => n + Number(s.split(" · ").at(-1)), 0);
    await expect(risk).toContainText(count + " open");
  });

test("Arcade backup preserves puzzle saves and reads pre-extension files", async ({
  page,
}) => {
  await page.goto("/games/");
  const slot = "x1:arcade:2048:v1";
  const initial = JSON.stringify({ best: 256, state: null });
  await page.evaluate(
    ([k, v]) => {
      localStorage.setItem(k, v);
      localStorage.setItem("theme", "emerald-accord");
    },
    [slot, initial],
  );
  const settings = page.getByRole("button", { name: "Arcade settings" });
  await settings.click();
  const download = page.waitForEvent("download");
  await page.getByText("Export local data").click();
  const file = JSON.parse(
    (await import("node:fs")).readFileSync(
      await (await download).path(),
      "utf8",
    ),
  );
  expect(file.data[slot]).toEqual(initial);
  const read = async (data: unknown) =>
    page
      .getByLabel("Import backup")
      .setInputFiles({
        name: "backup.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(data)),
      });
  await read({
    ...file,
    data: { [slot]: JSON.stringify({ best: -1, state: null }) },
  });
  await expect(
    page.getByText("Invalid or unsupported backup. No changes made."),
  ).toBeVisible();
  const restore = async () => {
    await Promise.all([
      page.waitForEvent("load"),
      page.getByText("Confirm replacement").click(),
    ]);
    await settings.click();
  };
  const get = () => page.evaluate((key) => localStorage.getItem(key), slot);
  await read({ version: 1, data: {}, progress: file.progress });
  await restore();
  expect(await get()).toBe(initial);
  await page.getByText("Reset Arcade").click();
  await restore();
  expect(await get()).toBeNull();
  await read(file);
  await restore();
  expect(await get()).toBe(initial);
  expect(await page.evaluate(() => localStorage.getItem("theme"))).toBe(
    "emerald-accord",
  );
});
