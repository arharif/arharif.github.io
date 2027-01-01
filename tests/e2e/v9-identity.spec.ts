import { test, expect } from "@playwright/test";
test("Signature White Lines default, label-free swatches and optional motion", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute(
    "data-palette",
    "elite-white",
  );
  const open = page.getByLabel("Open theme selector");
  await open.click();
  await expect(page.getByRole("menuitemradio")).toHaveCount(9);
  await expect(page.getByRole("menu")).toHaveText("");
  await page.getByLabel("Activate Creative Noir").click();
  const light = page.locator(".pointer-light");
  if (
    await page.evaluate(
      () =>
        matchMedia(
          "(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)",
        ).matches && !navigator.maxTouchPoints,
    )
  ) {
    await page.mouse.move(170, 155);
    await expect(light).toHaveCSS("pointer-events", "none");
    await open.click();
    await page.getByLabel("Pointer light").click();
    await page.reload();
    await expect(light).toHaveCount(0);
    await open.click();
    await page.getByLabel("Pointer light").click();
    await expect(light).toHaveCount(1);
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(light).toHaveCount(0);
});
test("Three plus links on touch without an ambient layer", async ({
  browser,
  baseURL,
}) => {
  const p = await browser.newPage({
    baseURL,
    viewport: { width: 320, height: 700 },
    hasTouch: true,
  });
  await p.addInitScript(() => localStorage.setItem("theme", "creative-noir"));
  await p.goto("/x1-academic/");
  await expect(p.locator(".front-doors a")).toHaveCount(3);
  for (const label of ["Frameworks Explore 11 courses and guided cases", "Cyber Labs Practise in isolated simulations", "Workspaces Create, resume or recover a project"]) {
    await expect(p.getByRole("link", { name: label, exact: true })).toHaveCount(1);
  }
  await expect(p.locator(".pointer-light")).toHaveCount(0);
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await p.close();
});
