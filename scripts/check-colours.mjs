// Run against a staged site. Report actual CSS colours, including pseudo-elements.
import { chromium } from "playwright";
const browser = await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const root="/x1-academic/";
const paths=["/", "/login/", "/search/", "/trust/", "/insights-innovation/", "/professional/", "/personal/",root,
  ...["agent","network","model","pipeline"].map(id=>root+"?desk=labs&item="+id),
  ...["frameworks","learn","plan","scope","assess","evidence","risks","roadmap","board"].map(d=>root+"?standard=nist-csf-2&case=practice-v4&mode=demo&desk="+d)];
async function sample(page,path,width,state){
  const result=await page.evaluate(()=>{
    const found=new Set();
    for(const el of document.querySelectorAll("body,body *")){
      if(!el.getClientRects().length || el.closest(".palette-menu .theme-swatch") && getComputedStyle(el.closest(".theme-swatch")).filter==="grayscale(1)")continue;
      for(const pseudo of [null,"::before","::after"]){
        const s=getComputedStyle(el,pseudo);
        if(pseudo && ["none","normal"].includes(s.content))continue;
        for(const p of ["color","background-color","background-image","box-shadow","text-shadow","fill","stroke","accent-color","outline-color","border-top-color","border-bottom-color","border-left-color","border-right-color"]){
          if((p.startsWith("border")||p==="outline-color")&&s.getPropertyValue(p.replace("color","width"))==="0px")continue;
          for(const [,r,g,b] of s.getPropertyValue(p).matchAll(/rgba?\((\d+), (\d+), (\d+)/g)){
            if(+b>+r && +b>=+g)found.add([el.tagName,el.classList.value,pseudo,p,r,g,b].join(" "));
          }
        }
      }
    }
    return {leaks:[...found],overflow:document.documentElement.scrollWidth-innerWidth};
  });
  console.log(JSON.stringify({width,path,state,...result}));
  if(result.leaks.length||result.overflow>0)process.exitCode=1;
}
try{
  for(const width of [390,1440]){
    const page=await browser.newPage({viewport:{width,height:860},hasTouch:width===390,reducedMotion:"reduce"});
    for(const path of paths){
      const response=await page.goto("http://127.0.0.1:4174"+path);
      if(!response.ok()) throw Error(path+" HTTP "+response.status());
      await page.locator("h1").first().waitFor({timeout:8000});
      await page.evaluate(()=>document.fonts.ready);
      await page.waitForTimeout(200);
      await sample(page,path,width,"initial");
      if(path==="/"){
        for(const name of ["Open theme selector","Open X1 assistant"]){
          const trigger=page.getByRole("button",{name});
          await trigger.focus();
          await trigger.press("Enter");
          await page.waitForTimeout(300);
          await sample(page,path,width,name);
          await page.keyboard.press("Escape");
        }
      }
    }
    await page.close();
  }
}finally{await browser.close()}
