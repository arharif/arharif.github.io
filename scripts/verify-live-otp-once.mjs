import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";

const production = "https://arharif.github.io";
const expected = "9f8a6c592558ddf37cc4186ad42ca985051b32dc";
const deployment = await fetch(production + "/deployment.json?revision=" + expected);
assert.ok(deployment.ok);
assert.equal((await deployment.json()).commit, expected);

const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto(production + "/admin/");
  await expect(page).toHaveURL(/\/login\/?$/);
  await expect(page.getByLabel("Email address")).toBeVisible();
  await expect(page.locator("input[type=password]")).toHaveCount(0);
  await expect(page.getByRole("button", {name:"Send code", exact:true})).toBeVisible();
  console.log("Verified the deployed email-only sign-in and private Studio redirect.");

  const recipients = ["x731072000@gmail.com", "rharifanass@gmail.com"];
  for (const [index, address] of recipients.entries()) {
    await page.goto(production + "/login/");
    const pending = page.waitForResponse(response =>
      new URL(response.url()).pathname === "/auth/v1/otp" && response.request().method() === "POST",
    );
    await page.getByLabel("Email address").fill(address);
    await page.getByRole("button", {name:"Send code", exact:true}).click();
    const response = await pending;
    console.log("Supabase OTP email request slot", index + 1, "HTTP", response.status());
    assert.ok(response.ok(), "The hosted mail request did not succeed.");
    await expect(page.getByLabel("Verification code")).toBeVisible();
    await expect(page.getByRole("button", {name:"Resend in",exact:false})).toBeDisabled();
    await page.getByRole("button", {name:"Use a different email",exact:true}).click();
  }
  await page.goto(production + "/insights-innovation/");
  await expect(page.locator(".editorial-card").first()).toBeVisible();
  assert.ok(await page.locator(".editorial-card").count() >= 6);
  console.log("Verified public production articles rendered from the live CMS.");
} finally {
  await browser.close();
}
