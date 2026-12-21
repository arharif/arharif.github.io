// Run against an isolated, built Pages fixture. All storage is in a fresh browser.
import { chromium, expect } from "@playwright/test";
import fs from "node:fs/promises";
const b = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
  args: ["--disable-webgl", "--no-sandbox"],
});
const base = process.env.ARCADE_TEST_URL || "http://127.0.0.1:4174";
try {
  const p = await b.newPage({
    hasTouch: true,
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const btn = (name) => p.getByRole("button", { name, exact: true });
  const cards = p.locator(".pv-card");
  const start = async (id) => {
    await p.goto(base + "/games/?game=" + id);
    await btn("Start game").click();
    await expect(p.locator("canvas[data-ready=true]")).toBeVisible({
      timeout: 15000,
    });
    await expect(p.locator("canvas[data-ready=true]")).toBeFocused();
  };
  await p.goto(base + "/games/");
  await expect(cards).toHaveCount(41);
  await p.getByLabel("Search games").fill("GüARDiAn");
  await btn("Cyber").click();
  await btn("Two players").click();
  await expect(cards).toHaveCount(1);
  await btn("Add to favorites · Cyber City Guardian").tap();
  await btn("Play Cyber City Guardian").tap();
  await btn("Start game").tap();
  const act = p.locator(".cw-inspection .cw-go");
  await expect(act).toHaveText(/Isolate/);
  await act.tap();
  await expect(act).toHaveText(/Restore/);
  const sites = p.locator(".cw-services button");
  await sites.nth(3).tap();
  await expect(act).toBeDisabled();
  await p.reload();
  await sites.nth(1).tap();
  await act.tap();
  await sites.nth(3).tap();
  await act.tap();
  await act.tap();
  await expect(p.getByText("Mission clear", { exact: true })).toBeVisible();
  await p.getByRole("link", { name: "All games", exact: true }).first().tap();
  await expect(cards).toHaveCount(1);
  await expect(
    btn("Remove from favorites · Cyber City Guardian"),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(cards).toContainText("Best");
  console.log(
    "PASS Search, filters, co-op role enforcement, mission reload, result and return",
  );
  await p.evaluate(() =>
    localStorage.setItem("unrelated-test-sentinel", "preserve"),
  );
  await btn("Arcade settings").click();
  await p.getByText("Keyboard controls", { exact: true }).click();
  await btn("P1 up · W").press("KeyT");
  await expect(btn("P1 up · T")).toBeVisible();
  const [download] = await Promise.all([
    p.waitForEvent("download"),
    btn("Export local data").click(),
  ]);
  const raw = await fs.readFile(await download.path());
  const data = JSON.parse(raw);
  expect(data.data["unrelated-test-sentinel"]).toBeUndefined();
  expect(data.progress.rounds).toBe(1);
  const upload = (buffer) =>
    p.locator("input[type=file]").setInputFiles({
      name: "data.json",
      mimeType: "application/json",
      buffer,
    });
  for (const invalid of [
    Buffer.from("[]"),
    Buffer.alloc(131073),
    Buffer.from(
      JSON.stringify({ ...data, data: { "unrelated-test-sentinel": "bad" } }),
    ),
    Buffer.from(
      JSON.stringify({ ...data, progress: { ...data.progress, rounds: -1 } }),
    ),
  ]) {
    await upload(invalid);
    await expect(p.getByText(/Invalid or unsupported/)).toBeVisible();
    await expect(btn("Confirm replacement")).toHaveCount(0);
  }
  await btn("Reset Arcade").tap();
  await btn("Confirm replacement").tap();
  await expect(btn("Add to favorites · Cyber City Guardian")).toBeVisible({
    timeout: 15000,
  });
  await btn("Arcade settings").click();
  await upload(raw);
  await btn("Confirm replacement").click();
  await expect(btn("Remove from favorites · Cyber City Guardian")).toBeVisible({
    timeout: 15000,
  });
  await expect(cards).toContainText("Best");
  expect(
    await p.evaluate(() => localStorage.getItem("unrelated-test-sentinel")),
  ).toBe("preserve");
  console.log(
    "PASS Remapping, backup, malformed and oversized import rejection, reset, restore and storage isolation",
  );
  await p.addInitScript(() => {
    window.testPads = [
      {
        connected: true,
        index: 0,
        mapping: "standard",
        axes: [0, -1],
        buttons: [],
      },
    ];
    Object.defineProperty(navigator, "getGamepads", {
      value: () => window.testPads,
    });
  });
  await start("neon-racing");
  await btn("Join pad").tap();
  await expect(p.locator(".arcade-hud")).toContainText(/Speed[1-9]/);
  await p.evaluate(() => {
    window.testPads = [];
  });
  await expect(btn("Resume game")).toBeVisible();
  await expect(p.getByText(/Controller disconnected/)).toBeVisible();
  await btn("Resume game").click();
  await expect(p.locator("canvas[data-ready=true]")).toBeFocused();
  console.log(
    "PASS Synthetic standard pad, accelerator, disconnect pauses and keyboard resumes",
  );
  await start("moroccan-carta&players=2");
  const hud = p.locator(".arcade-hud");
  await expect(hud).toContainText("Private hand");
  const before = await hud.textContent();
  await p.keyboard.press("Space");
  await expect(hud).not.toContainText("Private hand");
  await p.keyboard.press("Space");
  await expect(hud).toContainText("Private hand");
  await expect(hud).not.toHaveText(before);
  console.log("PASS Ronda private hand handoff");
  await start("gravity-shift");
  await p.keyboard.press("ArrowRight");
  await expect(hud).toContainText("Undo1");
  await btn("Undo last move").click();
  await expect(hud).toContainText("History · 0");
  await start("golden-roulette");
  await p.keyboard.press("Shift");
  await expect(p.locator(".arcade-status")).toContainText(
    "370 independent trials",
  );
  await expect(hud).toContainText("Spins0 / 6");
  for (const players of [1, 2]) {
    for (const [id, label, value, stat] of [
      ["x1-football", "Match length", "180", "180 s"],
      ["x1-basketball", "Match format", "cup", "Race to 5"],
      ["x1-basketball", "Match format", "points", "Target5"],
      ["x1-basketball", "Match format", "clock", "90 s"],
    ]) {
      await p.goto(base + "/games/?game=" + id + "&players=" + players);
      await p.getByLabel(label).selectOption(value);
      await btn("Start game").tap();
      await expect(hud).toContainText(stat);
      await expect(hud).toContainText(
        players === 2 ? "P2" : id === "x1-football" ? "Score" : "CPU",
      );
      await btn("Restart").tap();
      await btn("Restart round").tap();
      await expect(hud).toContainText(stat);
    }
  }
  console.log(
    "PASS Solo and local football and basketball formats survive restart",
  );
  expect(errors).toEqual([]);
  console.log("PASS Undo and probability experiment");
} finally {
  await b.close();
}
