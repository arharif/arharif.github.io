import { test, expect } from "@playwright/test";
import { frameworkIds } from "../../src/academic/console/editions";
import { themeModes } from "../../src/lib/palettes";
import { readFile } from "node:fs/promises";
test.use({ reducedMotion: "reduce" });
for (const [i, f] of frameworkIds.entries())
  test(
    "Completed case and eight desks · " + f,
    async ({ page, browserName }) => {
      test.setTimeout(90000);
      const width = [
        1366, 320, 1440, 390, 1200, 360, 1024, 800, 600, 900, 1280,
      ][i];
      await page.setViewportSize({ width, height: 950 });
      await page.addInitScript(
        (theme) => localStorage.setItem("theme", theme),
        themeModes[i % 6],
      );
      await page.goto("/x1-academic/?desk=frameworks");
      const entry = page.getByRole("link", {
        name: "Try demo",
        exact: true,
      });
      await expect(entry).toHaveCount(11);
      await entry.nth(i).click();
      await expect(page).toHaveURL(
        new RegExp("desk=learn&standard=" + f + "&mode=demo&case=practice-v4"),
      );
      await expect(page.locator(".course")).toBeVisible();
      await page.locator(".tabs").getByText("Boardroom").click();
      await expect(page.locator(".brief-priorities")).toContainText(
        "Review residual exposure",
      );
      await expect(page.locator(".brief-priorities")).toContainText(
        "Unresolved scope 0",
      );
      await expect(page.locator("meta[name=robots]")).toHaveAttribute(
        "content",
        /noindex/,
      );
      const shot = async (s: string) => {
        if (process.env.X1_CAPTURE && browserName === "chromium")
          await page.screenshot({
            path: process.env.X1_CAPTURE + "/" + s + "-" + f + ".png",
          });
      };
      await shot("board");
      const download = page.waitForEvent("download");
      await page.getByRole("button", { name: "Backup", exact: true }).click();
      const raw = JSON.parse(
        await readFile(await (await download).path(), "utf8"),
      );
      expect(raw.framework).toBe(f);
      expect(raw.findings.history.length).toBe(2);
      expect(raw.findings.decisions.length).toBeGreaterThan(0);
      expect(raw.assets.length).toBeGreaterThan(1);
      const counts = {"nist-csf-2":8,"iso-27001":7,"pci-dss":7,"nist-800-53":6,dora:7,gdpr:7,"eu-ai-act":6,"nist-ai-rmf":6,"iso-22301":6,itgc:7,"soc-2":7};
      expect(raw.engagement.tasks.length).toBe(counts[f]);
      expect(raw.engagement.tasks.at(-1).milestone).toBe(true);
      expect(new Set(raw.engagement.tasks.map((t:any)=>t.deliverable)).size).toBe(counts[f]);
      expect(raw.risks.some((r: any) => r.status === "Accepted")).toBeTruthy();
      await page.reload();
      const tabs = page
        .getByRole("navigation", { name: "Project navigation" })
        .getByRole("link");
      await expect(tabs).toHaveText([
        "Learn",
        "Plan",
        "Scope",
        "Assess",
        "Evidence",
        "Risks",
        "Roadmap",
        "Boardroom",
      ]);
      for (const [j, selector] of [
        ".course",
        ".timeline",
        ".editable",
        ".assessment-register",
        ".connected-register",
        ".matrix",
        ".editable",
        ".brief-priorities",
      ].entries()) {
        await tabs.nth(j).click();
        await expect(page.locator(selector).first()).toBeVisible();
        await expect(page).toHaveURL(
          new RegExp("standard=" + f + "&mode=demo&case=practice-v4"),
        );
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
          selector,
        ).toBeLessThanOrEqual(width);
        if (i < 2) await shot("desk" + j);
      }
      expect(
        await page.evaluate(() =>
          Object.keys(localStorage).filter((k) =>
            k.startsWith("x1-academic-console"),
          ),
        ),
      ).toEqual(expect.arrayContaining(["x1-academic-console-v1-"+f+":case-copy-v4-demo"]));
      expect(await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.endsWith("-work")||k.endsWith("-demo")))).toHaveLength(1);
    },
  );
