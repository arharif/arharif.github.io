import { test, expect } from "@playwright/test"
import AxeBuilder from "@axe-core/playwright"
import {missions,flatten} from "../../src/academic/pro/missions"
import {modules,working} from "../../src/academic/pro/officeModel"
test.use({viewport:{width:390,height:844},hasTouch:true,reducedMotion:"reduce"})
const routes:Record<string,string>={atlas:"knowledge-atlas",field:"field-missions",decision:"decision-lab",assurance:"evidence-passport",executive:"boardroom",crisis:"crisis-room",twins:"industry-twins"}
for(const m of missions)test(m.name+" · retired URL, wrong, partial, undo, complete, reload and reset",async({page})=>{
 test.setTimeout(60000)
 await page.goto(routes[m.id]?"/"+routes[m.id]+"/":"/x1-academic/?desk="+m.id)
 const box=page.locator(".challenge"),status=box.getByRole("status")
 await expect(box.locator("header")).toBeVisible()
 expect(await box.locator("header").evaluate(el=>el.getBoundingClientRect().bottom<=el.nextElementSibling!.getBoundingClientRect().top+1)).toBe(true)
 await expect(box).toContainText(m.name)
 const settings=box.locator(".mission-space > div > div > .formgrid select")
 const values=flatten(m).map(()=>0)
 let offset=0
 for(const [i,step] of m.steps.entries()){
  const run=box.getByRole("button",{name:"Validate step "+(i+1)})
  await run.press("Enter")
  await expect(status).toContainText("Retry")
  const candidates=step[2].reduce<number[][]>((a,f)=>a.flatMap(v=>f.slice(1).map((_,k)=>[...v,k+1])),[[]])
  const choice=candidates.find(v=>{values.splice(offset,v.length,...v);return m.run(values)[0].slice(0,i+1).every(Boolean)})!
  await settings.first().selectOption(String(choice[0]))
  if(choice.length>1){
   await run.tap()
   await expect(status).toContainText("Retry")
  }
  if(!i){
   await box.getByText("Hint",{exact:true}).click()
   await box.getByRole("button",{name:"Undo"}).tap()
   await expect(settings.first()).toHaveValue("0")
   await settings.first().selectOption(String(choice[0]))
   await page.reload()
   await expect(settings.first()).toHaveValue(String(choice[0]))
  }
  for(let j=1;j<choice.length;j++)await settings.nth(j).selectOption(String(choice[j]))
  await run.tap()
  await expect(status).toContainText("Validated")
  offset+=choice.length
 }
 await page.reload()
 await expect(box).toContainText("Mission complete")
 page.once("dialog",d=>d.accept())
 await box.getByRole("button",{name:"Reset"}).tap()
 await expect(settings.first()).toHaveValue("0")
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
 const issues=await new AxeBuilder({page}).include(".challenge").withTags(["wcag2a","wcag2aa","wcag21aa","wcag22aa"]).analyze()
 expect(issues.violations.map(v=>[v.id,v.nodes.map(n=>n.target)])).toEqual([])
})
test("Networking · ten progressive configurations",async({page})=>{
 await page.goto("/x1-academic/?desk=network")
 const box=page.locator("#networking"),run=box.getByText("Validate configuration")
 for(const [i,[,,,keys]] of modules.entries()){
  await run.tap()
  await expect(box.getByRole("status").last()).toContainText("Retry")
  for(const [j,k] of keys.entries())await box.locator("select").nth(j).selectOption(String(working[k]))
  await run.press("Enter")
  await expect(box.getByRole("status").last()).toContainText("Validated")
  if(i<9)await box.getByText("Next lesson").click()
 }
 await page.reload()
 await run.tap()
 await expect(box.getByRole("status").last()).toContainText("Validated")
})
