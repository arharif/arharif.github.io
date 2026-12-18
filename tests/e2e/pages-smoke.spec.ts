import { expect, test } from "@playwright/test";

test("the sitemap resolves to compiled Pages documents and their local entry assets", async ({ request }) => {
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  const routes = [...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    (match) => new URL(match[1]).pathname,
  );
  expect(routes).toEqual(expect.arrayContaining(["/", "/x1-academic", "/games", "/insights-innovation"]));
  expect(new Set(routes).size).toBe(routes.length);
  const assets = new Set<string>();
  for (const path of routes) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    const html = await response.text();
    expect(html, path).toContain("Content-Security-Policy");
    expect(html, path).toContain("/assets/");
    expect(html, path).not.toContain("/src/main.tsx");
    for (const match of html.matchAll(/(?:src|href)="(\/(?:fonts|art|assets)\/[^"]+)"/g))
      assets.add(match[1]);
  }
  for (const path of assets) {
    const file = await request.get(path);
    expect(file.status(), path).toBe(200);
    expect(file.headers()["content-type"], path).not.toContain("html");
  }
});

test("the homepage selects the matching art without fetching retired preloads", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator(".destination-art img")).toHaveCount(3);
  await page.waitForFunction(() =>
    [...document.querySelectorAll<HTMLImageElement>(".destination-art img")].every(
      (img) => img.complete && img.naturalWidth > 0,
    ),
  );
  const art = await page.evaluate(() =>
    performance
      .getEntriesByType("resource")
      .map((entry) => new URL(entry.name).pathname)
      .filter((path) => path.startsWith("/art/") && path.endsWith(".webp")),
  );
  expect(art.sort()).toEqual(
    ["academic", "games", "insights"].map((id) => "/art/gateway/" + id + "-small.webp"),
  );
});
