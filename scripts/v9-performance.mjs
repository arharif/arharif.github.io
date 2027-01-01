import { chromium } from "playwright";
import { spawn } from "node:child_process";
const remote = process.argv.includes("--production");
const origin = remote ? "https://arharif.github.io" : "http://127.0.0.1:4174";
const server = remote
  ? null
  : spawn(process.execPath, ["scripts/serve-pages.mjs"]);
const browser = await chromium.launch({
  proxy:
    remote && process.env.HTTPS_PROXY
      ? { server: process.env.HTTPS_PROXY }
      : undefined,
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
  args: ["--no-sandbox"],
});
try {
  for (const width of [390, 1440]) {
    for (const path of [
      "/",
      "/x1-academic/",
      "/insights-innovation/",
      "/games/",
    ]) {
      const page = await browser.newPage({
        viewport: { width, height: 880 },
        hasTouch: width === 390,
      });
      await page.addInitScript(() => {
        const m = (window.measurements = {
          lcp: null,
          cls: 0,
          events: [],
          inputs: 0,
        });
        let start = 0,
          prior = 0,
          total = 0;
        for (const type of [
          "largest-contentful-paint",
          "layout-shift",
          "event",
        ]) {
          new PerformanceObserver((list) => {
            for (const e of list.getEntries()) {
              if (type === "largest-contentful-paint") m.lcp = e.startTime;
              if (type === "layout-shift" && !e.hadRecentInput) {
                if (e.startTime - prior > 1000 || e.startTime - start > 5000) {
                  start = e.startTime;
                  total = 0;
                }
                total += e.value;
                prior = e.startTime;
                m.cls = Math.max(m.cls, total);
              }
              if (type === "event" && e.interactionId)
                m.events.push(e.duration);
            }
          }).observe({
            type,
            buffered: true,
            ...(type === "event" ? { durationThreshold: 16 } : {}),
          });
        }
        window.addEventListener("click", () => m.inputs++, true);
      });
      const response = await page.goto(origin + path);
      if (!response.ok()) throw Error("Unexpected status " + response.status());
      const control = page.getByLabel(
        path === "/games/" ? "Arcade settings" : "Open theme selector",
        { exact: true },
      );
      await control.waitFor({ timeout: 15000 });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(1100);
      for (let i = 0; i < 4; i++) {
        if (width === 390) await control.tap();
        else await control.click();
        await page.waitForTimeout(250);
      }
      const { lcp, cls, events, inputs } = await page.evaluate(
        () => window.measurements,
      );
      console.log(
        JSON.stringify({
          origin,
          path,
          width,
          inputs,
          ttfbMs: await page.evaluate(() =>
            Math.round(
              performance.getEntriesByType("navigation")[0].responseStart,
            ),
          ),
          lcpMs: lcp === null ? null : Math.round(lcp),
          cls: +cls.toFixed(4),
          slowestInteractionMs: events.length
            ? Math.max(...events)
            : "no entry ≥16ms",
        }),
      );
      await page.close();
    }
  }
} finally {
  await browser.close();
  server?.kill();
}