test("Practice copy, autosave, undo, draft invalidation and independent personal slot", async ({
  page,
}) => {
  await page.goto(
    "/x1-academic/?desk=board&standard=nist-csf-2&mode=demo&case=completed-v4",
  );
  page.on("dialog", (d) => d.accept());
  await page.locator(".tabs").getByText("Assess",{exact:true}).click();
  const cell = page
    .locator(".editable tbody tr")
    .first()
    .locator("select")
    .nth(1);
  await cell.selectOption("Not achieved");
  await expect(page.locator(".editable tbody tr").first()).toContainText(
    "Draft",
  );
  await page.getByText("Undo last edit").click();
  await expect(cell).toHaveValue("Achieved");
  await cell.selectOption("Partly achieved");
  await page.reload();
  await expect(cell).toHaveValue("Partly achieved");
  await page.locator(".tabs").getByText("Scope").click();
  await page
    .getByLabel("name for asset 1", { exact: true })
    .fill("New location");
  await page.reload();
  await expect(
    page.getByLabel("name for asset 1", { exact: true }),
  ).toHaveValue("New location");
  const saved = await page.evaluate(() =>
    JSON.parse(
      localStorage.getItem(
        "x1-academic-console-v1-nist-csf-2:case-copy-v4-demo",
      )!,
    ),
  );
  expect(
    Object.values(saved.findings.entries).every(
      (v: any) => v.committed === "No",
    ),
  ).toBeTruthy();
  expect(saved.findings.revisions.length).toBeGreaterThan(100);
  await page.goto("/x1-academic/?desk=assess&standard=nist-csf-2&mode=work");
  await expect(page.locator(".assessment-register")).toContainText(
    "106 unresolved",
  );
});

test("Guide stays local, opens a case and returns focus. Labs preserve decisions.",async({page,browserName})=>{
 await page.goto("/x1-academic/?desk=labs")
 await expect(page.locator(".quick-labs")).toBeVisible()
 await expect(page.locator(".lab-grid img, .lab-intro img")).toHaveCount(0)
 await page.getByText("Call the supplier using an approved directory").click()
 await expect(page.locator(".quick-labs [role=status]")).toContainText("Correct.")
 await page.reload()
 await expect(page.locator(".quick-labs")).toContainText("1 of 6 completed")
 const launcher=page.getByRole("button",{name:"Open X1 assistant"})
 await launcher.click()
 const panel=page.locator("#x1-assistant-panel")
 await expect(panel.locator(".compass-mark")).toBeVisible()
 await page.keyboard.press("Escape")
 await expect(launcher).toBeFocused()
 await launcher.click()
 const ask=async(q:string)=>{await panel.getByRole("textbox").fill(q);await panel.getByRole("button",{name:"Send"}).click()}
 await ask("delete my project")
 await expect(panel).toContainText("read-only guidance")
 await ask("PCI DSS completed demo")
 const action=panel.getByRole("link",{name:"PCI DSS · Try demo"})
 await expect(action).toBeVisible()
 if(browserName==="chromium"&&process.env.X1_CAPTURE)await page.screenshot({path:process.env.X1_CAPTURE+"/guide.png"})
 await action.click()
      await expect(page.locator(".course")).toBeVisible();
      await page.locator(".tabs").getByText("Boardroom").click();
 await expect(page.locator(".brief-priorities")).toContainText("Harbour Payments")
})
test("New project template, keyboard editor, capacity export and refresh",async({page})=>{
 await page.goto("/x1-academic/?desk=plan&standard=itgc&mode=work")
 await page.getByText("Use engagement template").click()
 await page.locator(".timeline button").first().press("Enter")
 const editor=page.getByRole("dialog",{name:"Edit engagement package"})
 await editor.getByLabel("title",{exact:true}).fill("=Budget")
 await editor.getByText("Save package").click()
 await page.reload()
 await expect(page.locator(".timeline button").first()).toHaveText("1. =Budget")
 const file=page.waitForEvent("download")
 await page.getByText("Export schedule & resources").click()
 const data=await readFile(await (await file).path(),"utf8")
 expect(data).toContain("'=Budget")
 expect(data).toContain("Capacity hours")
})

test("Academic filters, historic queries and invalid workspace routes stay out of the index", async ({page}) => {
  for(const path of ["?desk=plan&standard=unknown", "?classic=1", "explore/?standard=itgc&view=profile", "?desk=scope&standard=itgc&engagement=invalid"]){
    await page.goto("/x1-academic/" + path)
    await expect(page.locator("meta[name=robots]")).toHaveAttribute("content", /noindex/)
    await expect(page.locator("link[rel=canonical]")).not.toHaveAttribute("href", /[?#]/)
  }
})

test("Assistant text input and Send fit inside the drawer in both orientations",async ({page})=>{
 await page.goto("/x1-academic/?desk=labs")
 await page.getByRole("button",{name:"Open X1 assistant"}).click()
 const panel=page.locator("#x1-assistant-panel")
 for(const [width,height] of [[320,640],[640,320]]){
  await page.setViewportSize({width,height})
  const send=panel.getByRole("button",{name:"Send"})
  await expect(send).toBeInViewport({ratio:1})
  expect(await panel.locator("form").evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true)
  expect(await panel.getByRole("textbox").evaluate(el=>el.clientWidth)).toBeGreaterThan(100)
 }
})
