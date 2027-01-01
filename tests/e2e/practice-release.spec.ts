import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { frameworkIds, names } from "../../src/academic/console/editions";
const desk = "/x1-academic/?desk=";
test.use({ reducedMotion: "reduce" });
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
        const settled: Record<string,string> = {
          home: ".xpro .front-doors",
          labs: ".xpro .flagship",
          frameworks: ".xpro .framework",
          executive: ".xpro .council",
          crisis: ".xpro .simulator",
          "/insights-innovation/": ".insights .editorial-lead",
        };
        await page.locator(settled[route]).first().waitFor();
        if (route === "executive") await expect(page).toHaveURL(/desk=board/);
        if (route === "crisis") await expect(page).toHaveURL(/item=network/);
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
