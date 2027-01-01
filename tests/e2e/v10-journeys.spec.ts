import {test,expect} from "@playwright/test";
import {STANDARD_CINEMATIC_MS, GAME_CINEMATIC_MS} from "../../src/lib/cinema";

for (const [route, title] of [["games","X1 Arcade"],["insights","Insights & Innovation"]]) {
  test("Timed gateway and replay · "+title,async({page})=>{
    expect(STANDARD_CINEMATIC_MS).toBe(10000);
    await page.clock.install({time:new Date("2027-01-01T12:00:00Z")});
    await page.goto("/");
    await page.clock.pauseAt(new Date("2027-01-01T12:01:00Z"));
    const scene=page.locator(".journey-modal[open]");
    await page.locator(".dest-"+route).evaluate((el:HTMLElement)=>el.click());
    await expect(scene.locator(".journey-brand")).toHaveText(title);
    await page.clock.fastForward(9999);
    await expect(scene).toHaveCount(1);
    await page.clock.fastForward(1);
    await expect(scene).toHaveCount(0);
    const trigger=page.getByRole("button",{name:"Replay introduction"});
    await trigger.evaluate((el:HTMLElement)=>el.click());
    await expect(scene).toHaveCount(1);
    await page.keyboard.press("Escape");
    await page.clock.runFor(50);
    await expect(scene).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });
}
test("World introduction keeps four captions and the optional launch path",async({page})=>{
  expect(GAME_CINEMATIC_MS).toBe(15000);
  await page.addInitScript(()=>localStorage.setItem("x1:scene:tour","2d"));
  await page.clock.install({time:new Date("2027-01-01T12:00:00Z")});
  await page.goto("/world-tour/");
  const watch=page.getByRole("button",{name:/Watch introduction/});
  await expect(watch).toBeVisible();
  await page.clock.pauseAt(new Date("2027-01-01T12:01:00Z"));
  await watch.evaluate((el:HTMLElement)=>el.click());
  const film=page.locator(".tour-film");
  for(const [i,caption] of ["A message","Meet the witnesses","What can","Protect the residents"].entries()){
    if(i)await page.clock.fastForward(3750);
    await expect(film).toContainText(caption);
  }
  await page.clock.fastForward(3749);
  await expect(film).toHaveCount(1);
  await page.clock.fastForward(1);
  await expect(film).toHaveCount(0);
  await expect(watch).toBeFocused();
  await watch.evaluate((el:HTMLElement)=>el.click());
  await page.keyboard.press("Escape");
  await expect(film).toHaveCount(0);
  await page.emulateMedia({reducedMotion:"reduce"});
  await watch.evaluate((el:HTMLElement)=>el.click());
  await expect(film).toHaveCount(0);
});
