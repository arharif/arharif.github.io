import {test,expect} from "@playwright/test"
test.use({hasTouch:true,viewport:{width:390,height:844},reducedMotion:"reduce"})
for(const [i,id] of ["cyber-city-guardian","network-architect","packet-courier","logic-chamber","resilience-rescue","memory-matrix"].entries()){
 test("Mobile mission checkpoint "+id,async({page})=>{
  const button=(name:string)=>page.getByRole("button",{name,exact:true})
  await page.goto("/games/?game="+id)
  await page.locator("select[name=view]").selectOption("lite")
  await button("Start game").tap()
  const board=page.locator(".cw-flat button")
  await expect(board.first()).toBeVisible()
  await button("Pause").tap()
  await expect(board.first()).toBeDisabled()
  await button("Continue play").tap()
  if(i===5)await button("Hide pattern").tap()
  else {
   await board.nth(i===0?1:0).tap()
   if(i===0)await page.locator(".cw-go").tap()
  }
  await expect(button("Undo")).toBeEnabled()
  await page.reload()
  await expect(button("Undo")).toBeEnabled()
  await button("Undo").press("Enter")
  await expect(button("Undo")).toBeDisabled()
  await button("Restart").tap()
  await expect(board.first()).toBeEnabled()
  await expect(page.locator(".palette-picker")).toHaveCount(0)
 })
}
