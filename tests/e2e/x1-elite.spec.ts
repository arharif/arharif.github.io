import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
test("a published article renders its cover and a draft stays out of Insights", async ({ page }) => {
  await page.route("https://covers.example.test/editorial.webp", (route) => route.fulfill({
    status: 200,
    contentType: "image/webp",
    path: "public/art/practice/03.webp",
  }));
  await page.addInitScript(() => localStorage.setItem("arharif-local-content", JSON.stringify([
    { id: "public-cover-fixture", slug: "public-cover", title: "Cover fixture", status: "published", coverImageUrl: "https://covers.example.test/editorial.webp", contentType: "article", body: "Public content." },
    { id: "private-cover-fixture", slug: "private-cover", title: "Draft cover fixture", status: "draft" },
  ])));
  await page.goto("/insights-innovation");
  const cover = page.locator(".editorial-card img");
  await expect(cover).toHaveAttribute("src", "https://covers.example.test/editorial.webp");
  await expect.poll(() => cover.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(960);
  await expect(page.getByText("Draft cover fixture")).toHaveCount(0);
});

for (const width of [1440, 390]) {
  test(`the connected capability model and six-stage journey work at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/about-x1");
    await expect(page.getByRole("heading", { level: 1, name: "Cybersecurity Advisory" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Connected Cyber Capabilities" })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Research & publications|Professional profile|Practitioner case studies/i })).toHaveCount(0);
    const portrait = page.getByAltText("Professional portrait of Anass Rharif");
    await expect.poll(() => portrait.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(200);
    const risk = page.getByRole("button", { name: /Risk & Assurance/ });
    await risk.click();
    await expect(risk).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("#capability-detail")).toContainText("Risk & Assurance");
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("button", { name: /Security Architecture & Controls/ })).toHaveAttribute("aria-pressed", "true");
    const journey = page.getByRole("tablist", { name: "Cybersecurity advisory journey" });
    const tabs = journey.getByRole("tab");
    await expect(tabs).toHaveCount(6);
    await tabs.first().focus();
    for (let stage = 0; stage < 6; stage++) {
      await expect(tabs.nth(stage)).toHaveAttribute("aria-selected", "true");
      await expect(page.getByRole("tabpanel")).toContainText(`Stage ${stage + 1} of 6`);
      await expect(page.getByRole("tabpanel")).toContainText("Business objective");
      if (stage < 5) await page.keyboard.press("ArrowRight");
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}

test("a bookmarked article has a stable reading URL, correct metadata and a related article", async ({ page }) => {
  await page.addInitScript(() => {
    const base = { topicId: "fixture-category", status: "published", contentType: "article", tags: ["resilience"], authorName: "X1", body: "Editorial test content.", publishedAt: "2026-12-01T17:00:00Z" };
    localStorage.setItem("arharif-local-content", JSON.stringify([
      { ...base, id: "fixture-featured", slug: "feature-audit", title: "Featured editorial audit", featured: true },
      { ...base, id: "fixture-related", slug: "related-audit", title: "Related editorial audit" },
      { ...base, id: "fixture-draft", slug: "private-audit", title: "Private draft", status: "draft" },
    ]));
  });
  await page.goto("/insights-innovation");
  await page.getByRole("button", {name:"Bookmark Featured editorial audit"}).click();
  await page.getByRole("button", {name:"Bookmarks (1)",exact:true}).click();
  await expect(page.getByRole("heading", {name:"Bookmarked articles"})).toBeVisible();
  await expect(page.locator(".editorial-card")).toHaveCount(1);
  await page.getByRole("link", {name:/Featured editorial audit/}).click();
  await expect(page).toHaveURL(/\/insights-innovation\/read\/\?article=feature-audit$/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/read\/\?article=feature-audit$/);
  await expect(page.getByRole("heading", {name:"Featured editorial audit"})).toBeVisible();
  await expect(page.getByText("1 Dec 2026", {exact:true})).toBeVisible();
  await expect(page.locator(".article-related").getByRole("link", {name:"Related editorial audit"})).toBeVisible();
  await expect(page.getByText("Private draft", {exact:true})).toHaveCount(0);
  const response = await page.reload();
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("button", {name:"Remove bookmark for Featured editorial audit"})).toBeVisible();
});
