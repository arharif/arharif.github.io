import {test, expect} from "@playwright/test";
import {palettes,paletteFinishes,defaultTheme} from "../../src/lib/palettes";

test("White Lines ordinary colours and rendered chart surfaces",async({page})=>{
  expect(palettes[defaultTheme][0]).toBe("Signature White Lines");
  for(const hex of [...palettes[defaultTheme],...paletteFinishes[defaultTheme]].filter(x=>x.startsWith("#"))){
    expect(new Set(hex.slice(1,7).match(/../g)).size).toBe(1);
  }
  await page.emulateMedia({reducedMotion:"reduce"});
  test.setTimeout(90000);
  for(const url of ["/","/login/","/insights-innovation/","/x1-academic/",...["frameworks","labs&item=agent","learn","plan","scope","assess","evidence","risks","roadmap","board"].map(d=>"/x1-academic/?standard=nist-csf-2&case=practice-v4&mode=demo&desk="+d)]){
    await page.goto(url);
    await page.locator("h1").first().waitFor();
    await page.evaluate(()=>document.fonts.ready);
    const leaks=await page.evaluate(()=>{
      const result=new Set<string>();
      for(const el of document.querySelectorAll("body *")){
        if(!el.getClientRects().length)continue;
        const style=getComputedStyle(el);
        for(const property of ["color","background-color","border-top-color","box-shadow","fill","stroke"]){
          if(property==="border-top-color" && style.borderTopWidth==="0px")continue;
          for(const [,r,g,b] of style.getPropertyValue(property).matchAll(/rgba?\((\d+), (\d+), (\d+)/g)){
            if(+b>+r && +b>=+g)result.add([el.tagName,el.classList.value,property,r,g,b].join(" "));
          }
        }
      }
      return [...result];
    });
    expect(leaks,url).toEqual([]);
  }
});

test("The assistant uses neutral elevation in White Lines", async ({page})=>{
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/");
  await page.getByLabel("Open X1 assistant").click();
  const panel=page.locator(".assistant-panel");
  await expect(panel).toBeVisible();
  const shadow=await panel.evaluate(el=>getComputedStyle(el).boxShadow);
  for (const [,red,green,blue] of shadow.matchAll(/rgba?\((\d+), (\d+), (\d+)/g)){
    expect(red).toEqual(green);
    expect(red).toEqual(blue);
  }
});
