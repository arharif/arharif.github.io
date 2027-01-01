import {test,expect} from "@playwright/test"
import {readFile} from "node:fs/promises"
const url="/x1-academic/?standard=itgc&case=practice-v4&mode=demo&desk="
test.use({reducedMotion:"reduce"})
test("Kanban moves persist and respect undo",async({page})=>{
 await page.goto(url+"plan")
 const first=page.locator('[data-ticket="S1"]')
 const lane=(l:string)=>page.locator('[data-lane="'+l+'"]')
 await expect(lane("Backlog").locator(first)).toHaveCount(1)
 await first.getByRole("button").dragTo(lane("Blocked").locator("h3"))
 await expect(lane("Blocked").locator(first)).toHaveCount(1)
 await page.reload()
 await expect(lane("Blocked").locator(first)).toHaveCount(1)
 await first.locator("select").selectOption("0")
 await expect(lane("Backlog").locator(first)).toHaveCount(1)
 await page.getByText("Undo schedule edit").click()
 await expect(lane("Blocked").locator(first)).toHaveCount(1)
})
test("Assessment and evidence exports follow filters",async({page})=>{
 for(const desk of ["assess","evidence"]){
  await page.goto(url+desk)
  if(desk==="assess"){
   await page.locator(".outcome-grid summary").click()
   await page.locator(".outcome-grid button:enabled").first().click()
  }else await page.locator(".x1-tracking button").filter({hasText:"Missing reference"}).first().click()
  const button=page.getByRole("button",{name:/^Export \d+ (findings|evidence records)$/})
  const file=page.waitForEvent("download")
  await button.click()
  const record=JSON.parse(await readFile(await(await file).path(),"utf8"))
  expect(record.records.length).toEqual(Number((await button.innerText()).split(" ")[1]))
  if(desk==="assess"){
    expect(record.records.length).toBeGreaterThan(0)
    for(const row of record.records){expect(row.group).toBe(record.filters.domain);expect(row.state).toBe(record.filters.filter)}
  }else{
    expect(record.records.length).toEqual(await page.locator('[aria-label="Evidence records"] tbody tr').count())
    for(const row of record.records)expect(row.reference?.trim()).toBeFalsy()
  }
 }
})
