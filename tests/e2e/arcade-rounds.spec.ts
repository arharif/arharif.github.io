import { test, expect } from "@playwright/test";
import { activeGames } from "../../src/components/arcade/entertainment/catalogue";

test("the catalogue loads original covers, filters and persisted favorites", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/games");
  await expect(page.getByRole("heading", { level: 1, name: "World — AI Guardian Adventure" })).toBeVisible();
  await expect(page.locator(".arcade-game-card")).toHaveCount(42);
  await page.getByRole("button",{name:"Cyber",exact:true}).click()
  await expect(page.locator(".pv-card")).toHaveCount(6)
  await page.getByRole("button",{name:"All",exact:true}).click()
  for (const card of await page.locator(".pv-card img").all()) {
    await card.scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        card.evaluate(
          (img: HTMLImageElement) => img.complete && img.naturalWidth > 0,
        ),
      )
      .toBe(true);
  }
  await page.getByRole("button", { name: "Sports", exact: true }).click();
  await expect(page.locator(".arcade-game-card")).toHaveCount(7);
  await page.getByRole("searchbox", { name: "Search games" }).fill("bowling");
  const card = page.locator(".arcade-game-card");
  await expect(card).toHaveCount(1);
  await card.getByRole("button", { name: /Add to favorites/ }).click();
  await page.reload();
  await page.getByRole("button", { name: "Favorites", exact: true }).click();
  await expect(card).toHaveCount(1);
  await expect(card.getByRole("heading")).toHaveText("X1 Bowling");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
});

const inputs: Record<string, { key: string; stat: string; duration: number }> =
  {
    "x1-football": { key: "Space", stat: "Shot power", duration: 320 },
    "x1-super-adventure": { key: "w", stat: "Time", duration: 500 },
    "neon-racing": { key: "w", stat: "Speed", duration: 630 },
    "city-driver": { key: "w", stat: "Speed", duration: 490 },
    "x1-basketball": { key: "Space", stat: "Power (aim 65%)", duration: 410 },
    "grand-adventure": { key: "w", stat: "Time", duration: 1250 },
    "speed-kart": { key: "w", stat: "Speed", duration: 580 },
    "skyline-runner": { key: "Space", stat: "To helipad", duration: 490 },
    "space-explorer": { key: "Space", stat: "Speed", duration: 570 },
    "flight-simulator": { key: "Shift", stat: "Flaps", duration: 410 },
    "x1-tennis": { key: "w", stat: "Ball", duration: 1500 },
    "x1-chess": { key: "ArrowRight", stat: "Cursor", duration: 410 },
    "mountain-rider": { key: "Shift", stat: "Speed", duration: 590 },
    "lost-kingdom": { key: "w", stat: "Daylight", duration: 1250 },
    "battle-arena": { key: "Shift", stat: "Dash", duration: 420 },
    "neon-maze": { key: "Space", stat: "Hints used", duration: 420 },
    "ocean-explorer": { key: "Shift", stat: "Depth", duration: 570 },
    "x1-bowling": { key: "Space", stat: "Power", duration: 620 },
    "gravity-shift": { key: "ArrowLeft", stat: "Field", duration: 430 },
    "survival-island": { key: "Shift", stat: "Water", duration: 1280 },
    "x1-grand-casino": { key: "ArrowUp", stat: "Distance", duration: 650 },
    "moroccan-carta": { key: "ArrowRight", stat: "Selected", duration: 460 },
    "royal-blackjack": { key: "ArrowRight", stat: "Decision", duration: 550 },
    "poker-royale": { key: "ArrowRight", stat: "Decision", duration: 460 },
    "golden-roulette": { key: "ArrowRight", stat: "Pick", duration: 460 },
    "lucky-arcade": { key: "Space", stat: "Attempts", duration: 3800 },
    "billiards-pro": { key: "ArrowRight", stat: "Aim", duration: 460 },
    "air-hockey": { key: "ArrowUp", stat: "Mallet", duration: 460 },
    "crazy-golf": { key: "ArrowRight", stat: "Aim", duration: 460 },
    "monster-trucks": { key: "ArrowUp", stat: "Speed", duration: 580 },
    "midnight-service": { key: "Space", stat: "Station", duration: 500 },
    "scrap-carnival": { key: "Space", stat: "Polarity", duration: 500 },
    "lockdown-relay": { key: "Shift", stat: "Decoys", duration: 500 },
    "dead-air": { key: "Shift", stat: "Lantern", duration: 500 },
    "clockwork-courier": { key: "Shift", stat: "Bridge", duration: 500 },
  };

