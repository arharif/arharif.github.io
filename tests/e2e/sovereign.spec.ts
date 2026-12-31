import { test, expect } from "@playwright/test";
import { frameworkIds } from "../../src/academic/console/editions";
import { methods } from "../../src/academic/pro/methods";
import { themeModes } from "../../src/lib/palettes";
import { readFile } from "node:fs/promises";

test.use({ reducedMotion: "reduce" });
for (const [i, f] of frameworkIds.entries()) {
  test(
    "Sovereign assessment, reporting and slot isolation · " + f,
    async ({ page }) => {
      test.setTimeout(90000);
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      const url = "/x1-academic/?standard=" + f + "&desk=";
      const width = [360, 390, 768, 1024, 1440][i % 5];
      await page.setViewportSize({ width, height: 900 });
      await page.addInitScript(
        (theme) => localStorage.setItem("theme", theme),
        themeModes[i % 6],
      );
      await page.goto(url + "learn");
      await page.getByText("Try demo", { exact: true }).click();
      await page.locator(".tabs").getByText("Assess",{exact:true}).click();
      await expect(page.locator("main h1")).toHaveText(methods[f].title);
      const tabs = page.getByRole("navigation", { name: "Project navigation" });
      const navigate = async (name: string) => {
        await tabs.getByRole("link", { name, exact: true }).click();
        await expect(page.locator("main h1")).toBeVisible();
      };
      await navigate("Scope");
      await expect(page.locator(".method-scope input").first()).not.toHaveValue(
        "",
      );
      await navigate("Assess");
      await page.getByRole("button",{name:"Review finding"}).click();
      await page.getByLabel("Action owner", { exact: true }).fill("Team Delta");
      await page
        .getByLabel("Action", { exact: true })
        .fill("Validate new sample");
      await page.reload();
      await page.getByRole("button",{name:"Review finding"}).click();
      await expect(
        page.getByLabel("Action owner", { exact: true }),
      ).toHaveValue("Team Delta");
      await page.keyboard.press("Escape");
      for (const title of ["Evidence", "Risks", "Roadmap", "Boardroom"]) {
        await navigate(title);
        if (title === "Roadmap")
          await expect(page.locator(".milestone").first()).toBeVisible();
      }
      await expect(page.locator(".kpis strong")).toHaveCount(5);
      await expect(page.locator(".kpis strong").nth(1)).toHaveText(
        /^[1-9]\d* \/ [1-9]\d*$/,
      );
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      await page.getByText("Capture snapshot", { exact: true }).click();
      await expect(page.getByText("No history recorded.")).toHaveCount(0);
      for (const label of ["Excel workpapers", "PowerPoint brief"]) {
        const download = page.waitForEvent("download");
        await page.getByRole("button", { name: label }).click();
        const file = await download;
        expect(
          (await readFile(await file.path())).subarray(0, 2).toString(),
        ).toBe("PK");
      }
      await page.goto(url + "board&mode=work");
      await expect(page.locator(".kpis strong").nth(1)).toHaveText("Unavailable");
      await expect(page.getByText("Team Delta", { exact: true })).toHaveCount(
        0,
      );
      expect(errors).toEqual([]);
    },
  );
}
