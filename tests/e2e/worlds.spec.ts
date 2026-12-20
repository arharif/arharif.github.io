import { test, expect } from "@playwright/test";
const solutions = [
  [1, 1, 3, 3],
  [0, 0, 0, 2, 3, 3, 4, 6, 7, 7, 8, 8, 8],
  [2, 0, 1, 0],
  [2, 3, 0, 3],
  [0, 3, 4, 1, 6, 1, 2, 3, 4, 6, 5, 4, 3, 1, 6],
  [6, 5, 5, 1, 5],
];
for (const [g, name] of [
  "guardian",
  "architect",
  "courier",
  "logic",
  "rescue",
  "memory",
].entries()) {
  test(
    "Cyber Worlds · " +
      name +
      " · touch win, keyboard loss, pause, resume and restart",
    async ({ browser }) => {
      test.setTimeout(60000);
      const p = await browser.newPage({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        reducedMotion: "reduce",
      });
      await p.addInitScript(() => {
        const original = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = new Proxy(original, {
          apply(t, c, args) {
            return args[0] === "webgl2" ? null : Reflect.apply(t, c, args);
          },
        });
      });
      await p.goto("/world-tour/?mission=" + name);
      const tiles = p.locator(".cw-flat button");
      await tiles.first().waitFor();
      expect(
        await p.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(390);
      const action = (n: number) =>
        n === [6, 9, 3, 3, 6, 6][g]
          ? p.locator(".cw-side .cw-go")
          : tiles.nth(n);
      const btn = (text: string) =>
        p.getByRole("button", { name: text, exact: true });
      await action(solutions[g][0]).tap();
      const info = await p.locator(".cw-info").innerText();
      await btn("Pause").tap();
      await btn("Resume").tap();
      await p.reload();
      await tiles.first().waitFor();
      expect(await p.locator(".cw-info").innerText()).toBe(info);
      await btn("Restart").tap();
      await btn("Restart mission").tap();
      for (const n of solutions[g]) await action(n).tap();
      await expect(p.getByText("Mission clear", { exact: true })).toBeVisible();
      await btn("Restart").press("Enter");
      for (let i = 0; i < [6, 19, 2, 3, 1, 4][g]; i++)
        await action([0, 4, 2, 3, 6, i ? 0 : 6][g]).press("Enter");
      await expect(
        p.getByText("Mission failed", { exact: true }),
      ).toBeVisible();
      await btn("Replay").press("Enter");
      await expect(btn("Pause")).toBeVisible();
      await p.close();
    },
  );
}
