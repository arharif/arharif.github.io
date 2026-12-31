import {test,expect} from "@playwright/test"
import {readFile} from "node:fs/promises"
import {frameworkIds} from "../../src/academic/console/editions"
import type {Project} from "../../src/academic/console/project"
test.use({reducedMotion:"reduce"})
for(const f of frameworkIds){
 const base="/x1-academic/?standard="+f+"&mode=demo&case=practice-v4&desk="
 test("Register filters reconcile the selected record, status and export · "+f,async({page})=>{
  await page.goto(base+"risks")
  await expect(page.locator("#risk-results")).toContainText("66 risks")
  const read=async(label:string)=>{
   const file=page.waitForEvent("download")
   await page.getByRole("button",{name:label,exact:true}).click()
   return JSON.parse(await readFile(await (await file).path(),"utf8")).risks as Project["risks"]
  }
  const rows=await read("Export 66 risks")
  expect(new Set(rows.map(x=>x.threat)).size).toBe(66)
  for(const status of ["Closed","Accepted","Open"]){
   const selected=rows.filter(x=>x.status===status)
   expect(selected.length).toBeGreaterThan(0)
   await page.getByLabel("Risk status",{exact:true}).locator("a").filter({hasText:status+" ·"}).click()
   await expect(page.locator("#risk-results")).toContainText(status+" · "+selected.length+" risks")
   await expect(page.getByRole("textbox",{name:"Threat scenario",exact:true})).toHaveValue(selected[0].threat)
   expect(await read("Export "+selected.length+" risks")).toEqual(selected)
  }
 })
 test("Invalid acceptance and date changes cannot overwrite the saved record · "+f,async({page})=>{
  await page.goto(base+"risks")
  const status=page.getByRole("combobox",{name:"Status",exact:true})
  const save=page.getByRole("button",{name:"Save risk"})
  await status.selectOption("Accepted")
  await page.getByLabel("Acceptance rationale").fill("")
  await save.click()
  await expect(page.getByText(/Record an owner, review date and rationale/)).toBeVisible()
  await status.selectOption("Open")
  const due=page.getByLabel("Treatment due",{exact:true})
  const original=await due.inputValue()
  await due.fill("2025-01-01")
  await save.click()
  await expect(page.getByText(/Treatment cannot precede assessment/)).toBeVisible()
  await page.reload()
  await expect(due).toHaveValue(original)
  await expect(status).toHaveValue("Open")
 })
}