for (const game of activeGames) {
  test(
    game.title + " renders and handles its own controls, pause and restart",
    async ({ page, browserName }) => {
      test.skip(
        browserName !== "chromium",
        "Chromium is the WebGL rendering fixture",
      );
      test.setTimeout(60_000);
      if (activeGames.indexOf(game) % 2)
        await page.setViewportSize({ width: 390, height: 844 });
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      if (game.type === "Casino")
        await page.addInitScript(() => {
          let seed = 92371;
          Math.random = () =>
            (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
        });
      await page.goto("/games?game=" + game.key);
      const room = page.getByRole("dialog", { name: game.key==="x1-super-adventure"?"NOVA Skybound":game.key==="x1-grand-casino"?"X1 Classic Games Lounge":game.title, exact: true });
      await room
        .getByRole("button", { name: "Start game", exact: true })
        .click();
      const canvas = room.locator("canvas[data-ready=true]");
      await expect(canvas).toBeVisible({ timeout: 15000 });
      expect(
        await room.evaluate(
          (dialog) => dialog.scrollWidth <= dialog.clientWidth + 1,
        ),
      ).toBe(true);
      expect(
        await canvas.evaluate((element: HTMLCanvasElement) =>
          Boolean(element.getContext("webgl2")),
        ),
      ).toBe(true);
      const action = inputs[game.key];
      const stat = room
        .locator(".arcade-hud > div")
        .filter({ has: page.getByText(action.stat, { exact: true }) })
        .locator("dd");
      if(game.key==="royal-blackjack"){
        await expect(stat).not.toHaveText("Dealer draws")
        for(let deal=0;deal<4&&await stat.innerText()==="Next hand";deal++){
          await canvas.press("Space")
          await expect(stat).not.toHaveText("Next hand")
          await expect(stat).not.toHaveText("Dealer draws")
        }
      }
      const before = await stat.innerText();
      await canvas.focus();
      await page.keyboard.down(action.key);
      try {
        await expect(stat).not.toHaveText(before, {
          timeout: action.duration + 3200,
        });
      } finally {
        await page.keyboard.up(action.key);
      }
      await room.getByRole("button", { name: "Pause", exact: true }).click();
      await expect(room.getByRole("heading", { name: "Paused" })).toBeVisible();
      const stopped = await stat.innerText();
      await page.waitForTimeout(180);
      await expect(stat).toHaveText(stopped);
      await room
        .getByRole("button", { name: "Resume game", exact: true })
        .click();
      await room.getByRole("button", { name: "Restart", exact: true }).click();
      await room.getByText("Restart round",{exact:true}).click()
      await expect(canvas).toBeVisible({ timeout: 15000 });
      await room
        .getByRole("button", { name: "Exit game", exact: true })
        .click();
      await expect(room).toHaveCount(0);
      expect(errors).toEqual([]);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    },
  );
}

test("touch bowling releases a ball, records pins and supports fullscreen and quality changes", async ({
  page,
  browserName,
}) => {
  test.skip(
    browserName !== "chromium",
    "Chromium is the WebGL rendering fixture",
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/games?game=x1-bowling");
  const room = page.getByRole("dialog", { name: "X1 Bowling" });
  await room.getByRole("button", { name: "Start game" }).click();
  await room.getByLabel("Graphics").selectOption("performance");
  await expect(room.locator("canvas[data-ready=true]")).toBeVisible({
    timeout: 15000,
  });
  await room.getByRole("button", { name: "Fullscreen", exact: true }).click();
  await expect(
    room.getByRole("button", { name: "Exit fullscreen" }),
  ).toBeVisible();
  await room.getByRole("button", { name: "Exit fullscreen" }).click();
  const bowl = room.getByRole("button", { name: "Bowl", exact: true });
  await bowl.scrollIntoViewIfNeeded();
  const box = (await bowl.boundingBox())!;
  const touch = await page.context().newCDPSession(page);
  await touch.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }],
  });
  await expect(room.getByLabel("Game statistics")).not.toContainText("Power0%");
  await touch.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await expect(room.locator(".arcade-status")).toContainText(
    /Strike|Spare|\d+ pins/,
    { timeout: 13000 },
  );
});

test("chess accepts a legal move and rejects a repeated illegal selection", async ({
  page,
  browserName,
}) => {
  test.skip(
    browserName !== "chromium",
    "Chromium is the WebGL rendering fixture",
  );
  await page.goto("/games?game=x1-chess");
  await page.getByRole("button", { name: "Start game" }).click();
  await expect(page.locator("canvas[data-ready=true]")).toBeFocused({
    timeout: 15000,
  });
  for (const key of ["Space", "ArrowUp", "ArrowUp", "Space"]) {
    await page.keyboard.press(key);
    await page.waitForTimeout(120);
  }
  await expect(page.getByLabel("Game statistics")).toContainText("Moves2", {
    timeout: 10000,
  });
  await page.keyboard.press("Space");
  await expect(page.getByLabel("Game statistics")).toContainText("Moves2");
});

