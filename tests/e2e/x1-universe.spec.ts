import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

for (const width of [390, 1440]) {
  test("Simplified homepage, mission validation and recovery at " + width, async ({page}) => {
    await page.setViewportSize({width, height: 844});
    await page.emulateMedia({reducedMotion:"reduce"});
    await page.goto("/");
    const home = page.locator(".gateway");
    await expect(home.locator("h1")).toHaveText("Clear Thinking for a connected world.");
    await expect(home.locator("header p")).toHaveText("Explore knowledge, develop cybersecurity expertise and turn evidence into better decisions.");
    await expect(home.locator(":scope > *")).toHaveCount(2);
    await expect(home.getByRole("link")).toHaveCount(3);
    await expect(home.locator(".destination h2")).toHaveText(["X1 Academic","X1 Insights & Innovation","X1 Arcade"]);
    await page.locator(".dest-academic").click();
    await page.locator(".front-doors a").filter({hasText:"Cyber Labs"}).click();
    for (const title of ["DevSecOps Pipeline","AI Agent Security"]) {
      await page.locator(".lab-list a").filter({hasText:title}).click();
      const lab = page.locator(".challenge");
      await expect(lab).toContainText(title);
      await lab.getByRole("button",{name:"Validate step 1"}).click();
      await expect(lab.getByRole("status")).toContainText("Retry");
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      const result = await new AxeBuilder({page}).include(".challenge").withTags(["wcag2a","wcag2aa","wcag21aa","wcag22aa"]).analyze();
      expect(result.violations).toEqual([]);
      await page.getByRole("link",{name:"All labs"}).click();
    }
  });
}
test("Neon Racing remains playable with the keyboard without WebGL", async ({page}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = new Proxy(original, {
      apply(target, canvas, args) {
        return String(args[0]).includes("webgl") ? null : Reflect.apply(target, canvas, args);
      }
    });
  });
  await page.goto("/games?game=neon-racing");
  await page.getByRole("button",{name:"Start game"}).click();
  const canvas=page.locator("canvas[data-ready=true]")
  await expect(canvas).toBeFocused()
  await expect(canvas).toHaveAccessibleName("Neon Racing play area")
  await page.keyboard.down("w")
  await expect(page.getByLabel("Game statistics")).not.toContainText("Speed0 km/h")
  await page.keyboard.up("w")
});

test("Direct search links have a real Pages document", async ({page}) => {
  const response = await page.goto("/search/?q=knowledge%20atlas");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("link",{name:/AI Agent Security/})).toHaveAttribute("href","/x1-academic/?desk=labs&item=agent");
});


test("Personal research and its links are absent from Insights, Academic and About Me", async ({page}) => {
  for (const path of ["/insights-innovation/", "/x1-academic/", "/about-x1/"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", {level: 1}).first()).toBeVisible();
    await expect(page.locator('#research, a[href$="#research"]')).toHaveCount(0);
    await expect(page.getByText("Can we trust the detector?")).toHaveCount(0);
  }
  await page.goto("/search/?q=research%20anass");
  await expect(page.getByRole("searchbox")).toHaveValue("research anass");
  await expect(page.getByRole("link",{name:/Research by Anass Rharif/})).toHaveCount(0);
});
