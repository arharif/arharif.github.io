import {test,expect} from "@playwright/test"

test("2048 save acknowledgement and restored tiles",async({page})=>{
 await page.setViewportSize({width:390,height:844})
 await page.goto("/games/")
 await page.getByRole("button",{name:"Play 2048",exact:true}).click()
 const frame=page.frameLocator('iframe[title="2048 puzzle"]')
 const tiles=frame.locator(".tile")
 await expect(tiles).toHaveCount(2)
 const key="x1:arcade:2048:v1"
 const read=()=>page.evaluate(k=>localStorage.getItem(k),key)
 await expect.poll(read).toBeTruthy()
 const original=await read()
 await frame.locator(".game-container").click()
 for(const name of ["ArrowDown","ArrowLeft","ArrowUp","ArrowRight"])await page.keyboard.press(name)
 // Flush the frame's postMessage queue before reading the parent's slot.
 await page.evaluate(()=>{
  const source=document.querySelector<HTMLIFrameElement>('iframe[title="2048 puzzle"]')!.contentWindow
  function ack(e:MessageEvent){
   if(e.source===source && e.data==="end-of-test-input"){
    document.body.dataset.inputProcessed="yes"
    window.removeEventListener("message",ack)
   }
  }
  window.addEventListener("message",ack)
 })
 await frame.locator("body").evaluate(()=>parent.postMessage("end-of-test-input","*"))
 await expect(page.locator("body")).toHaveAttribute("data-input-processed","yes")
 const stored=await read()
 expect(stored).not.toEqual(original)
 const {grid,score}=JSON.parse(stored!).state
 await page.reload()
 const occupied=grid.cells.flat().filter(Boolean)
 await expect(tiles).toHaveCount(occupied.length)
 for(const {position:{x,y},value} of occupied){
  await expect(frame.locator(".tile-position-"+(x+1)+"-"+(y+1)+" .tile-inner")).toHaveText(String(value))
 }
 expect(await frame.locator(".score-container").evaluate(n=>n.firstChild!.textContent)).toEqual(String(score))
 expect(await read()).toEqual(stored)
 expect(await frame.locator("body").evaluate(()=>{
  try{return !!parent.localStorage}catch{return false}
 })).toBe(false)
 await frame.getByText("New Game").click()
 await expect(tiles).toHaveCount(2)
 await page.getByText("Close game").click()
 await expect(page.locator(".open-puzzle")).toHaveCount(0)
})