test("the Casino floor stamps and opens a playable blackjack table", async ({
  page,
  browserName,
}) => {
  test.skip(
    browserName !== "chromium",
    "Chromium is the WebGL rendering fixture",
  );
  await page.goto("/games");
  await page
    .getByRole("button", { name: "Play X1 Classic Games Lounge", exact: true })
    .first()
    .click();
  const lobby = page.getByRole("dialog", { name: "X1 Classic Games Lounge" });
  await lobby.getByRole("button", { name: "Start game" }).click();
  await expect(lobby.locator("canvas[data-ready=true]")).toBeFocused({
    timeout: 15000,
  });
  await page.keyboard.down("ArrowUp");
  try {
    await expect(lobby.locator(".arcade-status")).toContainText(
      "Space opens Royal Blackjack",
      { timeout: 9000 },
    );
  } finally {
    await page.keyboard.up("ArrowUp");
  }
  await page.keyboard.press("Shift");
  await expect(lobby.getByLabel("Game statistics")).toContainText(
    "Stamps1 / 3",
  );
  await page.keyboard.press("Space");
  const table = page.getByRole("dialog", { name: "Royal Blackjack" });
  await expect(
    table.getByText(/Points have no cash value/),
  ).toBeVisible();
  await table.getByRole("button", { name: "Start game" }).click();
  await expect(table.locator("canvas[data-ready=true]")).toBeVisible();
  await table.getByRole("button", { name: "Exit game" }).click();
  await expect(lobby).toBeVisible();
});

test("roulette settles every spin and records its series result", async ({
  page,
  browserName,
}) => {
  test.skip(
    browserName !== "chromium",
    "Chromium is the WebGL rendering fixture",
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/games?game=golden-roulette");
  const room = page.getByRole("dialog", { name: "Golden Roulette" });
  await room.getByRole("button", { name: "Start game" }).click();
  await expect(room.locator("canvas[data-ready=true]")).toBeFocused({
    timeout: 15000,
  });
  for (let spin = 1; spin <= 6; spin++) {
    await page.keyboard.press("Space");
    await expect(room.getByLabel("Game statistics")).toContainText(
      "Spins" + spin + " / 6",
      { timeout: 6500 },
    );
  }
  await expect(room.getByLabel("Round result")).toContainText(
    "fictional points",
  );
  await room.getByRole("button", { name: "Exit game" }).click();
  await expect(
    page.locator(".arcade-game-card").filter({ hasText: "Golden Roulette" }),
  ).toContainText("Best");
});

test("Hez Jouj switches to the discard rules and accepts a playable turn", async ({
  page,
  browserName,
}) => {
  test.skip(
    browserName !== "chromium",
    "Chromium is the WebGL rendering fixture",
  );
  await page.addInitScript(() => {
    let seed = 92371;
    Math.random = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  });
  await page.goto("/games?game=moroccan-carta");
  const room = page.getByRole("dialog", { name: "Moroccan Carta" });
  await room.getByLabel("Challenge").selectOption({ label: "Hez Jouj" });
  await room.getByRole("button", { name: "Start game" }).click();
  await expect(room.locator("canvas[data-ready=true]")).toBeFocused({
    timeout: 15000,
  });
  const stats = room.getByLabel("Game statistics");
  await expect(stats).toContainText("Cards left4");
  for (let turn = 0; turn < 5; turn++) {
    await page.keyboard.press("Space");
    await page.waitForTimeout(110);
    if ((await stats.innerText()).includes("Cards left\n3")) break;
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(110);
  }
  if ((await stats.innerText()).includes("Cards left\n4"))
    await page.keyboard.press("Shift");
  await expect(stats).not.toContainText("Cards left4", { timeout: 4000 });
});

test("unsupported WebGL gives a recovery message", async ({ page }) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      ...args: Parameters<typeof getContext>
    ) {
      return String(args[0]).startsWith("webgl")
        ? null
        : getContext.apply(this, args);
    } as typeof getContext;
  });
  await page.goto("/games?game=x1-football");
  await page.getByRole("button", { name: "Start game" }).click();
  await expect(page.locator("canvas[data-ready=true]")).toHaveAttribute("data-renderer","lightweight");
  await expect(page.getByRole("button", { name: /Retry 3D/ })).toBeVisible();
});

test("starting a game updates the recent list across reloads", async ({page, browserName}) => {
  test.skip(browserName !== "chromium", "Chromium is the WebGL rendering fixture");
  await page.goto("/games?game=x1-chess");
  await page.getByRole("button", {name:"Start game",exact:true}).click();
  await expect(page.locator("canvas[data-ready=true]")).toBeVisible();
  await page.getByRole("button", {name:"Exit game",exact:true}).click();
  await page.reload();
  await page.getByRole("button", {name:"Recently played",exact:true}).click();
  await expect(page.locator(".arcade-game-card")).toHaveCount(1);
  await expect(page.locator(".arcade-game-card h3")).toHaveText("X1 Chess");
});
