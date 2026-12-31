import { test, expect } from "@playwright/test"
import {rooms,destination} from "../../src/academic/pro/labIndex"
import {missions,flatten} from "../../src/academic/pro/missions"
import {modules,working} from "../../src/academic/pro/officeModel"
test.use({viewport:{width:390,height:844},hasTouch:true,reducedMotion:"reduce"})
const routes:Record<string,string>={atlas:"knowledge-atlas",field:"field-missions",decision:"decision-lab",assurance:"evidence-passport",executive:"boardroom",crisis:"crisis-room",twins:"industry-twins"}
for(const m of missions)test(m.name+" · compatibility URL and saved checkpoint",async({page})=>{
 const key="x1:missions:1:"+m.id
 const raw=JSON.stringify({version:1,values:flatten(m).map(()=>1)})
 await page.goto("/")
 await page.evaluate(([key,value])=>localStorage.setItem(key,value),[key,raw])
 const target=destination(m.id)!
 await page.goto(routes[m.id]?"/"+routes[m.id]+"/":"/x1-academic/?desk="+m.id)
 if(m.id==="executive")await expect(page).toHaveURL(/desk=board/)
 else await expect(page).toHaveURL(new RegExp("desk=labs&item="+target))
 await page.goto("/x1-academic/?desk=labs&item="+m.id)
 await expect(page).toHaveURL(new RegExp("desk=labs&item="+target))
 await expect(page.locator(".challenge")).toContainText(rooms.find(r=>r[0]===target)![1])
 await page.locator(".challenge select").first().selectOption("1")
 await page.reload()
 await expect(page.locator(".challenge select").first()).toHaveValue("1")
 expect(await page.evaluate(k=>localStorage.getItem(k),key)).toBe(raw)
})
test("Networking · ten progressive configurations",async({page})=>{
 await page.goto("/x1-academic/?desk=network")
 await page.locator(".packet-practice > summary").tap()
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
 await page.locator(".packet-practice > summary").tap()
 await run.tap()
 await expect(box.getByRole("status").last()).toContainText("Validated")
})
