import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { frameworkIds, names } from "../../src/academic/console/editions";
const desk = "/x1-academic/?desk=";
test.use({ reducedMotion: "reduce" });
test("all editions have operating previews and six executive slides", async ({
  page,
}) => {
  test.setTimeout(140000);
  await page.goto(desk + "frameworks");
  for (const id of frameworkIds) {
    await page
      .getByRole("button", { name: "Preview " + names[id], exact: true })
      .click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText(names[id]);
    await dialog.getByRole("link", { name: "Executive overview" }).click();
    await expect(page.locator(".slide h1")).toHaveText(names[id]);
    for (let i = 1; i <= 6; i++) {
      await expect(page.getByText(i + " of 6", { exact: true })).toBeVisible();
      await page.locator(".deck summary").click();
      await expect(page.locator(".deck details p")).not.toBeEmpty();
      if (i < 6) await page.keyboard.press("ArrowRight");
    }
    await page.keyboard.press("ArrowLeft");
    await expect(page.locator(".slide h1")).toHaveText(
      "Implementation priorities",
    );
    await page.getByRole("link", { name: "Frameworks", exact: true }).click();
  }
});
test("lab entries, filters and direct loads preserve their destination", async ({
  page,
}) => {
  test.setTimeout(100000);
  await page.goto(desk + "labs");
  const links = page.locator(".practice-card a");
  await expect(links).toHaveCount(11);
  await page.getByLabel("Search labs").fill("Network access");
  await expect(links).toHaveCount(1);
  await page.getByRole("button", { name: "Clear filters" }).click();
  const destinations = await links.evaluateAll((ns) =>
    ns.map((n) => (n as HTMLAnchorElement).href),
  );
  expect(new Set(destinations).size).toEqual(11);
  for (const dest of destinations) {
    const r = await page.goto(dest);
    expect(r?.status()).toEqual(200);
    await expect(page.locator("main h1").first()).toBeVisible();
    await expect(page.locator("body")).not.toContainText(
      "Something went wrong",
    );
  }
});
test("network checkpoint replays inputs and preserves invalid local history", async ({
  page,
}) => {
  const key = "x1:journal:v1:network";
  await page.goto(desk + "network");
  await page.getByLabel("Employee → Internal app").selectOption("Allow");
  await page.getByLabel("Guest → Internal app").selectOption("Deny");
  await page.getByRole("button", { name: "Run validation" }).click();
  await page.reload();
  await expect(page.getByText("Pass", { exact: true })).toHaveCount(2);
  await page.getByLabel("Gateway online").uncheck();
  await expect(page.getByText("Not run")).toHaveCount(2);
  await page.getByRole("button", { name: "Run validation" }).click();
  await expect(page.getByText("Fail", { exact: true })).toHaveCount(2);
  await page.evaluate((k) => localStorage.setItem(k, "broken"), key);
  await page.reload();
  await expect(page.getByText(/Unreadable local history/)).toBeVisible();
  await page.getByRole("button", { name: "Run validation" }).click();
  expect(await page.evaluate((k) => localStorage.getItem(k), key)).toBe(
    "broken",
  );
});
for (const width of [360, 768, 1440])
  test(
    "responsive reflow and accessible practice at " + width,
    async ({ page }) => {
      test.setTimeout(100000);
      await page.setViewportSize({ width, height: 860 });
      const issues = [];
      for (const route of [
        "home",
        "labs",
        "frameworks",
        "executive",
        "crisis",
        "/insights-innovation/",
      ]) {
        await page.goto(route.startsWith("/") ? route : desk + route);
        await page
          .locator(route.startsWith("/") ? ".editorial-lead" : "main h1")
          .first()
          .waitFor();
        await page.evaluate(() => document.fonts.ready);
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
          route,
        ).toBeLessThanOrEqual(width);
        const result = await new AxeBuilder({ page })
          .include(route.startsWith("/") ? ".insights" : ".xpro")
          .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
          .analyze();
        for (const v of result.violations)
          issues.push([
            route,
            v.id,
            v.nodes[0].target,
            v.nodes[0].failureSummary,
          ]);
      }
      expect(issues).toEqual([]);
    },
  );
test("every bundled editorial link resolves directly and after refresh",async({page})=>{
  await page.goto("/insights-innovation/");
  await expect(page.locator(".editorial-lead")).toBeVisible();
  const entries=await page.locator(".editorial-card>a").evaluateAll(links=>links.map(a=>({url:(a as HTMLAnchorElement).href,title:a.querySelector("h2,h3")!.textContent!})));
  expect(entries.length).toBeGreaterThan(0);
  for(const item of entries){
    expect((await page.goto(item.url))?.status()).toBe(200);
    await expect(page.getByRole("heading",{name:item.title,exact:true}).first()).toBeVisible();
    expect((await page.reload())?.status()).toBe(200);
    await expect(page.getByRole("heading",{name:item.title,exact:true}).first()).toBeVisible();
  }
});
