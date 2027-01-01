import {test,expect} from "@playwright/test"
import {readFile} from "node:fs/promises"
test("Portfolio selection and executive measures export the displayed data",async({page})=>{
 const path="/x1-academic/?standard=itgc&mode=demo&case=practice-v4&desk="
 await page.goto(path+"roadmap")
 await page.getByLabel("Strategic focus").selectOption({index:1})
 const download=async(re:RegExp)=>{
  const file=page.waitForEvent("download")
  await page.getByRole("button",{name:re}).click()
  return JSON.parse(await readFile(await(await file).path(),"utf8"))
 }
 const data=await download(/Export .*portfolio actions/)
 expect(data.actions.length).toBeGreaterThan(0)
 expect(data.actions.every((a:any)=>JSON.stringify([a.programme,a.initiative])===data.filters.initiative)).toBe(true)
 await expect(page.locator(".years")).toContainText("2028")
 await page.goto(path+"cfo")
 await expect(page).toHaveURL(/desk=board/)
 const report=await download(/Export five perspectives/)
 expect(report.views).toHaveLength(5)
 await expect(page.locator(".council strong")).toHaveText(report.views.map((v:any)=>v.measure))
})

test("Boardroom funding requests stay keyboard accessible at phone width", async ({page})=>{
  await page.setViewportSize({width:360,height:860})
  await page.goto("/x1-academic/?desk=board")
  await expect(page.getByText("No open funding requests in this selection.")).toBeVisible()
  await page.goto("/x1-academic/?standard=itgc&mode=demo&case=practice-v4&desk=board")
  const region=page.getByRole("region",{name:"Open funding requests"})
  await expect(region).toHaveAttribute("tabindex","0")
  await region.focus()
  await expect(region).toBeFocused()
  await page.keyboard.press("ArrowRight")
  await expect.poll(()=>region.evaluate(node=>node.scrollLeft)).toBeGreaterThan(0)
})
