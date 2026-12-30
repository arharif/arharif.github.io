const {chromium}=require(process.cwd()+'/node_modules/playwright')
;(async()=>{
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox']})
for(const width of [360,1440])for(const path of ['/','/x1-academic/','/x1-academic/?desk=labs','/games/'])for(let n=0;n<3;n++)for(const port of (n%2?[4174,4175]:[4175,4174])){
 const ctx=await browser.newContext({viewport:{width,height:920},reducedMotion:"reduce",serviceWorkers:"block",hasTouch:width===360});
 await ctx.addInitScript(()=>{
 window.metrics={lcp:null,cls:0}
 new PerformanceObserver(l=>l.getEntries().forEach(e=>metrics.lcp=e.startTime)).observe({type:"largest-contentful-paint",buffered:true})
 new PerformanceObserver(l=>l.getEntries().forEach(e=>{if(!e.hadRecentInput)metrics.cls+=e.value})).observe({type:"layout-shift",buffered:true})
 })
 const p=await ctx.newPage()
 if(width===360){
   const cdp=await ctx.newCDPSession(p)
   await cdp.send('Network.enable')
   await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:70,downloadThroughput:625000,uploadThroughput:125000})
 }
 await p.goto('http://127.0.0.1:'+port+path)
 await p.locator("main").first().waitFor()
 await p.evaluate(()=>document.fonts.ready)
 await p.waitForTimeout(1250)
 const nav=await p.evaluate(()=>({...metrics,load:Math.round(performance.getEntriesByType("navigation")[0].loadEventEnd),bytes:performance.getEntriesByType("resource").reduce((n,e)=>n+e.transferSize,0)}))
 let interaction=null
 if(path==="/games/"){
   const input=p.getByLabel("Search games")
   await input.waitFor()
   const start=Date.now()
   await input.fill("neon racing")
   await p.locator(".pv-card").nth(1).waitFor({state:"hidden"})
   await p.getByRole("button",{name:"Play Neon Racing",exact:true}).waitFor()
   interaction=Date.now()-start
 }
 console.log(JSON.stringify({path,port,n,width,...nav,filterMs:interaction}))
 await ctx.close()
}
await browser.close()
})().catch(e=>{console.error(e);process.exit(1)})
