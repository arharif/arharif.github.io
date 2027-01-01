import {test,expect} from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

for(const path of ["/personal/", "/professional/"]){
  test("Article cards expose a single native destination "+path,async({page})=>{
    await page.goto(path);
    const links=page.locator("a.content-card-clickable");
    await expect(links.first()).toBeVisible();
    for(const link of await links.all()){
      await expect(link.locator("button,a,[tabindex]")).toHaveCount(0);
      await expect(link).toHaveAccessibleName(new RegExp(
        (await link.locator("h3").innerText()).replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),"i"
      ));
      await expect(link).toHaveAttribute("href",/^\/(?:professional\/topic\/\?topic=|insights-innovation\/read\/\?article=)/);
    }
    const {violations}=await new AxeBuilder({page})
      .withRules(["label-content-name-mismatch","nested-interactive","link-name"]).analyze();
    expect(violations).toEqual([]);
    const target=new URL((await links.first().getAttribute("href"))!,page.url());
    await links.first().press("Enter");
    await expect(page).toHaveURL(target.href);
    await page.goBack();
    await expect(links.first()).toBeVisible();
  });
}
