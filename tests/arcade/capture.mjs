// Headless lab samples only. On the primary device, run with the real GPU.
import { chromium } from "@playwright/test";
import fs from "node:fs";
const [dir, mode = "lite", duration = "60", ...targets] = process.argv.slice(2);
const base = process.env.ARCADE_TEST_URL || "http://127.0.0.1:4174";
const webgl = mode === "3d";
const b = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
  args: [webgl ? "--enable-unsafe-swiftshader" : "--disable-webgl"],
});
fs.mkdirSync(dir, { recursive: true });
try {
  const p = await b.newPage({
    viewport: webgl
      ? { width: 1420, height: 1040 }
      : { width: 390, height: 844 },
    hasTouch: true,
  });
  p.setDefaultTimeout(30000);
  p.on("pageerror", (e) => console.log("error", e.message));
  for (const id of targets) {
    await p.goto(base + "/games/?game=" + id);
    await p.getByRole("button", { name: "Start game", exact: true }).click();
    const scene = p.locator(
      id === "cyber-city-guardian"
        ? webgl
          ? ".cw-board canvas"
          : ".cw-flat"
        : "canvas[data-ready=true]",
    );
    await scene.waitFor();
    await p.waitForTimeout(800);
    const renderer =
      (await scene.getAttribute("data-renderer")) ?? (webgl ? "3d" : "board");
    await p.screenshot({ path: dir + "/" + id + ".jpg", quality: 86 });
    const result = await p.evaluate(
      (seconds) =>
        new Promise((resolve) => {
          const start = performance.now(),
            times = [];
          let last = start;
          const next = (t) => {
            if (t > last) times.push(t - last);
            last = t;
            if (t - start < seconds * 1000) requestAnimationFrame(next);
            else {
              times.sort((a, b) => a - b);
              const m = (v) => Math.round(v * 100) / 100;
              resolve({
                frames: times.length,
                seconds: m((t - start) / 1000),
                rate: m((times.length * 1000) / (t - start)),
                p95ms: m(times[Math.ceil(0.95 * times.length) - 1]),
                finished: !!document.querySelector(
                  '[aria-label="Round result"]',
                ),
              });
            }
          };
          requestAnimationFrame(next);
        }),
      Number(duration),
    );
    console.log(JSON.stringify({ id, renderer, ...result }));
  }
} finally {
  await b.close();
}
