import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import fs from "node:fs";
import { existsSync } from "node:fs";
const [label = "local", port = "4174"] = process.argv.slice(2);
if (!/^[a-z0-9-]+$/i.test(label) || !/^[0-9]+$/.test(port))
  throw Error("Use an alphanumeric label and numeric port");
const browser = await chromium.launch({
  executablePath:
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ||
    (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const results = [];
const dir = "test-results/" + label;
fs.mkdirSync(dir, { recursive: true });
for (const width of [1440, 390, 820])
  for (const [name, path] of [
    ["home", "/"],
    ["academy", "/x1-academic"],
    ["arcade", "/games"],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height: width === 1440 ? 900 : width === 390 ? 844 : 1024 },
      hasTouch: width !== 1440,
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    let errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(() => {
      window.metrics = { cls: 0, lcp: null, events: [] };
      for (const type of ["largest-contentful-paint", "layout-shift", "event"]) {
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (type === "largest-contentful-paint") metrics.lcp = entry.startTime;
            if (type === "layout-shift" && !entry.hadRecentInput) metrics.cls += entry.value;
            if (type === "event" && entry.interactionId) metrics.events.push(entry.duration);
          }
        }).observe({ type, buffered: true, durationThreshold: 16 });
      }
    });
    const res = await page.goto("http://127.0.0.1:" + port + path);
    await page.locator("h1").first().waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(900);
    await page.screenshot({ path: dir + "/" + name + "-" + width + ".jpg", quality: 92 });
    const data = await page.evaluate(() => ({
      ...metrics,
      overflow: document.documentElement.scrollWidth - innerWidth,
      bytes: performance.getEntriesByType("resource").reduce((n, e) => n + e.transferSize, 0),
    }));
    const checks = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    await page.getByLabel("Search website", { exact: true }).first().click({ timeout: 3000 });
    await page.waitForTimeout(400);
    const sample = await page.evaluate(() => metrics.events);
    results.push({
      name,
      width,
      status: res.status(),
      ...data,
      sample,
      errors,
      violations: checks.violations.map((v) => [
        v.id,
        v.nodes.length,
        v.nodes.slice(0, 2).map((n) => n.target),
      ]),
    });
    fs.writeFileSync(dir + "/metrics.json", JSON.stringify(results, null, 2));
    console.log(results.at(-1));
    await context.close();
  }
await browser.close();
