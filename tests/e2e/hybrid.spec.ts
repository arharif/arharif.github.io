import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
test.use({ reducedMotion: "reduce" });
test("Crisis Room keeps an active decision through loss of WebGL and exports a replayable log", async ({
  page,
}) => {
  await page.goto("/crisis-room?id=0");
  await page.getByRole("radio").nth(2).check();
  await page.getByRole("button", { name: /Apply decision/ }).click();
  await expect(page.getByText("Decision 2 of 3")).toBeVisible();
  const canvas = page.locator(".hx-stage canvas");
  await page.locator(".hx-stage canvas, .hx-stage img").first().waitFor();
  if (await canvas.count()) {
    await canvas.evaluate((c) => c.dispatchEvent(new Event("webglcontextlost", { cancelable: true })));
    await expect(canvas).toHaveCount(0);
  }
  await expect(page.locator(".hx-stage img")).toHaveCount(6);
  await expect(page.getByText("Decision 2 of 3")).toBeVisible();
  await page.getByRole("button", { name: /Alternate clearing/ }).click();
  await expect(page.locator(".hx-detail")).toContainText("limited batch");
  await page.getByRole("button", { name: /Apply decision/ }).click();
  await page.getByRole("button", { name: /Apply and debrief/ }).click();
  const download = page.waitForEvent("download");
  await page.getByText("Export structured log").click();
  const file = JSON.parse(await readFile(await (await download).path(), "utf8"));
  expect(file.path).toEqual([2, 0, 0]);
  expect(file.timeline.at(-1)).toEqual({ minutes: 50, backlog: 3900 });
  await page.getByText("Replay scenario").click();
  for (let i = 0; i < 3; i++) await page.getByRole("button", { name: /^Apply/ }).click();
  await expect(page.getByText(/Previous run/)).toContainText("50 min");
});
test("keyboard alternative and complete simulation without a WebGL context", async ({ page }) => {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = new Proxy(get, {
      apply(t, node, args) {
        return args[0] === "webgl2" ? null : Reflect.apply(t, node, args);
      },
    });
  });
  await page.goto("/industry-twins?id=1&node=0");
  await expect(page.locator(".hx-stage img")).toHaveCount(6);
  await expect(page.getByText(/Safety hold overrides/)).toHaveCount(2);
  await page.getByRole("button", { name: /Dispatch desk/ }).press("Enter");
  await expect(page.locator(".hx-detail")).toContainText("70% flow");
  await page.getByRole("button", { name: /Repair in place/ }).press("Enter");
  await expect(page.locator(".hx-detail")).toContainText("10% flow");
  await page.getByRole("slider", { name: "Incoming demand" }).press("End");
  await expect(page.getByText(/4.5 dispatches/)).toBeVisible();
  await page.getByText("Reset comparison").click();
  await expect(page.getByRole("slider", { name: "Incoming demand" })).toHaveValue("100");
});
test("Passport edits, reversible mappings, backup integrity and deletion", async ({ page }) => {
  await page.goto("/evidence-passport");
  page.on("dialog", async (d) => {
    await d.accept();
  });
  await page.getByText("New record", { exact: true }).click();
  await page.getByText("Fill fictional example").click();
  await page.getByLabel("Title", { exact: true }).fill("Simulated log");
  await page.getByLabel("Review finding").selectOption("Conflicting");
  await page.getByText("Remove mapping").click();
  await page.getByText("Save record").click();
  await expect(page.locator(".hx-list")).toContainText("Conflicting");
  const file = page.waitForEvent("download");
  await page.getByText("Export backup").click();
  const path = await (await file).path();
  await page.getByText("Reset inventory").click();
  await expect(page.locator(".hx-list")).not.toContainText("Simulated log");
  await page.getByLabel("Import backup").setInputFiles(path);
  await expect(page.getByText("Restore mapping")).toBeVisible();
  await page.getByText("Restore mapping").click();
  await page.getByText("Save record").click();
  await page
    .getByLabel("Import backup")
    .setInputFiles({ name: "empty.json", mimeType: "application/json", buffer: Buffer.from("{}") });
  await expect(page.getByRole("alert")).toContainText("Invalid backup");
  await expect(page.locator(".hx-list")).toContainText("Simulated log");
  await page.getByText("Clear record").click();
  await expect(page.locator(".hx-list")).not.toContainText("Simulated log");
});
test("Boardroom persists two strategies and exports their actual sequence", async ({ page }) => {
  await page.goto("/boardroom");
  await page.getByText("Pin strategy").click();
  await page.getByText("Weight by risk").click();
  await page.getByLabel("Assumed maximum effectiveness in %").fill("60");
  await page.getByText("Pin strategy").click();
  await page.reload();
  await expect(page.getByText(/Pinned budget/)).toHaveCount(2);
  await page.getByRole("button", { name: "Load 1" }).click();
  await expect(page.getByRole("slider", { name: "Resilience", exact: true })).toHaveValue("98");
  await page.getByText("Build roadmap").click();
  await expect(page.locator("#roadmap")).toContainText("Agree recovery objectives");
  const file = page.waitForEvent("download");
  await page.getByText("Roadmap CSV").click();
  expect(await readFile(await (await file).path(), "utf8")).toContain('"Exercise restoration","98"');
});
test("Academic catalogue, guided topic search, operational decision and evidence handoff", async ({
  page,
}) => {
  await page.goto("/x1-academic/?classic=1");
  await page.getByRole("button", { name: "Explore frameworks" }).click();
  await expect(page.locator("#frameworks")).toBeInViewport();
  await page.getByRole("link", { name: /Map evidence in Knowledge Atlas/ }).click();
  await page.getByLabel("Search concepts").fill("nothing here");
  await page.getByText("Clear search").click();
  await page.getByLabel("Search concepts").fill("CP-10");
  await page.getByText("Try the recovery scenario →").click();
  await page.getByLabel("Recovery strategy").selectOption("0");
  await expect(page.locator(".x1-readout [role=status]")).toContainText("48 min");
  await page.getByText("Review exercise evidence").click();
  await expect(page.locator(".hx-paper")).toContainText("Resilience");
});
test("mapped references open the matching existing control editor, with no score assigned", async ({
  page,
}) => {
  await page.goto("/evidence-passport/");
  await page.getByRole("link", { name: "Assessment →", exact: true }).click();
  const editor = page.getByRole("dialog", { name: "Mapped control · PR.AA-05" });
  await expect(editor).toBeVisible();
  await expect(editor.getByLabel("current PR.AA-05", { exact: true })).toHaveValue("");
  await editor.getByRole("button", { name: "Close dialog" }).click();
  await expect(editor).toHaveCount(0);
  await expect(page).not.toHaveURL(/control=/);
});
test("component inspection keeps actual WebGL selection in sync with HTML where supported", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/industry-twins/?id=1");
  await page.locator(".hx-stage canvas, .hx-stage img").first().waitFor();
  if (await page.locator(".hx-stage canvas").count()) {
    await page.getByRole("button", { name: "Inspect 3D model" }).click();
    await page.getByRole("button", { name: "Previous component" }).click();
    await expect(page.locator(".hx-inspect")).toContainText("Safety console");
    await page.getByRole("button", { name: "Show full network" }).click();
    await expect(page.getByRole("button", { name: /Safety console/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await page.getByRole("button", { name: "2D view" }).click();
  }
  await expect(page.locator(".hx-stage img")).toHaveCount(6);
});
test("bundled catalogue search works after disconnect and filters saved work", async ({ page, context }) => {
  await page.goto("/x1-academic/?classic=1");
  await expect(page.locator(".standard-card")).toHaveCount(11);
  await context.setOffline(true);
  await page.getByLabel("Search frameworks and standards").fill("22301");
  await expect(page.locator(".standard-card")).toHaveCount(1);
  await page.getByRole("button", { name: "Saved", exact: true }).click();
  await expect(page.getByText("No frameworks match these filters.")).toBeVisible();
  await page.getByText("Clear filters").click();
  await expect(page.locator(".standard-card")).toHaveCount(11);
  await context.setOffline(false);
});
test("a narrow touch screen fetches the 3D scene only when the map enters view", async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 360, height: 640 }, hasTouch: true });
  const scenes: string[] = [];
  page.on("request", req => {
    if (/ThreeInfrastructure-.+\.js/.test(req.url())) scenes.push(req.url());
  });
  await page.goto("/crisis-room/?classic=1");
  const stage = page.locator(".hx-stage");
  await expect(stage).toBeAttached();
  await expect(stage).not.toBeInViewport();
  expect(scenes).toEqual([]);
  await stage.scrollIntoViewIfNeeded();
  await stage.locator("canvas, img").first().waitFor();
  expect(scenes).toHaveLength(1);
  await page.getByRole("button", { name: /Merchant gateway/ }).tap();
  await expect(page.locator(".hx-detail")).toContainText("Merchant gateway");
  await page.close();
});
test("a missing 3D bundle retains usable choices and the existing decision model", async ({ page }) => {
  await page.route(/ThreeInfrastructure-.+\.js/, route => route.abort());
  await page.goto("/crisis-room/?classic=1");
  await page.locator(".hx-stage").scrollIntoViewIfNeeded();
  await expect(page.locator(".hx-stage img")).toHaveCount(6);
  await page.getByRole("button", { name: /Apply decision/ }).click();
  await expect(page.getByText("Decision 2 of 3")).toBeVisible();
});
