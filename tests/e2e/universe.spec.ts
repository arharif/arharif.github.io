import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { profilePalettes, palettes, legacyThemes } from "../../src/lib/palettes";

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
    expect(expected).toEqual([bg, surface, ink, accent, muted]);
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
      const [, canvas, layer, text, link, , secondary] = profilePalettes[id as keyof typeof profilePalettes];
      expect(await coreTokens(page)).toEqual(path === "/about-x1" ? [canvas, layer, text, link, secondary] : expected);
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
        await expect(page.locator(".xpro")).toHaveAttribute("data-theme", id);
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
    constructor: "elite-white",
    unknown: "elite-white",
  })) {
    await page.evaluate((key) => localStorage.setItem("theme", key), old);
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-palette", id);
    expect(await page.evaluate(() => localStorage.getItem("theme"))).toBe(id);
  }
});
for (const width of [1440, 768, 390]) {
  test(`all nine swatches fit and activate at ${width}px`, async ({ page }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/login");
    const trigger = page.getByRole("button", { name: "Open theme selector" });
    const menu = page.getByRole("menu", { name: "Theme options" });
    for (const [id, [name]] of Object.entries(palettes)) {
      await trigger.click();
      await expect(menu.getByRole("menuitemradio", {name:/^Activate /})).toHaveCount(9);
      await expect(menu.locator(".appearance")).toHaveCount(0);
      const box = (await menu.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
      await menu.getByRole("menuitemradio", { name: "Activate " + name, exact: true }).click();
      await expect(page.locator("html")).toHaveAttribute("data-palette", id);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
    await trigger.click();
    await expect(menu.getByRole("menuitemradio", { checked: true, name:/^Activate / })).toHaveAccessibleName("Activate Human & AI");
    const audit = await new AxeBuilder({ page }).include(".palette-picker").withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    expect(audit.violations.map(item => item.id)).toEqual([]);
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
  });
}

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
    await expect(page.locator("html")).toHaveAttribute("data-lounge","classic");
    expect(
      await page.evaluate(() =>
        getComputedStyle(document.documentElement)
          .getPropertyValue("--x1-bg")
          .trim(),
      ),
    ).toBe(Object.values(palettes).find(p=>p[0]===name)![1]);
    const colours = () => page.evaluate(() => {
      const root = getComputedStyle(document.documentElement);
      const arcade = getComputedStyle(document.querySelector(".x1-arcade")!);
      return [root.colorScheme, arcade.color, arcade.getPropertyValue("--arcade-accent").trim()];
    });
    const initialNeon = await colours();
    expect(initialNeon[0]).toEqual(Object.values(palettes).find(p=>p[0]===name)![5]);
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
      page.getByRole("heading", { level: 1, name: "World — AI Guardian Adventure", exact: true }),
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
  await expect(page.locator(".footer-brand")).toHaveText("arharif © " + new Date().getFullYear());
  await expect(page.getByText("Created by Anass Rharif.", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Practical tools for cybersecurity and governance, essays from X1 Insights, and original games.", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("navigation", { name: "X1 universes" }).getByRole("link")).toHaveCount(3);
  await page.getByLabel("Open theme selector").focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Open theme selector")).toHaveAttribute(
    "title",
    "Human & AI",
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
      "/x1-academic/?desk=risks&standard=nist-csf-2",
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

test("Arcade retains global choice for return navigation and hides its selector", async ({ page, context }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/games");
  await expect(page.getByRole("heading", { level: 1, name: "World — AI Guardian Adventure" })).toBeVisible();
  const appearance = () => page.evaluate(() => {
    const root = getComputedStyle(document.documentElement);
    const look = ["--x1-bg", "--x1-accent", "--accent-2", "--art-filter", "--chart-target"]
      .map(property => root.getPropertyValue(property).trim());
    const surface = getComputedStyle(document.querySelector(".universe-shell")!);
    const banner = getComputedStyle(document.querySelector(".world-feature")!);
    return [...look, root.colorScheme, surface.backgroundImage, banner.borderColor];
  });
  const original = await appearance();
  const other = await context.newPage();
  await other.goto("/");
  for (const [id, [name]] of Object.entries(palettes)) {
    await other.getByRole("button", { name: "Open theme selector" }).click();
    await other.getByRole("menuitemradio", { name: "Activate " + name, exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("data-palette", id);
    expect((await appearance()).slice(0,2)).toEqual([palettes[id as keyof typeof palettes][1],palettes[id as keyof typeof palettes][4]]);
  }
  await expect(page.getByRole("button", { name: "Open theme selector" })).toHaveCount(0);
    await expect(page.locator("html")).toHaveAttribute("data-lounge","classic");
  await page.getByRole("link", { name: "X1 home", exact: true }).click();
  await expect(page.getByRole("button", { name: "Open theme selector" })).toHaveAttribute("title", "Human & AI");
  await expect(page.locator("html")).not.toHaveAttribute("data-arcade", "true");
  const activeBackground = await page.locator("html").evaluate(element => getComputedStyle(element).backgroundColor);
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", activeBackground);
});
