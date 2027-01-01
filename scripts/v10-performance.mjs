// Resolve targets from a fixed public list. Use an empty browser profile per URL.
import { chromium } from "playwright";
const remote=process.argv.includes("--production");
const origin=remote?"https://arharif.github.io":"http://127.0.0.1:4174";
const browser=await chromium.launch({
  executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
  proxy:remote&&process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY}:undefined
});
try{
  for (const width of [390,1440]) for(const path of ["/","/x1-academic/","/insights-innovation/","/games/","/x1-academic/?desk=labs&item=agent"]){
    const page=await browser.newPage({viewport:{width,height:890},hasTouch:width===390});
    await page.addInitScript(()=>{
      const m=window.metrics={lcp:null,cls:0,interactions:[]};
      let start=0,last=0,total=0;
      for(const type of ["largest-contentful-paint","layout-shift","event"]){
        new PerformanceObserver(list=>{
          for(const e of list.getEntries()){
            if(e.entryType==="largest-contentful-paint")m.lcp=e.startTime;
            if(e.entryType==="event"&&e.interactionId)m.interactions.push(e.duration);
            if(e.entryType!=="layout-shift"||e.hadRecentInput)continue;
            if(!last||e.startTime-start>5000||e.startTime-last>1000){
              total=0;start=e.startTime;
            }
            last=e.startTime;total+=e.value;m.cls=Math.max(m.cls,total);
          }
        }).observe({type,buffered:true,durationThreshold:16});
      }
    });
    try{
      for(const pass of ["cold","warm"]){
        const response=await page.goto(origin+path,{timeout:45000});
        if(!response.ok())throw Error("HTTP "+response.status());
        await page.locator("h1").first().waitFor({timeout:18000});
        await page.evaluate(()=>document.fonts.ready);
        await page.waitForTimeout(1200);
        const button=page.getByLabel(path==="/games/"?"Arcade settings":"Open theme selector",{exact:true});
        if(width===390)await button.tap({timeout:5000});else await button.click({timeout:5000});
        await page.waitForTimeout(500);
        const measures=await page.evaluate(()=>{
          const nav=performance.getEntriesByType("navigation")[0];
          return {...window.metrics,ttfb:nav.responseStart,load:nav.loadEventEnd,bytes:performance.getEntriesByType("resource").reduce((sum,r)=>sum+r.transferSize,nav.transferSize)};
        });
        console.log(JSON.stringify({origin,path,width,pass,...measures}));
      }
    } catch(e){
      console.log(JSON.stringify({origin,path,width,error:e.message.split("\n")[0]}));
      process.exitCode=1;
    } finally {await page.close()}
  }
}finally{await browser.close()}
