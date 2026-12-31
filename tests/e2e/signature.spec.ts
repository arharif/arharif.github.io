import { test, expect } from "@playwright/test";
import { palettes } from "../../src/lib/palettes";
import { catalog } from "../../src/components/arcade/playverse";
test.use({ reducedMotion: "reduce" });
for (const width of [360, 390, 768, 1024, 1440, 1920]) {
  test(
    "Gateway keyboard, touch and catalogue " + width,
    async ({ browser }) => {
      test.setTimeout(70000);
      const page = await browser.newPage({
        viewport: { width, height: 900 },
        hasTouch: true,
        reducedMotion: "reduce",
      });
      await page.goto("/");
      const cards = page.locator(".destination");
      await expect(cards).toHaveCount(3);
      await expect(page.locator("h1")).toHaveText(
        "Clear Thinking for a connected world.",
      );
      await expect(cards.last()).toContainText(catalog.length + " games");
      await page
        .locator(".destination img")
        .evaluateAll((imgs) =>
          Promise.all(imgs.map((x) => (x as HTMLImageElement).decode())),
        );
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      if (process.env.ASTRA_EVIDENCE)
        await page.screenshot({
          path: process.env.ASTRA_EVIDENCE + "/gateway-" + width + ".jpg",
          fullPage: true,
        });
      for (const method of ["keys", "touch"])
        for (const [i, path] of [
          "/x1-academic",
          "/insights-innovation",
          "/games",
        ].entries()) {
          const link = cards.nth(i);
          if (method === "keys") {
            await link.focus();
            await link.press("Enter");
          } else await link.tap();
          await expect(page).toHaveURL(new RegExp(path + "/?$"));
          await expect(page.locator(".uni-transit")).toBeHidden();
          await page.goBack();
          await expect(cards).toHaveCount(3);
        }
      await page.close();
    },
  );
}
test("All palettes retain their native tone across OS changes and a single canvas", async ({
  page,
}) => {
  test.setTimeout(180000);
  await page.goto("/");
  const open = () => page.getByLabel("Open theme selector").click();

  for (const [id, [name]] of Object.entries(palettes)) {
    await open();
    await page
      .getByRole("menuitemradio", { name: "Activate " + name, exact: true })
      .click();
    await page.keyboard.press("Escape");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-palette", id);
    for (const colorScheme of ["dark", "light"] as const) {
      await page.emulateMedia({ colorScheme });
      await expect(page.locator("html")).toHaveAttribute(
        "data-tone",
        palettes[id as keyof typeof palettes][5],
      );
      for (const selector of [
        ".universe-shell",
        ".universe-shell>main",
        ".gateway",
        ".universe-shell>footer",
      ]) {
        await expect(page.locator(selector)).toHaveCSS(
          "background-image",
          "none",
        );
        await expect(page.locator(selector)).toHaveCSS(
          "background-color",
          "rgba(0, 0, 0, 0)",
        );
      }
      if (process.env.ASTRA_EVIDENCE)
        await page.screenshot({
          path:
            process.env.ASTRA_EVIDENCE + "/" + id + "-" + colorScheme + ".jpg",
          fullPage: true,
        });
    }
  }

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-tone", palettes["human-ai"][5]);
  await page.goto("/games");
  await expect(page.locator("html")).toHaveAttribute("data-arcade", "true");
});
test("History and Ideas have distinct addressable filters", async ({
  page,
}) => {
  await page.goto("/insights-innovation/?category=history");
  await expect(page.locator(".cosmic-filters button")).toHaveCount(9);
  await expect(
    page.getByRole("button", { name: "History", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByLabel("Search insights").fill("maps");
  await page.reload();
  await expect(page.getByLabel("Search insights")).toHaveValue("maps");
  await page.getByRole("button", { name: "Ideas", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "History", exact: true }),
  ).toHaveAttribute("aria-pressed", "false");
  await expect(
    page.getByRole("button", { name: "Ideas", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("Explore ideas", { exact: true })).toHaveCount(0);
});
for (const path of [
  "/world-tour/",
  "/x1-academic/?desk=threat-model",
  "/x1-academic/?desk=oversight",
]) {
  test(
    "Unavailable WebGL offers interactive recovery " + path,
    async ({ page }) => {
      await page.addInitScript(() => {
        const get = HTMLCanvasElement.prototype.getContext;
        Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
          value: function (type: string, ...args: unknown[]) {
            return type.startsWith("webgl")
              ? null
              : Reflect.apply(get, this, [type, ...args]);
          },
        });
      });
      await page.goto(path);
      if(path.includes("desk=")){
        await expect(page.locator(".challenge")).toBeVisible()
        await page.getByRole("button",{name:"Validate step 1"}).click()
        await expect(page.locator(".challenge [role=status]")).toContainText("Retry")
        return
      }
      await expect(page.getByText(/Progress retained in 2D/)).toBeVisible();
      await expect(page.locator(".scene-map.flat")).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Retry 3D" }),
      ).toBeEnabled();
    },
  );
}

test("All eleven lab cards lead to distinct activities and record last visit", async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.goto("/x1-academic/?desk=labs");
  const cards = page.locator(".lab-list a");
  await expect(cards).toHaveCount(11);
  const destinations = await cards.evaluateAll((nodes) =>
    nodes.map((n) => (n as HTMLAnchorElement).href),
  );
  expect(new Set(destinations).size).toBe(11);
  for (const [i, href] of destinations.entries()) {
    await cards.nth(i).click();
    await expect(page).toHaveURL(href);
    await expect(page.locator("h1").first()).toBeVisible();
    const u = new URL(href);
    await expect.poll(() => page.evaluate(() => localStorage.getItem("x1:last-lab"))).toBe(
      u.searchParams.get("item"),
    );
    await page.goto("/x1-academic/?desk=labs");
  }
});
