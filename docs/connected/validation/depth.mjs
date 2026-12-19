// Build the app and run node scripts/serve-pages.mjs from the repository root first.
import { chromium } from "@playwright/test";
import { network, rotate, flip, services, cityStatus, cities } from "../../../src/experiences/puzzles.ts";
import { incidents, outcome } from "../../../src/experiences/industry.ts";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
  args: ["--no-sandbox", "--disable-webgl"],
});
try {
  const page = await b.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const goto = async (s) => page.goto("http://127.0.0.1:4174/" + s);
  const tiles = page.locator(".xp-board button");
  page.setDefaultTimeout(10000);
  const press = (i) => tiles.nth(i).tap();
  for (const id of [0, 3, 2, 1]) {
    await goto("arcade-trials/?id=" + id);
    assert.equal(await page.evaluate(() => !!document.createElement("canvas").getContext("webgl2")), false);
    await page.locator(".xp-round").waitFor();
    for (let stage = 0; stage < 3; stage++) {
      const n = 3 + stage;
      if (stage > 0) await page.getByText("Next stage →").tap();
      await page
        .getByText(new RegExp("Stage 0" + (stage + 1)))
        .first()
        .waitFor();
      if (id === 0) {
        const labels = await tiles.evaluateAll((all) => all.map((b) => b.getAttribute("aria-label")));
        for (const [i, target] of network(n).entries()) {
          let mask = ["north", "east", "south", "west"].reduce(
            (m, d, k) => (labels[i].includes(d) ? m | (1 << k) : m),
            0,
          );
          for (let j = 0; j < 3 && mask !== target; j++) {
            await press(i);
            mask = rotate(mask);
          }
        }
      }
      if (id === 1) {
        const initial = await tiles.evaluateAll((all) => all.map((b) => Number(b.textContent === "◆")));
        for (let first = 0; first < 2 ** n; first++) {
          let board = initial;
          const steps = [];
          for (let i = 0; i < n * n; i++)
            if (i < n ? first & (1 << i) : !board[i - n]) {
              board = flip(board, i, n);
              steps.push(i);
            }
          if (board.every(Boolean)) {
            for (const i of steps) {
              if (await tiles.nth(i).isEnabled()) await press(i);
            }
            break;
          }
        }
      }
      if (id === 2) {
        const city = cities[stage];
        for (let k = 0; k < 32; k++) {
          const amounts = city.cost.map((v, i) => ((k >> i) & 1 ? v : 0));
          const r = cityStatus(amounts, stage);
          if (r.left >= 0 && r.score >= city.goal) {
            for (const [i, value] of amounts.entries())
              for (let j = 0; j < value; j++) await page.getByLabel("Assign to " + services[i]).tap();
            break;
          }
        }
      }
      if (id === 3) {
        const nums = await tiles.allTextContents();
        await page.getByText("Hide pattern and begin").tap();
        for (let i = 0; i < 4 + stage * 2; i++) await press(nums.indexOf(String(i + 1)));
      }
      await page.getByText(/Stage complete/).waitFor();
      console.log(await page.getByText(/Stage complete/).textContent());
    }
  }
  await goto("world-tour/");
  await page.getByText(/5 \/ 5 worlds cleared/).waitFor();
  for (let i = 0; i < 5; i++) {
    await page.locator(".xp-tree button").nth(i).tap();
    const dest = await page.locator(".xp-tour .xp-link").nth(1).getAttribute("href");
    console.log(await page.locator(".xp-tour section h2").textContent(), dest);
  }
  for (let i = 0; i < 8; i++) {
    await goto("crisis-room/?id=" + i);
    const choices = [i % 3, (i + 1) % 3, (i + 2) % 3];
    for (const a of choices) await page.locator(".xp-panel button").nth(a).tap();
    await page.getByText("Performance debrief").waitFor();
    const actual = await page.locator(".xp-panel progress").evaluateAll((all) => all.map((e) => e.value));
    assert.deepEqual(actual, outcome(i, choices).scores);
    console.log(incidents[i][2], actual.join("/"));
    await page.getByText("Replay scenario").tap();
    await page.getByText(/Decision 1 \/ 3/).waitFor();
  }
  const isolated = await b.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  await isolated.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw Error("disabled");
      },
    });
  });
  await isolated.goto("http://127.0.0.1:4174/evidence-passport/");
  await isolated.getByText("Fill fictional example").click();
  await isolated.getByText("Save record").click();
  await isolated.getByText(/Storage unavailable/).waitFor();
  console.log("Denied storage handled");
  assert.deepEqual(errors, []);
  console.log("All checks passed.");
} finally {
  await b.close();
}
