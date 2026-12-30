const {chromium}=require(process.cwd()+'/node_modules/playwright'),{AxeBuilder}=require(process.cwd()+'/node_modules/@axe-core/playwright')
;(async()=>{
let b=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox']})
const fs=['nist-csf-2','iso-27001','pci-dss','nist-800-53','dora','gdpr','eu-ai-act','nist-ai-rmf','iso-22301','itgc','soc-2']
let errors=0
for(const [i,f] of fs.entries()){
const width=[360,390,768,1024,1440][i%5]
const ctx=await b.newContext({viewport:{width,height:900},reducedMotion:"reduce",hasTouch:width<800})
let p=await ctx.newPage()
const theme=['diplomatic-ivory','sovereign-navy','imperial-gold','emerald-accord','royal-amethyst','obsidian-graphite'][i%6]
await ctx.addInitScript(t=>localStorage.setItem('theme',t),theme)
for(const [desk,sel] of Object.entries({learn:'.course',plan:'.timeline',scope:'.editable',assess:'.assessment-register',evidence:'.connected-register',risks:'.matrix',roadmap:'.delivery-lanes',board:'.brief-priorities'})){
 await p.goto('http://127.0.0.1:4174/x1-academic/?desk='+desk+'&standard='+f+'&mode=demo&case=practice-v4')
 await p.locator(sel).first().waitFor()
 if(desk==='board'&&i%2)await p.getByRole('button',{name:'CISO analysis'}).click()
 await p.evaluate(()=>document.fonts.ready)
 const actual=await p.evaluate(()=>document.documentElement.scrollWidth)
 const findings=await new AxeBuilder({page:p}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze()
 if(actual>width||findings.violations.length)errors++
 console.log(f,desk,width,theme,actual,JSON.stringify(findings.violations.map(v=>[v.id,v.nodes.length,v.nodes[0].target,v.nodes[0].failureSummary])))
}
await ctx.close()
}
await b.close()
console.log('Screens with findings',errors)
if(errors)process.exitCode=1
})().catch(e=>{console.error(e);process.exit(1)})
