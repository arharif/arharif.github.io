import { test, expect, type Locator } from "@playwright/test";
import { stories } from "../../src/astra/campaign";
for (const mode of ["2d", "3d"])
  for (const width of [1440, 390])
    test(
      "Guardian " + mode + " " + width + " all 20 missions and replay",
      async ({ browser, browserName }) => {
        test.setTimeout(260000);
        test.skip(
          mode === "3d" && browserName !== "chromium",
          "Dedicated WebGL 2 runner",
        );
        const mobile = width < 500;
        const p = await browser.newPage({
          hasTouch: mobile,
          viewport: { width, height: 900 },
          reducedMotion: "reduce",
        });
        await p.addInitScript(
          (m) => localStorage.setItem("x1:scene:tour", m),
          mode,
        );
        await p.goto("/world-tour/");
        const click = (el: Locator) => (mobile ? el.tap() : el.click());
        const action = (name: string) =>
          click(p.getByRole("button", { name, exact: true }));
        const photo = async (label: string) => {
          if (process.env.ASTRA_EVIDENCE)
            await p.screenshot({
              path:
                process.env.ASTRA_EVIDENCE +
                "/guardian-" +
                mode +
                width +
                "-" +
                label +
                ".jpg",
              fullPage: true,
              quality: 70,
            });
        };
        await expect(
          p.getByText(mode === "3d" ? "3D ready" : "2D view"),
        ).toBeVisible();
        await photo("map");
        await action("Start adventure");
        for (const [i, r] of stories.entries()) {
          await expect(p.locator(".guardian h1")).toHaveText(r[0]);
          if (i === 0) {
            await p.keyboard.press("ArrowRight");
            await action("Pause");
            await action("Resume");
          }
          for (const j of [1, 3, 5]) {
            await action(r[j]);
            if (i === 0 && j === 1) {
              await p.reload();
              await expect(p.getByText("Evidence · 1/3")).toBeVisible();
            }
          }
          if (mode === "3d")
            await expect(p.getByText("3D ready")).toBeVisible();
          expect(
            await p.evaluate(() => document.documentElement.scrollWidth),
          ).toBeLessThanOrEqual(width);
          if (width === 1440 || i % 4 === 0) await photo(String(i + 1));
          await action(r[8]);
          await expect(p.getByText(/Try again\./)).toBeVisible();
          for (const j of [7, 9, 11]) await action(r[j]);
          await expect(p.getByText("Mission complete · 100 XP")).toBeVisible();
          await action(i === 19 ? "View achievements" : "Next mission");
        }
        await expect(p.getByText(/20 \/ 20 missions · 2000 XP/)).toBeVisible();
        await action("Replay adventure");
        for (const j of [1, 3, 5, 7, 9, 11]) await action(stories[0][j]);
        await expect(p.getByText(/20 \/ 20 missions · 2000 XP/)).toBeVisible();
        await p.close();
      },
    );
for (const route of [
  "/world-tour/",
])
  test("Graphics loss and retry " + route, async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "Dedicated WebGL 2 runner");
    await page.goto(route);
    await expect(page.getByText("3D ready")).toBeVisible();
    await page
      .locator(".volume-host canvas")
      .evaluate((el: HTMLCanvasElement) =>
        el
          .getContext("webgl2")!
          .getExtension("WEBGL_lose_context")!
          .loseContext(),
      );
    await expect(page.getByText(/Graphics context lost/)).toBeVisible();
    await page.getByText("Retry 3D").click();
    await expect(page.getByText("3D ready")).toBeVisible();
    for (let i = 0; i < 10; i++) {
      await page.getByText("Use 2D", { exact: true }).click();
      await expect(page.locator(".volume-host canvas")).toHaveCount(0);
      await page.getByText("Use 3D", { exact: true }).click();
      await expect(page.getByText("3D ready")).toBeVisible();
      await expect(page.locator(".volume-host canvas")).toHaveCount(1);
    }
  });

for(const id of ["oversight","threat-model"])test("Accessible simulation with graphics unavailable · "+id,async({page})=>{
  await page.addInitScript(()=>Object.defineProperty(HTMLCanvasElement.prototype,"getContext",{value:()=>null}))
  await page.goto("/x1-academic/?desk="+id)
  await expect(page).toHaveURL(new RegExp("desk=labs&item="+(id==="oversight"?"model":"agent")))
  const lab=page.locator(".challenge")
  await expect(lab.locator("canvas")).toHaveCount(0)
  await lab.getByRole("button",{name:"Validate step 1"}).press("Enter")
  await expect(lab.getByRole("status")).toContainText("Retry")
  await lab.getByRole("combobox").first().selectOption("1")
  await page.reload()
  await expect(lab.getByRole("combobox").first()).toHaveValue("1")
})
