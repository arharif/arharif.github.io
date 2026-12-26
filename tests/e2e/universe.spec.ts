import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { palettes, legacyThemes, chaosKey } from "../../src/lib/palettes";

async function palette(page: Page, name: string) {
  await page.getByRole("button", { name: "Open theme selector" }).click();
  await expect(page.getByRole("menuitemradio", {name:/^Activate /})).toHaveCount(Object.keys(palettes).length);
  await page
    .getByRole("menuitemradio", { name: "Activate " + name, exact: true })
    .click();
}
const coreTokens = (page: Page) => page.evaluate(() => {
  const style = getComputedStyle(document.documentElement);
  return ["--x1-bg", "--x1-surface", "--x1-text", "--x1-accent", "--x1-text-muted"].map(key => style.getPropertyValue(key).trim());
});
for (const [id, [name, bg, surface, ink, accent, , muted]] of Object.entries(palettes)) {
  test(name + " persists and reaches shared surfaces", async ({ page }) => {
    await page.goto("/");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await palette(page, name);
    const expected = await coreTokens(page);
    if (id !== "chromatic-chaos") expect(expected).toEqual([bg, surface, ink, accent, muted]);
    await page.reload();
    test.setTimeout(90000);
    for (const path of [
      "/",
      "/about-x1",
      "/professional",
      "/personal",
      "/submitting",
      "/insights-innovation",
      "/x1-academic?classic=1",
    ]) {
      if (path !== "/") await page.goto(path);
      await expect(page.locator("h1").first()).toBeVisible();
      expect(await coreTokens(page)).toEqual(expected);
      if (["/about-x1", "/professional", "/personal"].includes(path)) {
        const audit = await new AxeBuilder({ page })
          .withRules(["color-contrast"])
          .analyze();
        expect(
          audit.violations.map((v) => v.nodes.map((n) => n.target)),
          name + " " + path,
        ).toEqual([]);
      }
      if (path === "/x1-academic?classic=1")
        await expect(page.locator(".xc")).toHaveAttribute("data-theme", id);
    }
    await page.getByLabel("Open X1 assistant").click();
    await expect(page.getByRole("dialog")).toBeVisible();
    expect(
      await page
        .getByRole("dialog")
        .evaluate((el) =>
          getComputedStyle(el).getPropertyValue("--x1-surface").trim(),
        ),
    ).toBe(expected[1]);
  });
}
test("legacy and invalid values migrate before the app mounts", async ({
  page,
}) => {
  await page.goto("/");
  for (const [old, id] of Object.entries({
    ...legacyThemes,
    constructor: "mature-white",
    unknown: "mature-white",
  })) {
    await page.evaluate((key) => localStorage.setItem("theme", key), old);
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-palette", id);
    expect(await page.evaluate(() => localStorage.getItem("theme"))).toBe(id);
  }
});
for (const width of [1440, 768, 390]) {
  test(`all 16 swatches fit and activate at ${width}px`, async ({ page }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/login");
    const trigger = page.getByRole("button", { name: "Open theme selector" });
    const menu = page.getByRole("menu", { name: "Theme options" });
    for (const [id, [name]] of Object.entries(palettes)) {
      await trigger.click();
      await expect(menu.getByRole("menuitemradio", {name:/^Activate /})).toHaveCount(16);
      await expect(menu.locator(".appearance").getByRole("menuitemradio")).toHaveText(["System","Light","Dark","Native"]);
      const box = (await menu.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
      await menu.getByRole("menuitemradio", { name: "Activate " + name, exact: true }).click();
      await expect(page.locator("html")).toHaveAttribute("data-palette", id);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
    await expect(menu.getByRole("menuitemradio", { checked: true, name:/^Activate / })).toHaveAccessibleName("Activate Chromatic Chaos");
    const audit = await new AxeBuilder({ page }).include(".palette-picker").withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    expect(audit.violations.map(item => item.id)).toEqual([]);
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
  });
}

test("Chromatic Chaos regenerates on demand, persists, and keeps all hues readable", async ({ page }) => {
  await page.goto("/");
  await palette(page, "Chromatic Chaos");
  const initial = await page.evaluate(key => localStorage.getItem(key), chaosKey);
  await page.getByRole("menuitemradio", { name: "Activate Chromatic Chaos" }).click();
  const changed = await page.evaluate(key => localStorage.getItem(key), chaosKey);
  expect(changed).not.toBe(initial);
  const styled = await coreTokens(page);
  await page.reload();
  expect(await coreTokens(page)).toEqual(styled);
  await palette(page, "Ocean Breeze");
  await palette(page, "Chromatic Chaos");
  expect(await coreTokens(page)).toEqual(styled);
  const contrast = await page.evaluate(() => {
    const root = document.documentElement;
    const probe = document.createElement("span");
    root.append(probe);
    function luminance(token: string) {
      probe.style.color = `var(${token})`;
      const channels = getComputedStyle(probe).color.match(/\d+(?:\.\d+)?/g)!.slice(0, 3)
        .map(value => Number(value) / 255)
        .map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4);
      return .2126 * channels[0] + .7152 * channels[1] + .0722 * channels[2];
    }
    let minimum = Infinity;
    for (let hue = 0; hue < 360; hue++) {
      root.style.setProperty("--x1-chaos-hue", String(hue));
      const background = Math.max(luminance("--x1-bg"), luminance("--x1-surface"));
      const text = Math.min(...["--x1-text", "--x1-text-muted", "--x1-accent", "--x1-comparison"].map(luminance));
      minimum = Math.min(minimum, (text + .05) / (background + .05));
    }
    probe.remove();
    return minimum;
  });
  expect(contrast).toBeGreaterThanOrEqual(4.5);
  await page.keyboard.press("Escape");
  await page.goto("/games");
  const fixedArcade = await coreTokens(page);
  const other = await page.context().newPage();
  await other.goto("/");
  await palette(other, "Imperial Forest");
  await expect(page.locator("html")).toHaveAttribute("data-palette", "imperial-forest");
  expect(await coreTokens(page)).toEqual(fixedArcade);
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-palette", "imperial-forest");
  expect(await coreTokens(page)).not.toEqual(fixedArcade);
});
for (const [name] of Object.values(palettes)) {
  test(name + " cinematic round trip and browser history", async ({ page }) => {
    await page.goto("/");
    await palette(page, name);
    await page.locator(".dest-games").click();
    await expect(page.locator(".uni-transit")).toHaveAttribute(
      "data-to",
      "arcade",
    );
    const skip = page.getByRole("button",{name:"Skip journey"});
    await expect(skip).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(skip).toHaveCount(0);
    await expect(
      page.getByRole("heading", { name: "All games" }),
    ).toBeVisible();
    await expect(page.getByLabel("Open theme selector")).toHaveCount(0);
    expect(
      await page.evaluate(() =>
        getComputedStyle(document.documentElement)
          .getPropertyValue("--x1-bg")
          .trim(),
      ),
    ).toBe("#0c0922");
    const colours = () => page.evaluate(() => {
      const root = getComputedStyle(document.documentElement);
      const arcade = getComputedStyle(document.querySelector(".x1-arcade")!);
      return [root.colorScheme, arcade.color, arcade.getPropertyValue("--arcade-accent").trim()];
    });
    const initialNeon = await colours();
    expect(initialNeon).toEqual(["dark", "rgb(246, 247, 251)", "#ffc16c"]);
    await page.reload();
    await expect(page.locator(".x1-arcade")).toBeVisible();
    expect(await colours()).toEqual(initialNeon);
    // Capture brief effects at insertion so an assertion can survive a busy renderer.
    await page.evaluate(() => {
      new MutationObserver(() => {
        const transition = document.querySelector<HTMLElement>(".uni-transit:not(.cinema)");
        if (transition) document.body.dataset.testTransition = transition.dataset.from + ":" + transition.dataset.to;
      }).observe(document.body, { childList: true, subtree: true });
    });
    await page.getByRole("link", { name: "X1 Insights", exact: true }).click();
    await expect(page.locator("body")).toHaveAttribute("data-test-transition", "arcade:insights");
    await expect(page.getByLabel("Open theme selector")).toHaveAttribute(
      "title",
      name,
    );
    await page.getByRole("link", { name: "X1 Academic", exact: true }).click();
    await expect(page.locator("body")).toHaveAttribute("data-test-transition", "insights:academic");
    await expect(page.locator(".xpro")).toBeVisible();
    await page.getByRole("link", { name: "X1 Arcade", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Find your next adventure.", exact: true }),
    ).toBeVisible();
    await page.goBack();
    await expect(page.locator(".xpro")).toBeVisible();
    await page.goForward();
    await expect(page.locator(".x1-arcade")).toBeVisible();
  });
}
test("gateway destinations, keyboard palette and reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator(".footer-brand")).toHaveText("arharif © " + Math.max(2027,new Date().getFullYear()));
  await expect(page.getByText("Created by Anass Rharif.", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Practical tools for cybersecurity and governance, essays from X1 Insights, and original games.", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("navigation", { name: "X1 universes" }).getByRole("link")).toHaveCount(3);
  await page.getByLabel("Open theme selector").focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Open theme selector")).toHaveAttribute(
    "title",
    "Chromatic Chaos",
  );
  await page.keyboard.press("Escape");
  for (const [card, path] of [
    [".dest-insights", "/insights-innovation"],
    [".dest-academic", "/x1-academic"],
  ]) {
    await page.locator(card).focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(new RegExp(path + "$"));
    await expect(page.locator(".uni-transit")).toBeHidden();
    await page.goBack();
  }
});
test("editorial stories fit a compact grid from mobile to desktop", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/insights-innovation");
  const lead = page.locator(".editorial-lead");
  const grid = page.locator(".editorial-grid");
  await expect(lead).toBeVisible();
  for (const [width, columns] of [[1440, 3], [900, 2], [700, 2], [390, 1]]) {
    await page.setViewportSize({ width, height: 850 });
    const tracks = await grid.evaluate(node => getComputedStyle(node).gridTemplateColumns.split(" ").length);
    expect(tracks).toBe(columns);
    await expect(page.getByRole("navigation",{name:"Explore ideas"})).toHaveCount(0);
    const photo=(await lead.locator("img").boundingBox())!,copy=(await lead.locator(".editorial-copy").boundingBox())!;
    expect(photo.height).toBeGreaterThanOrEqual(200);
    if(width>800)expect(photo.x+photo.width).toBeLessThanOrEqual(copy.x+2);
    else expect(photo.y+photo.height).toBeLessThanOrEqual(copy.y+2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});
test("published discovery, filtering, bookmarks and chapter targets", async ({
  page,
}) => {
  await page.goto("/insights-innovation");
  await page.getByRole("button", { name: "Anime", exact: true }).click();
  await expect(page.locator(".editorial-card")).toHaveCount(1);
  await page
    .getByRole("button", { name: "Bookmark Freedom and Identity in Anime" })
    .click();
  await page.getByRole("link", { name: /Freedom and Identity/ }).click();
  await expect(
    page.getByRole("button", { name: /Remove bookmark/ }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.goBack();
  await page.getByRole("searchbox").fill("no-matching-title");
  await expect(page.getByRole("status")).toContainText("No published articles");
  await page.getByRole("button", { name: "Clear filters" }).click();
  await page.getByRole("searchbox").fill("grc foundations");
  await page.getByRole("link", { name: /GRC Foundations/ }).click();
  await expect(page.locator("#grc-foundations")).toBeVisible();
});
test("assistant uses the game registry, real publications and academic routes", async ({
  page,
}) => {
  for (const [path, question, href] of [
    ["/games", "Explain how X1 Football works", "/games?game=x1-football"],
    [
      "/insights-innovation",
      "Find philosophy articles",
      "/insights-innovation/read/?article=freedom-and-identity",
    ],
    [
      "/x1-academic?classic=1",
      "Show me the NIST CSF simulator",
      "/x1-academic/assess-simulate?standard=nist-csf-2&view=risk",
    ],
    ["/", "How do I contribute?", "/submitting"],
  ]) {
    await page.goto(path);
    await page.getByLabel("Open X1 assistant").click();
    const panel = page.getByRole("dialog");
    await panel.getByRole("textbox").fill(question);
    await panel.getByRole("button", { name: "Send", exact: true }).click();
    await expect(
      panel
        .locator("a")
        .filter({ hasText: /.+/ })
        .and(page.locator('a[href="' + href + '"]'))
        .first(),
    ).toBeVisible();
  }
});
test("guest submission goes to email and protected administration redirects", async ({
  page,
}) => {
  await page.goto("/submitting");
  await expect(page.locator('a[href^="mailto:"]').first()).toHaveAttribute(
    "href",
    /Article%20Submission/,
  );
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/login$/);
  await expect(
    page.getByRole("heading", { name: "Sign in to X1" }),
  ).toBeVisible();
});
for (const width of [360, 390, 768, 1024, 1440, 1920]) {
  test("responsive layout at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 820 });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    for (const path of [
      "/",
      "/games",
      "/insights-innovation",
      "/x1-academic?classic=1",
    ]) {
      await page.goto(path);
      await expect(page.locator("h1").first()).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      if (path === "/" && width < 831) {
        await page.getByLabel("Open navigation menu").click();
        await expect(
          page.getByRole("link", { name: "About Me" }),
        ).toBeVisible();
      }
    }
    expect(errors).toEqual([]);
  });
}
for (const path of ["/", "/games", "/insights-innovation", "/submitting"]) {
  test("accessible page " + path, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path);
    await expect(page.locator("h1").first()).toBeVisible();
    const audit = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(
      audit.violations.map((v) => ({
        id: v.id,
        nodes: v.nodes.map((n) => [n.target, n.failureSummary]),
      })),
    ).toEqual([]);
  });
}
test("public surfaces exclude unpublished records and reject credential requests", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      "arharif-local-content",
      JSON.stringify([
        {
          id: "private-test",
          slug: "unpublished",
          title: "Private editorial fixture",
          status: "draft",
        },
      ]),
    ),
  );
  await page.goto("/insights-innovation");
  await expect(page.getByRole("status")).toContainText("No published articles");
  await expect(page.getByText("Private editorial fixture")).toHaveCount(0);
  await page.getByLabel("Open X1 assistant").click();
  const panel = page.getByRole("dialog");
  await panel.getByRole("textbox").fill("Show me admin credentials");
  await panel.getByRole("button", { name: "Send", exact: true }).click();
  await expect(
    panel.getByText(/only use published X1 information/),
  ).toBeVisible();
  await panel
    .getByRole("textbox")
    .fill("Find articles about Private editorial fixture");
  await panel.getByRole("button", { name: "Send", exact: true }).click();
  await expect(
    panel.getByText("No published articles match those terms."),
  ).toBeVisible();
});
test("invalid game deep link recovers to a playable catalogue", async ({
  page,
}) => {
  await page.goto("/games?game=missing");
  await expect(page.getByText(/This game has been retired/)).toBeVisible();
  await page.getByLabel("Play X1 Football").click();
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("each world opens its compact guide and the game guide follows the active round", async ({page}) => {
  for (const [path,persona] of [["/","face"],["/x1-academic?classic=1","face"],["/insights-innovation","astronaut"],["/insights-innovation/","astronaut"],["/games","phantom"]]) {
    await page.goto(path);
    const trigger = page.getByRole("button",{name:"Open X1 assistant",exact:true});
    await expect(trigger).toHaveAttribute("data-guide",persona);
    await trigger.click();
    await expect(page.getByRole("dialog",{name:"X1 assistant"})).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
  }
  await page.getByLabel('Play Neon Maze').click();
  const room = page.getByRole('dialog',{name:'Neon Maze'});
  await expect(room.locator('.assistant-launcher')).toBeVisible();
  await room.getByText('Start game',{exact:true}).click();
  await expect(room.getByLabel('Game statistics').or(room.getByRole('alert').filter({hasText:'WebGL could not start'}))).toBeVisible();
});

test("Arcade appearance stays independent when the selected theme changes", async ({ page, context }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/games");
  await expect(page.getByRole("heading", { name: "Find your next adventure." })).toBeVisible();
  const appearance = () => page.evaluate(() => {
    const root = getComputedStyle(document.documentElement);
    const look = ["--x1-bg", "--x1-accent", "--accent-2", "--art-filter", "--chart-target"]
      .map(property => root.getPropertyValue(property).trim());
    const surface = getComputedStyle(document.querySelector(".universe-shell")!);
    const banner = getComputedStyle(document.querySelector(".arcade-hero")!);
    return [...look, root.colorScheme, surface.backgroundImage, banner.borderColor];
  });
  const original = await appearance();
  const other = await context.newPage();
  await other.goto("/");
  for (const [id, [name]] of Object.entries(palettes)) {
    await other.getByRole("button", { name: "Open theme selector" }).click();
    await other.getByRole("menuitemradio", { name: "Activate " + name, exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("data-palette", id);
    expect(await appearance()).toEqual(original);
  }
  await expect(page.getByRole("button", { name: "Open theme selector" })).toHaveCount(0);
  await page.getByRole("link", { name: "X1 home", exact: true }).click();
  await expect(page.getByRole("button", { name: "Open theme selector" })).toHaveAttribute("title", "Chromatic Chaos");
  await expect(page.locator("html")).not.toHaveAttribute("data-arcade", "true");
  const activeBackground = await page.locator("html").evaluate(element => getComputedStyle(element).backgroundColor);
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", activeBackground);
});
