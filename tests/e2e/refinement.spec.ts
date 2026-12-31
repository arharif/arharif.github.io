import {practicum} from "../../src/academic/pro/practicum";
import { test, expect } from "@playwright/test";
import { frameworkIds } from "../../src/academic/console/editions";
import { lessons } from "../../src/academic/console/learningContent";
import { themeModes } from "../../src/lib/palettes";
import { readFile } from "node:fs/promises";
test.use({ reducedMotion: "reduce" });
for (const [i, f] of frameworkIds.entries()) {
  test(
    "Course progression, references and registers · " + f,
    async ({ page: p }) => {
      test.setTimeout(95000);
      p.setDefaultTimeout(9000);
      const width = [
        320, 360, 390, 600, 768, 960, 1024, 1200, 1366, 1440, 1920,
      ][i];
      await p.setViewportSize({ width, height: 900 });
      await p.addInitScript(
        (t) => localStorage.setItem("theme", t),
        themeModes[i % themeModes.length],
      );
      await p.goto("/x1-academic/");
      await p.locator(".front-doors a").filter({hasText:"Frameworks"}).click();
      await p.locator(".framework").nth(i).click();
      const course = p.locator(".course"),
        steps = [...lessons[f].steps,...practicum[f]],
        next = course.locator("button.primary");
      for (const [j, [title]] of steps.entries()) {
        await expect(course.locator("div>h2")).toHaveText(title);
        await expect(next).toBeDisabled();
        const answers = course.locator("button.answer");
        await expect(answers).toHaveCount(2);
        for (const n of [0, 1]) {
          await answers.nth(n).click();
          const explanation = await course.locator("button.answer + [role=status]").innerText();
          expect(explanation.length).toBeGreaterThan(16);
          expect(await next.isEnabled()).toBe(
            explanation.startsWith("Correct. "),
          );
        }
        if (await next.isDisabled()) await answers.first().click();
        await next.click();
        if (j === 0) await p.reload();
      }
      await p.reload();
      await expect(course).toContainText(
        steps.length + " of " + steps.length + " lessons complete",
      );
      const file = p.waitForEvent("download");
      await course.getByText("Download reference sheet").click();
      const sheet = await readFile((await (await file).path())!, "utf8");
      for (const step of steps) expect(sheet).toContain(step[0]);
      expect(
        await p.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      await p.getByText("Try demo", { exact: true }).click();
      await p.locator(".tabs").getByText("Assess",{exact:true}).click();
      await p
        .getByRole("combobox", { name: "Sort by", exact: true })
        .selectOption("Reference");
      const first = p.locator(".register-scroll tbody button").first();
      const ref = await first.innerText();
      await p.getByLabel("Search references").fill(ref);
      await first.click();
      await expect(p.getByRole("dialog")).toContainText(ref);
      await p.keyboard.press("Escape");
      await expect(p.getByRole("dialog")).toHaveCount(0);
      expect(
        await p.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      const url = "/x1-academic/?standard=" + f + "&mode=demo&desk=";
      await p.goto(url + "board");
      await expect(p.locator(".brief-priorities")).toContainText(
        "Unresolved scope",
      );
      await p.goto(url + "evidence");
      const row = p
        .locator(".connected-register .register-scroll tbody tr")
        .first();
      const id = await row.locator("th").innerText();
      await p.getByLabel("Search evidence", { exact: true }).fill(id);
      await row.locator("a").click();
      await expect(p.locator("dialog[open]")).toBeVisible();
      await p
        .getByLabel("Evidence reference", { exact: true })
        .fill("FICTIONAL-TEST");
      await p.goto(url + "evidence");
      await expect(
        p.getByText("FICTIONAL-TEST", { exact: true }).first(),
      ).toBeVisible();
    },
  );
}
test("Bookmarked professional course, unassessed NIST and five-by-five heatmap", async ({
  page: p,
}) => {
  await p.goto("/x1-academic/?desk=learn&standard=dora&mode=demo");
  await expect(p.locator(".course")).toBeVisible();
  await expect(p).toHaveURL(/mode=demo/);
  await p.goto(
    "/x1-academic/?desk=board&standard=nist-csf-2&mode=work",
  );
  await expect(p.getByText("Gaps unknown · no paired outcomes")).toHaveCount(6);
  await p.goBack();
  await expect(p.locator(".course")).toBeVisible();
  await p.goForward();
  await expect(p.locator(".brief-priorities")).toBeVisible();
  await p.goto(
    "/x1-academic/?desk=risks&standard=nist-csf-2&mode=demo",
  );
  const cells = p.locator(".matrix a");
  await expect(cells).toHaveCount(25);
  for (const width of [320, 390, 768, 1366, 1920]) {
    await p.setViewportSize({ width, height: 900 });
    const boxes = await cells.evaluateAll((nodes) =>
      nodes.map((n) => {
        const { x, y, width } = n.getBoundingClientRect();
        return { x, y, width };
      }),
    );
    expect(new Set(boxes.map((b) => b.y)).size).toBe(5);
    expect(new Set(boxes.map((b) => b.x)).size).toBe(5);
    expect(boxes.every((b) => b.width >= 24 && b.x + b.width <= width)).toBe(
      true,
    );
  }
  await cells.first().focus();
  await p.keyboard.press("Enter");
  await expect(p).toHaveURL(/q=1-1-5/);
  await expect(p.getByText("Clear cell filter")).toBeVisible();
});

test("Register pagination keeps indexed references separate from scope", async ({ page }) => {
  await page.goto("/x1-academic/?standard=nist-csf-2&mode=work&desk=assess");
  const register = page.locator(".assessment-register");
  const ids = register.locator("tbody th");
  const next = register.getByRole("button", {name: "Next 10"});
  const seen = new Set<string>();
  await expect(register).toContainText("106 indexed · 106 unresolved");
  for (let i = 0; i < 11; i++) {
    await expect(ids).toHaveCount(i === 10 ? 6 : 10);
    for (const id of await ids.allTextContents()) seen.add(id);
    if (i < 10) await next.click();
  }
  expect(seen.size).toBe(106);
  await expect(next).toBeDisabled();
  await register.getByRole("button", {name: "Previous 10"}).click();
  await expect(register).toContainText("Showing 91–100 of 106");
});
