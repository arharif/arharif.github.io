import {test,expect,type Page} from "@playwright/test"
import {readFile} from "node:fs/promises"
import ExcelJS from "exceljs"
import {frameworkIds} from "../../src/academic/console/editions"
import type {Project} from "../../src/academic/console/project"

test.use({reducedMotion:"reduce"})
async function download(page:Page,name:string){
 const file=page.waitForEvent("download")
 await page.getByRole("button",{name,exact:true}).click()
 return (await file).path()
}
const answers: Record<string,number> = {"nist-csf-2":5,"iso-27001":5,"pci-dss":9,"nist-800-53":8,dora:150,gdpr:14,"eu-ai-act":28,"nist-ai-rmf":10,"iso-22301":22,itgc:8,"soc-2":2}
for(const [i,f] of frameworkIds.entries()){
 const route="/x1-academic/?standard="+f+"&mode=demo&case=practice-v4&desk="
 test("Practical calculation and worked decision · "+f,async({page})=>{
  await page.goto("/x1-academic/course/"+f+"/")
  await page.locator(".course aside button:not(:last-child)").last().click()
  const field=page.getByLabel("Your calculation")
  const check=page.getByRole("button",{name:"Check calculation"})
  await field.fill("-1")
  await check.click()
  await expect(page.getByText(/Recheck the population/)).toBeVisible()
  await field.fill(String(answers[f]))
  await check.click()
  await expect(page.locator(".course section [role=status]")).toContainText("Correct.")
  await page.getByText("Worked solution and decision").click()
  await expect(page.locator(".course section details[open] p")).toHaveCount(2)
 })
 test("Workbook reconciles edited exposure, tickets and finance · "+f,async({page})=>{
  test.setTimeout(90000)
  await page.setViewportSize({width:[390,768,1440][i%3],height:900})
  await page.goto(route+"risks")
  const owner=page.getByLabel("Owner",{exact:true})
  await owner.fill("=1+1")
  await page.getByText("Save risk",{exact:true}).click()
  await expect(page.getByText("Risk saved",{exact:true})).toBeVisible()
  await page.reload()
  await expect(owner).toHaveValue("=1+1")
  const data:Project=JSON.parse(await readFile(await download(page,"Backup"),"utf8"))
  expect(data.framework).toBe(f)
  expect(data.risks).toHaveLength(66)
  expect(new Set(data.risks.map(x=>x.dueDate?.slice(0,4)))).toEqual(new Set(["2026","2027","2028"]))
  await page.goto(route+"board")
  const book=new ExcelJS.Workbook()
  await book.xlsx.readFile(await download(page,"Excel workpapers"))
  const register=book.getWorksheet("Risk register")!
  expect(register.rowCount).toBe(67)
  for(const [n,x] of data.risks.entries()){
    const row=register.getRow(n+2)
    expect(row.getCell(1).text).toBe(x.id)
    expect(row.getCell(11).value).toBe(x.residualLikelihood*x.residualImpact)
    expect(row.getCell(15).text).toBe(x.dueDate)
  }
  expect(register.getCell("G2").value).toBe("'=1+1")
  expect(register.getCell("G2").formula).toBeUndefined()
  expect(book.getWorksheet("Programme finance")!.getCell("C2").value).toBe(data.programmeFinance!.approved)
  expect(book.getWorksheet("Engagement")!.rowCount).toBe(1+data.engagement!.tasks.length)
  expect(book.getWorksheet("Accepted exposure")!.rowCount).toBe(1+data.risks.filter(x=>x.status==="Accepted").length)
 })
}
