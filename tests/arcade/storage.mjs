// Use synthetic saves in disposable contexts on the local Pages fixture.
import { chromium, expect } from "@playwright/test";
const base = process.env.ARCADE_TEST_URL || "http://127.0.0.1:4174";
const b = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
  args: ["--disable-webgl", "--no-sandbox"],
});
const legacy = {
  rounds: 8,
  xp: 233,
  day: "2026-11-25",
  daily: 2,
  completedDays: 1,
  best: { "neon-racing": 93, "x1-super-adventure": 61 },
};
async function db(record) {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("x1-arcade-v1", 1);
    req.onerror = () => reject(req.error);
    req.onupgradeneeded = () => req.result.createObjectStore("player");
    req.onsuccess = () => {
      const transaction = req.result.transaction(
        "player",
        record ? "readwrite" : "readonly",
      );
      const store = transaction.objectStore("player");
      if (record) store.put(record, "local");
      const read = store.get("local");
      transaction.onabort = () => reject(transaction.error);
      transaction.oncomplete = () => {
        req.result.close();
        resolve(read.result);
      };
    };
  });
}
try {
  for (const mode of ["legacy", "damaged", "unavailable", "quota"]) {
    const p = await b.newPage();
    p.setDefaultTimeout(10000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(base + "/games/");
    await expect(p.locator(".pv-card")).toHaveCount(41);
    const save = mode === "damaged" ? { ...legacy, rounds: -1 } : legacy;
    await p.evaluate(db, save);
    if (mode === "unavailable")
      await p.addInitScript(() => {
        Object.defineProperty(window, "indexedDB", {
          get() {
            throw new DOMException("Unavailable", "SecurityError");
          },
        });
        Object.defineProperty(window, "localStorage", {
          get() {
            throw new DOMException("Unavailable", "SecurityError");
          },
        });
      });
    if (mode === "quota")
      await p.addInitScript(() => {
        const original = Storage.prototype.setItem;
        Storage.prototype.setItem = function (k, v) {
          if (k.startsWith("x1-arcade-"))
            throw new DOMException("Full", "QuotaExceededError");
          return original.call(this, k, v);
        };
      });
    if (mode === "legacy")
      await p.evaluate(() =>
        localStorage.setItem("x1-arcade-favorite:neon-velocity", "1"),
      );
    await p.goto(base + "/games/?shelf=My%20Library");
    const notice = p.getByText(/Storage unavailable or damaged/);
    if (mode === "legacy" || mode === "quota") {
      await expect(p.getByText(/233 XP.*8 rounds/)).toBeVisible();
      await expect(
        p.locator(".pv-card").filter({ hasText: "Neon Racing" }),
      ).toContainText("Best 93");
      const favorite = p.getByRole("button", {
        name: /favorites · Neon Racing/,
      });
      if (mode === "legacy")
        await expect(favorite).toHaveAttribute("aria-pressed", "true");
      else await favorite.click();
    }
    if (mode !== "legacy") await expect(notice).toBeVisible();
    if (mode !== "unavailable") expect(await p.evaluate(db)).toEqual(save);
    for (const [alias, title] of mode === "legacy"
      ? [
          ["neon-velocity", "Neon Racing"],
          ["x1-racing", "Neon Racing"],
          ["retro-car-racing", "Neon Racing"],
          ["x1-platform-adventure", "NOVA Skybound"],
          ["phantom-dash", "Skyline Runner"],
          ["neon-maze-escape", "Neon Maze"],
        ]
      : [["neon-velocity", "Neon Racing"]]) {
      await p.goto(base + "/games/?game=" + alias);
      await expect(p.getByRole("dialog")).toContainText(title);
      await p.getByRole("button", { name: "Start game", exact: true }).click();
      await expect(p.locator("canvas[data-ready=true]")).toBeVisible();
    }
    if (mode !== "unavailable") expect(await p.evaluate(db)).toEqual(save);
    expect(errors).toEqual([]);
    await p.close();
    console.log("PASS", mode, "save handling and launch");
  }
} finally {
  await b.close();
}
