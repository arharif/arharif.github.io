import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

const standards = [
  ["NIST AI RMF", "nist-ai-rmf", "Juniper Payments"],
  ["NIST SP 800-53", "nist-800-53", "Aster Research Services"],
  ["DORA", "dora", "Bridgewater Mutual"],
  ["GDPR", "gdpr", "Cedar Member Services"],
  ["EU AI Act", "eu-ai-act", "Spindle Talent Systems"],
  ["NIST CSF 2.0", "nist-csf-2", "Northstar Manufacturing"],
  ["ISO/IEC 27001", "iso-27001", "Meridian Energy"],
  ["PCI DSS", "pci-dss", "Harbour Payments"],
] as const;

for (const [name, id, scenario] of standards) {
  test(`${name} loads a fictional assessment and an editable schedule in one action`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/x1-academic?classic=1");
    await page.getByRole("link", { name: `Try Demo for ${name}`, exact: true }).click();
    await expect(page.locator(".xc-workhead")).toContainText(scenario);
    await expect(page.locator(".demo-status")).toHaveText("SAMPLE DATA · Fictional demo");
    await expect(page.locator(".xc-maturity b")).not.toHaveText("—");
    await page.getByRole("link", { name: "Plan & Implement", exact: true }).click();
    await expect(page.locator(".xc-ganttrow").first()).toBeVisible();
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Export POA&M" }).click();
    const file = await download;
    expect(file.suggestedFilename()).toBe(id + "-fictional-demo-plan.csv");
    const content = await readFile((await file.path())!, "utf8");
    expect(content).toContain("Fictional educational demo");
    expect(content).toContain("Dependencies");
    expect(content).toContain("Priority");
    const planUrl = page.url();
    await page.getByRole("button", { name: "Return to my plan" }).click();
    await expect(page.locator(".xc-workhead")).toContainText("Personal project");
    await expect(page).toHaveURL(planUrl);
    await expect(page.locator(".xc-ganttrow")).toHaveCount(0);
  });
}

