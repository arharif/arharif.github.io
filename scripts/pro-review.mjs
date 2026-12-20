import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
  args: ["--no-sandbox", "--disable-gpu"],
});
const page = await browser.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text().slice(0, 280));
});
const output = process.env.X1_REVIEW_DIR || "test-results/visual";
await mkdir(output, { recursive: true });
page.setDefaultTimeout(8000);
const screens = [
  "home",
  "frameworks",
  "learn",
  "scope",
  "assess",
  "register",
  "monitor",
  "maturity",
  "risks",
  "evidence",
  "plan",
  "implement",
  "labs",
  "network",
  "twins",
  "crisis",
  "live",
  "replay",
  "resources",
  "workspaces",
];
try {
  for (const width of (process.env.WIDTHS || "1440 768 390")
    .split(" ")
    .map(Number)) {
    await page.setViewportSize({
      width,
      height: width === 1440 ? 940 : width === 768 ? 1024 : 844,
    });
    await page.goto("http://127.0.0.1:4174/x1-academic/");
    await page.evaluate(() => localStorage.clear());
    for (const screen of screens) {
      if (!["live", "replay"].includes(screen))
        await page.goto(
          "http://127.0.0.1:4174/x1-academic/?desk=" +
            (screen === "register" ? "assess" : screen) +
            "&mode=demo",
        );
      if (screen === "register")
        await page.getByText("Expert register").click();
      if (screen === "live") await page.getByText("Start exercise").click();
      if (screen === "replay") {
        await page
          .getByLabel("Decision rationale")
          .fill("Preserve transfer uniqueness.");
        await page.getByText("Apply decision").click();
        await page.getByText("Confirm decision").click();
        await page.getByText("Review checkpoints").click();
      }
      await page.locator(".xpro main h1").waitFor();
      await page.evaluate(() => document.fonts.ready);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      console.log(
        width,
        screen,
        overflow,
        await page.locator("h1").first().innerText(),
      );
      if (overflow > 1)
        errors.push(width + " " + screen + " overflow " + overflow);
      await page.screenshot({
        path: output + "/" + width + "-" + screen + ".jpg",
        quality: 84,
      });
    }
  }
} catch (e) {
  errors.push(String(e));
  console.log((await page.locator("body").innerText()).slice(0, 500));
} finally {
  await browser.close();
}
console.log("Issues", JSON.stringify(errors));
if (errors.length) process.exitCode = 1;
