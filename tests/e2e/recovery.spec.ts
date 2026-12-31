import { test,expect } from "@playwright/test"
import {readFile} from "node:fs/promises"
import {rooms} from "../../src/academic/pro/labIndex"
import {frameworkIds} from "../../src/academic/console/editions"
test.use({reducedMotion:"reduce"})

test("Learning archive preserves exact historical payloads without unrelated browser data",async({page})=>{
 const records=[
  "journal:v1:network","lab:1:twins","pro:pass:score","experiences:v1:decisions","studio:old",
  "academy:v1:nist-csf-2:0","academic:case:v1:itgc","short-labs:1","pro:crisis:v1","office:v1","missions:1:atlas","simulation:1:model"
 ].map((suffix,i)=>({key:"x1:"+suffix,raw:i%2?"{truncated":JSON.stringify({record:"Legacy work · "+i})}))
 await page.goto("/")
 await page.evaluate(rows=>{
  for(const row of rows)localStorage.setItem(row.key,row.raw)
  localStorage.setItem("unrelated","private sentinel")
 },records)
 await page.goto("/x1-academic/?desk=academy&standard=nist-csf-2&item=0")
 await expect(page.locator(".course")).toBeVisible()
 await page.goto("/x1-academic/?desk=workspaces")
 await page.getByText("Download earlier learning records").click()
 const download=page.waitForEvent("download")
 await page.getByText("Export learning archive").click()
 const raw=await readFile(await (await download).path(),"utf8")
 expect(raw).not.toContain("private sentinel")
 expect(JSON.parse(raw).records).toEqual(expect.arrayContaining(records))
 expect(await page.evaluate(rows=>rows.every(r=>localStorage.getItem(r.key)===r.raw),records)).toBe(true)
})

for(const id of ["office",...rooms.map(r=>r[0])])test("Unreadable checkpoint stays recoverable · "+id,async({page})=>{
 const key=id==="office"?"x1:office:v1":"x1:simulation:1:"+id
 const bad='{"version":1,"unfinished":'
 await page.goto("/")
 await page.evaluate(([k,s])=>localStorage.setItem(k,s),[key,bad])
 await page.goto("/x1-academic/?desk=labs&item="+(id==="office"?"network":id))
 if(id==="office")await page.locator(".packet-practice > summary").click()
 await expect(page.getByRole("alert").filter({hasText:/cannot be read/})).toBeVisible()
 const download=page.waitForEvent("download")
 await page.getByRole("button",{name:"Export original"}).click()
 expect(JSON.parse(await readFile(await (await download).path(),"utf8"))).toBe(bad)
 const restart=page.getByRole("button",{name:"Archive and restart",exact:true})
 page.once("dialog",d=>d.dismiss())
 await restart.click()
 expect(await page.evaluate(k=>localStorage.getItem(k),key)).toBe(bad)
 page.once("dialog",d=>d.accept())
 await restart.click()
 await expect(page.locator(id==="office"?"#networking select":".simulator select").first()).toBeVisible()
 expect(await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith("x1:journal:v1:")).map(k=>localStorage.getItem(k)))).toContain(bad)
})
for(const [alias,desk] of Object.entries({
 "tool-executive":"board","tool-brief":"board","tool-bench":"assess","tool-scope":"scope",
 "tool-evidence":"evidence","tool-matrix":"risks","tool-risk":"risks","tool-planner":"plan",
 "tool-atlas":"learn","tool-cases":"learn",ratings:"assess",maturity:"board",monitor:"board",
 delivery:"plan",implement:"plan","tool-profile":"assess","tool-assurance":"evidence",
 "tool-governance":"scope","tool-graph":"learn","tool-flow":"scope","tool-experiment":"labs"
}))test("Historical tool opens its current destination without changing project · "+alias,async({page})=>{
 const query="&standard=pci-dss&mode=demo&case=practice-v4"
 await page.goto("/x1-academic/?desk="+alias+query)
 await expect(page).toHaveURL("/x1-academic/?desk="+desk+query)
 await expect(page.locator("main h1").first()).toBeVisible()
 await page.reload()
 await expect(page.locator(desk==="labs"?".lab-list":".context")).toBeVisible()
 expect(await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.endsWith("-work")))).toEqual([])
})
for(const f of frameworkIds)test("Course, assessment and report bookmarks preserve framework and explicit personal mode · "+f,async({page})=>{
 await page.goto("/")
 await page.evaluate(id=>localStorage.setItem("x1-academic-console-v1-"+id,"demo"),f)
 for(const [path,selector] of [["standards",".course"],["assess",".assessment-register"],["report",".council"]]){
  await page.goto("/x1-academic/"+path+"?standard="+f+"&mode=work")
  await expect(page.locator(selector).first()).toBeVisible()
  await expect(page.locator(".context")).not.toContainText("Fictional demo")
  const params=new URL(page.url()).searchParams
  expect(params.get("standard")).toBe(f)
  expect(params.get("mode")).toBe("work")
 }
})