test("law-specific guidance, applicability and linked estimates update without mixing projects", async ({ page }) => {
  await page.goto("/x1-academic?classic=1&standard=dora");
  const choices = page.getByRole("navigation", { name: "DORA workspaces" });
  await expect(choices.getByRole("link")).toHaveCount(3);
  await choices.getByRole("link", { name: /^Learn/ }).click();
  await expect(page.getByText(/DORA applies from 17 January 2025/)).toBeVisible();
  await page.getByRole("button", { name: "ICT incident management", exact: true }).click();
  await page.getByText("Art. 19 · Major incident reporting", { exact: true }).click();
  await expect(page.getByText(/classification, timing and reporting instruments/)).toBeVisible();
  await page.goto("/x1-academic/assess-simulate?standard=dora&view=profile&demo=1");
  await page.getByRole("button", { name: "All controls" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel("current Art. 26", { exact: true })).toBeDisabled();
  await expect(dialog.getByLabel("Applicability Art. 26", { exact: true })).toHaveValue("Excluded");
  async function estimate() {
    await page.getByRole("link", { name: "Plan & Implement", exact: true }).click();
    const file = page.waitForEvent("download");
    await page.getByRole("button", { name: "Export POA&M" }).click();
    const csv = await readFile((await (await file).path())!, "utf8");
    return csv.split("\r\n").find((line) => line.includes("ICT incident management controls"));
  }
  await page.keyboard.press("Escape");
  const before = await estimate();
  await page.getByRole("link", { name: "Assess & Simulate", exact: true }).click();
  await page.getByRole("link", { name: "Control assessment", exact: true }).click();
  await page.getByRole("button", { name: "All controls" }).click();
  await dialog.getByLabel("current Art. 19", { exact: true }).selectOption("0");
  await page.keyboard.press("Escape");
  const after = await estimate();
  expect(before).toBeDefined();
  expect(after).toContain("Art. 19");
  expect(after).not.toBe(before);
  await page.getByRole("button", { name: "Reset Demo", exact: true }).click();
  await page.getByRole("button", { name: "Confirm replacement", exact: true }).click();
  expect(await estimate()).toBe(before);
});

test("a published article renders its cover and a draft stays out of Insights", async ({ page }) => {
  await page.route("https://covers.example.test/editorial.webp", (route) => route.fulfill({
    status: 200,
    contentType: "image/webp",
    path: "public/art/practice/03.webp",
  }));
  await page.addInitScript(() => localStorage.setItem("arharif-local-content", JSON.stringify([
    { id: "public-cover-fixture", slug: "public-cover", title: "Cover fixture", status: "published", coverImageUrl: "https://covers.example.test/editorial.webp", contentType: "article", body: "Public content." },
    { id: "private-cover-fixture", slug: "private-cover", title: "Draft cover fixture", status: "draft" },
  ])));
  await page.goto("/insights-innovation");
  const cover = page.locator(".editorial-card img");
  await expect(cover).toHaveAttribute("src", "https://covers.example.test/editorial.webp");
  await expect.poll(() => cover.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(960);
  await expect(page.getByText("Draft cover fixture")).toHaveCount(0);
});

for (const width of [1440, 390]) {
  test(`the connected capability model and six-stage journey work at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/about-x1");
    await expect(page.getByRole("heading", { level: 1, name: "Cybersecurity Advisory" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Connected Cyber Capabilities" })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Research & publications|Professional profile|Practitioner case studies/i })).toHaveCount(0);
    const portrait = page.getByAltText("Professional portrait of Anass Rharif");
    await expect.poll(() => portrait.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(200);
    const risk = page.getByRole("button", { name: /Risk & Assurance/ });
    await risk.click();
    await expect(risk).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("#capability-detail")).toContainText("Risk & Assurance");
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("button", { name: /Security Architecture & Controls/ })).toHaveAttribute("aria-pressed", "true");
    const journey = page.getByRole("tablist", { name: "Cybersecurity advisory journey" });
    const tabs = journey.getByRole("tab");
    await expect(tabs).toHaveCount(6);
    await tabs.first().focus();
    for (let stage = 0; stage < 6; stage++) {
      await expect(tabs.nth(stage)).toHaveAttribute("aria-selected", "true");
      await expect(page.getByRole("tabpanel")).toContainText(`Stage ${stage + 1} of 6`);
      await expect(page.getByRole("tabpanel")).toContainText("Business objective");
      if (stage < 5) await page.keyboard.press("ArrowRight");
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}

test("mobile control edits show one requirement at a time and update the assessment", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/x1-academic/assess-simulate?standard=dora&view=profile&demo=1");
  await page.getByRole("button", { name: "All controls" }).click();
  const editor = page.getByRole("dialog");
  await editor.getByLabel("Choose control").selectOption("Art. 19");
  await expect(editor.getByRole("heading", { name: "Art. 19 · Major incident reporting" })).toBeVisible();
  await editor.getByLabel("current Art. 19", { exact: true }).selectOption("0");
  await expect(editor.getByLabel("current Art. 19", { exact: true })).toHaveValue("0");
  await expect(editor.getByLabel("current Art. 5", { exact: true })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test("the guide opens the demo from a personal project for the same standard", async ({ page }) => {
  await page.goto("/x1-academic/assess-simulate?standard=dora&view=profile");
  await expect(page.locator(".xc-workhead")).toContainText("Personal project");
  await page.getByRole("button", { name: "Open X1 assistant" }).click();
  await page.getByRole("link", { name: "Try demo · DORA" }).click();
  await expect(page.locator(".context")).toContainText("Fictional demo");
  await expect(page).toHaveURL(/desk=learn&standard=dora&mode=demo/);
  await expect(page.locator(".course")).toBeVisible();
  await expect(page.locator(".context")).toContainText("Editable");
  await expect(page).toHaveURL(/standard=dora&mode=demo&case=practice-v4/);
  await page.getByText("Project tools", {exact:true}).click();
  await page.getByRole("link", { name: /Switch to personal project/ }).click();
  await expect(page.locator(".context")).toContainText("Personal workspace");
  await expect(page).toHaveURL(/standard=dora&mode=work/);
  await page.getByRole("button", { name: "Open X1 assistant" }).click();
  await page.getByRole("link", { name: "Try demo · DORA" }).click();
  await expect(page.locator(".context")).toContainText("Fictional demo");
  await expect(page).toHaveURL(/desk=learn&standard=dora&mode=demo/);
  await expect(page.locator(".course")).toBeVisible();
  await page.locator(".tabs").getByText("Boardroom",{exact:true}).click();
  await expect(page.locator(".brief-priorities")).toContainText("Bridgewater Mutual");
});

test("executive evidence and effectiveness use the applicable population", async ({ page }) => {
  await page.goto("/x1-academic/assess-simulate?standard=dora&view=profile&demo=1");
  await page.getByRole("button", { name: "All controls" }).click();
  const editor = page.getByRole("dialog");
  await editor.getByLabel("Evidence status Art. 5", { exact: true }).selectOption("Tested");
  await editor.getByLabel("Applicability Art. 5", { exact: true }).selectOption("Excluded");
  await page.keyboard.press("Escape");
  const views = page.getByRole("navigation", { name: "Workspace views" });
  await views.getByRole("link", { name: "Cyber risk" }).click();
  const counts = page.locator(".xc-donutrow").getByRole("button", { name: /^(Reviewed|Outstanding) \d+$/ }).locator("b");
  await expect(counts).toHaveCount(2);
  expect((await counts.allTextContents()).reduce((count, value) => count + Number(value), 0)).toBe(7);
  await views.getByRole("link", { name: "Executive dashboard" }).click();
  await expect(page.getByRole("heading", { name: "Control effectiveness" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Unassessed controls", exact: true })).toHaveCount(0);
  await page.locator(".xc-execnums").getByRole("button", { name: /Reviewed/ }).click();
  await expect(editor.getByLabel("Applicability Art. 5", { exact: true })).toHaveCount(0);
  await expect(editor.getByLabel("Applicability Art. 26", { exact: true })).toHaveCount(0);
});

test("a bookmarked article has a stable reading URL, correct metadata and a related article", async ({ page }) => {
  await page.addInitScript(() => {
    const base = { topicId: "fixture-category", status: "published", contentType: "article", tags: ["resilience"], authorName: "X1", body: "Editorial test content.", publishedAt: "2026-12-01T17:00:00Z" };
    localStorage.setItem("arharif-local-content", JSON.stringify([
      { ...base, id: "fixture-featured", slug: "feature-audit", title: "Featured editorial audit", featured: true },
      { ...base, id: "fixture-related", slug: "related-audit", title: "Related editorial audit" },
      { ...base, id: "fixture-draft", slug: "private-audit", title: "Private draft", status: "draft" },
    ]));
  });
  await page.goto("/insights-innovation");
  await page.getByRole("button", {name:"Bookmark Featured editorial audit"}).click();
  await page.getByRole("button", {name:"Bookmarks (1)",exact:true}).click();
  await expect(page.getByRole("heading", {name:"Bookmarked articles"})).toBeVisible();
  await expect(page.locator(".editorial-card")).toHaveCount(1);
  await page.getByRole("link", {name:/Featured editorial audit/}).click();
  await expect(page).toHaveURL(/\/insights-innovation\/read\/\?article=feature-audit$/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/read\/\?article=feature-audit$/);
  await expect(page.getByRole("heading", {name:"Featured editorial audit"})).toBeVisible();
  await expect(page.getByText("1 Dec 2026", {exact:true})).toBeVisible();
  await expect(page.locator(".article-related").getByRole("link", {name:"Related editorial audit"})).toBeVisible();
  await expect(page.getByText("Private draft", {exact:true})).toHaveCount(0);
  const response = await page.reload();
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("button", {name:"Remove bookmark for Featured editorial audit"})).toBeVisible();
});
