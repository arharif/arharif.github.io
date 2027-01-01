import { test, expect } from "@playwright/test";
import { frameworkIds } from "../../src/academic/console/editions";
test("One independent Arcade selector follows Search on each header", async ({
  page,
}) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("theme", "creative-noir"));
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 806 });
    for (const path of ["/games/", "/arcade-trials/", "/world-tour/"]) {
      await page.goto(path);
      const select = page.getByLabel("Arcade appearance");
      await expect(select).toHaveCount(1);
      await expect(select.locator("option")).toHaveText([
        "Classic",
        "Summer Lounge",
      ]);
      await expect(
        page.locator(".site-search-trigger + .arcade-appearance + a"),
      ).toHaveAttribute("aria-label", "X1 account");
      await expect(page.locator(".palette-picker")).toHaveCount(0);
      await select.selectOption("summer");
      await expect(page.locator("html")).toHaveAttribute(
        "data-lounge",
        "summer",
      );
      expect(
        await page
          .locator(".uni-utilities")
          .evaluate((n) => n.getBoundingClientRect().right <= innerWidth),
      ).toBe(true);
    }
  }
  await page.goto("/games/");
  await page.getByLabel("Arcade settings").click();
  await expect(page.getByLabel("Arcade appearance")).toHaveCount(1);
  await expect(page.getByLabel("Prefer lightweight graphics")).toBeVisible();
  await page.setViewportSize({ width: 320, height: 730 });
  await expect(
    page.getByRole("button", { name: "Done", exact: true }),
  ).toBeVisible();
  expect(
    await page
      .locator("#player-options")
      .evaluate((p) => p.scrollWidth <= p.clientWidth + 1),
  ).toBe(true);
  await page.keyboard.press("Escape");
  await expect(page.getByLabel("Arcade settings")).toBeFocused();
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute(
    "data-palette",
    "creative-noir",
  );
});
test("All eleven lessons are indexable and private demos stay out of search", async ({
  request,
  page,
}) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  for (const id of frameworkIds) {
    const path = "/x1-academic/course/" + id + "/";
    const canonical = "https://arharif.github.io" + path;
    const doc = await (await request.get(path)).text();
    expect(doc).toContain('rel="canonical" href="' + canonical + '"');
    expect(doc).toContain('content="index,follow,max-image-preview:large"');
    expect(doc).toContain("LearningResource");
    expect(sitemap.split(canonical)).toHaveLength(2);
  }
  await page.goto(
    "/x1-academic/?desk=board&standard=dora&mode=demo&case=practice-v4",
  );
  await expect(page.locator(".council")).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    /noindex/,
  );
});

test("Mobile World feature loads a single responsive campaign cover", async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({
    baseURL,
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
  });
  const covers = new Set<string>();
  page.on("request", (r) => {
    if (r.url().includes("/world-campaign"))
      covers.add(new URL(r.url()).pathname);
  });
  await page.goto("/games/");
  const hero = page.locator(".world-feature img");
  await expect(hero).toBeVisible();
  await hero.evaluate((image: HTMLImageElement) => image.decode());
  expect(
    await hero.evaluate((image: HTMLImageElement) => image.currentSrc),
  ).toContain("world-campaign-512.webp");
  expect([...covers]).toEqual([
    "/art/arcade/playverse/world-campaign-512.webp",
  ]);
  await page.close();
});
