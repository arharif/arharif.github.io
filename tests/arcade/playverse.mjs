// Run against the built Pages fixture. Pass a browser name, an output
// directory, then optionally 'local' for the hot-seat and shared modes.
import { chromium, webkit, firefox, expect } from "@playwright/test";
import fs from "node:fs";
const [engine, dir, mode] = process.argv.slice(2);
const base = process.env.ARCADE_TEST_URL || "http://127.0.0.1:4174";
const local = mode === "local";
const b = await { chromium, webkit, firefox }[engine].launch(
  engine === "chromium"
    ? {
        executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
        args: ["--no-sandbox", "--disable-webgl"],
      }
    : {},
);
const page = await b.newPage({
  viewport: { width: local ? 1100 : 390, height: 844 },
  hasTouch: true,
  reducedMotion: "reduce",
});
page.setDefaultTimeout(17000);
fs.mkdirSync(dir, { recursive: true });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.addInitScript(() => {
  const orig = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
    return kind.startsWith("webgl") ? null : orig.call(this, kind, ...args);
  };
});
const button = (name) =>
  page.getByRole("button", { name, exact: true }).first();
const result = [];
try {
  await page.goto(base + "/games/");
  await expect(page.locator(".pv-card")).toHaveCount(45);
  if (local) await button("Two players").tap();
  const games = await page.locator(".pv-card h3").allInnerTexts();
  console.log(engine, b.version(), games.length);
  for (const game of games.filter(
    (name) =>
      !process.env.GAME_FILTER ||
      new RegExp(process.env.GAME_FILTER).test(name),
  )) {
    const record = {
      engine,
      version: b.version(),
      game,
      mode: local ? "local" : "lightweight",
      passed: false,
    };
    errors.length = 0;
    try {
      await page.goto(base + "/games/");
      if (local) await button("Two players").tap();
      await button("Play " + game).tap();
      if (game === "World — AI Guardian Adventure") {
        await expect(page).toHaveURL(/world-tour/);
        await expect(page.locator("main")).toBeVisible();
        record.url = page.url().slice(base.length);
       } else if (["Orbit Defender", "Digital Maze", "Chrono Jump"].includes(game)) {
        const frame = page.frameLocator("iframe");
        await expect(page.locator("iframe")).toHaveAttribute("sandbox", "allow-scripts");
        await frame.getByRole("button", {name:"Start", exact:true}).tap();
        await expect(frame.locator("canvas")).toBeVisible();
        await frame.getByRole("button", {name:"Pause", exact:true}).tap();
        await frame.getByRole("button", {name:"Resume", exact:true}).tap();
        await button("Close game").tap();
        await expect(page.locator("iframe")).toHaveCount(0);
      } else {
        const dialog = page.getByRole("dialog");
        await expect(dialog).toHaveAccessibleName(game);
        const link = page.url();
        await page.reload();
        await expect(dialog).toHaveAccessibleName(game);
        record.url = link.slice(base.length);
        await button("Start game").tap();
        if (
          (await page.locator(".cw-board").count()) ||
          /world-tour/.test(page.url()) ||
          [
            "Cyber City Guardian",
            "Memory Matrix",
            "Network Architect",
            "Packet Courier",
            "Resilience Rescue",
            "Logic Chamber",
          ].includes(game)
        ) {
          await page.locator(".cw-flat button").first().waitFor();
          await button("Pause").tap();
          await button("Resume").tap();
          await page.locator(".cw-flat button").first().tap();
          await button("Restart").tap();
          if (await button("Restart mission").count())
            await button("Restart mission").tap();
        } else {
          const canvas = page.locator("canvas[data-ready=true]");
          await expect(canvas).toHaveAttribute("data-renderer", "lightweight");
          await expect(page.locator(".arcade-hud")).toBeVisible();
          await canvas.focus();
          await page.keyboard.down("d");
          if (local) await page.keyboard.down("ArrowLeft");
          await page.waitForTimeout(220);
          await page.keyboard.up("d");
          if (local) await page.keyboard.up("ArrowLeft");
          await page.locator(".arcade-actions button").last().tap();
          await button("Pause").tap();
          await expect(button("Resume game")).toBeVisible();
          const after = await page.locator(".arcade-hud").textContent();
          await page.waitForTimeout(140);
          await expect(page.locator(".arcade-hud")).toHaveText(after);
          await button("Resume game").tap();
          await button("Restart").tap();
          await button("Restart round").tap();
          await expect(canvas).toBeVisible();
          await page.waitForTimeout(120);
          record.hud = await page.locator(".arcade-hud").innerText();
          const pixels = await canvas.evaluate((el) => {
            const ctx = el.getContext("2d"),
              p = ctx.getImageData(0, 0, el.width, el.height);
            return new Set(new Uint32Array(p.data.buffer)).size;
          });
          if (pixels < 6) throw Error("Sparse canvas " + pixels);
          record.colours = pixels;
        }
        await page.screenshot({
          path: dir + "/" + game.replace(/ /g, "-") + ".jpg",
          quality: 78,
        });
        if (!local) {
          await page.setViewportSize({ width: 844, height: 390 });
          await page.waitForTimeout(100);
          if (
            await page.evaluate(
              () => document.documentElement.scrollWidth > innerWidth + 1,
            )
          )
            throw Error("Landscape overflow");
          await page.setViewportSize({ width: 390, height: 844 });
        }
        if (await dialog.count()) {
          await button("Exit game").tap();
          await expect(dialog).toHaveCount(0);
        } else {
          await page
            .getByRole("link", { name: "All games", exact: true })
            .first()
            .tap();
          await expect(page.locator(".pv-card")).toHaveCount(local ? 14 : 45);
        }
        if (
          await page.evaluate(
            () => document.documentElement.scrollWidth > innerWidth + 1,
          )
        )
          throw Error("Overflow");
      }
      if (errors.length) throw Error(errors.join(" "));
      record.passed = true;
    } catch (e) {
      await page.setViewportSize({ width: local ? 1100 : 390, height: 844 });
      record.error = e.message.slice(0, 320);
    }
    console.log(game, record.passed ? "OK" : record.error);
    result.push(record);
    fs.writeFileSync(dir + "/out.json", JSON.stringify(result, null, 2));
  }
} finally {
  await b.close();
}
if (result.some((r) => !r.passed)) process.exitCode = 1;
