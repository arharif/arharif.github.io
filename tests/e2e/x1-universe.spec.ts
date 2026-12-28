import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

for (const width of [390, 1440]) {
  test("Simplified homepage, scenario comparison and framework handoff at " + width, async ({page}) => {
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
    await page.getByRole("link",{name:/Test recovery in Decision Lab/}).click();
    const capacity = page.getByRole("slider",{name:"Processing capacity"});
    await capacity.press("ArrowRight");
    await expect(capacity).toHaveValue("310");
    await expect(page.locator(".x1-readout [role=status]")).toContainText("63 min");
    await page.getByRole("button",{name:"Pin for comparison"}).click();
    await capacity.press("ArrowRight");
    await expect(page.locator(".x1-readout [role=status]")).toContainText("60 min");
    await expect(page.locator(".x1-comparison")).toContainText("63 min");
    for (const title of ["X1 Decision Lab","X1 Knowledge Atlas"]) {
      if (title.includes("Atlas")) await page.getByRole("link",{name:"Map recovery evidence"}).click();
      await expect(page.getByRole("heading",{name:title,exact:true})).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      const result = await new AxeBuilder({page}).include(".x1-study").analyze();
      expect(result.violations.filter(v=>v.impact==="critical" || v.impact==="serious")).toEqual([]);
    }
    await page.getByRole("link",{name:"Access",exact:true}).click();
    await expect(page.getByRole("heading",{name:/changing roles/})).toBeVisible();
    await page.getByRole("link",{name:/Assess PCI DSS/}).click();
    await expect(page).toHaveURL(/desk=assess&standard=pci-dss/);
    await expect(page.locator(".assessment-register")).toBeVisible();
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

test("The evidence queue automatically links a rated gap and exposes its plan", async ({page}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/x1-academic/assess-simulate?standard=dora&view=profile");
  const brief = page.locator(".xc-profile .x1-details");
  await brief.locator("summary").click();
  await brief.getByRole("button",{name:"Review evidence queue"}).click();
  const editor = page.getByRole("dialog");
  await editor.getByLabel("Choose control").selectOption("Art. 19");
  await editor.getByLabel("current Art. 19",{exact:true}).selectOption("0");
  await editor.getByLabel("target Art. 19",{exact:true}).selectOption("3");
  await editor.getByLabel("Evidence status Art. 19",{exact:true}).selectOption("Requested");
  await expect(editor.getByRole("link",{name:/Open remediation plan/})).toBeVisible();
  await editor.getByRole("button",{name:"Close dialog"}).click();
  await expect(brief.getByRole("button",{name:"Plan unlinked gaps"})).toBeDisabled();
  await expect(brief).toContainText("Art. 19 · 0 → 3 · Requested · Linked");
  await brief.getByRole("button",{name:"Assign owners"}).click();
  await expect(editor.getByRole("heading",{name:/Art. 19 · Major incident reporting/})).toBeVisible();
  await editor.getByRole("link",{name:/Open remediation plan/}).click();
  await expect(page).toHaveURL(/implement-plan.+standard=dora/);
  await expect(page.locator(".xc-workhead")).toContainText("Personal project");
});

test("Direct search links have a real Pages document", async ({page}) => {
  const response = await page.goto("/search/?q=knowledge%20atlas");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("link",{name:/X1 Knowledge Atlas/})).toHaveAttribute("href","/knowledge-atlas");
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
