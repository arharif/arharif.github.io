// Start scripts/serve-pages.mjs separately to audit the current staged build.
import { chromium } from "playwright";
import Axe from "@axe-core/playwright";
import { themeModes } from "../src/lib/palettes.ts";
const root = "/x1-academic/";
const paths = [
  "/",
  root,
  "/insights-innovation/",
  "/login/",
  root + "course/itgc/",
  root + "?desk=labs&item=agent",
  ...[
    "learn",
    "plan",
    "scope",
    "assess",
    "evidence",
    "risks",
    "roadmap",
    "board",
  ].map(
    (desk) => root + "?standard=itgc&case=practice-v4&mode=demo&desk=" + desk,
  ),
];
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
});
try {
  for (const theme of themeModes) {
    const context = await browser.newContext({
      reducedMotion: "reduce",
      viewport: { width: Number(process.env.X1_AUDIT_WIDTH || 1312), height: 820 },
    });
    await context.addInitScript(
      (id) => localStorage.setItem("theme", id),
      theme,
    );
    const page = await context.newPage();
    for (const path of paths) {
      const response = await page.goto("http://127.0.0.1:4174" + path);
      if (!response.ok()) throw Error(path + " returned " + response.status());
      await page.locator("h1").first().waitFor();
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(270);
      const title = await page.locator("h1").first().textContent();
      if (
        !title ||
        title.includes("Unable to load") ||
        (await page.locator("html").getAttribute("data-palette")) !== theme
      )
        throw Error(theme + " failed on " + path);
      const { violations, incomplete } = await new Axe({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      if (violations.length || overflow > 0) process.exitCode = 1;
      console.log(
        JSON.stringify({
          width: page.viewportSize().width,
          theme,
          path,
          title,
          overflow,
          manualReview: incomplete.map((i) => i.id),
          violations: violations.map((i) => ({
            id: i.id,
            nodes: i.nodes.map((n) => [n.target, n.failureSummary]),
          })),
        }),
      );
    }
    await context.close();
  }
} finally {
  await browser.close();
}
