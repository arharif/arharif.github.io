import {test,expect} from "@playwright/test";
import {frameworkIds} from "../../src/academic/console/editions";
import {themeModes} from "../../src/lib/palettes";
test.use({reducedMotion:"reduce"});

test("Gateway retains three destinations and disclosures remain available",async({page})=>{
  await page.goto("/");
  await expect(page.locator(".destinations h2")).toHaveText(["X1 Academic","X1 Insights & Innovation","X1 Arcade"]);
  await expect(page.getByRole("link",{name:"Trust Centre",exact:true})).toHaveCount(0);
  await expect(page.locator('footer a[href="/trust/"]')).toHaveText("Privacy & security");
  await page.goto("/about-x1/");
  await expect(page.locator('footer a[href="/trust/"]')).toHaveCount(1);
  await page.locator('footer a[href="/trust/"]').click();
  await expect(page.locator("main h1").first()).toContainText(/Trust/i);
});
test("Arcade theme is independent of the stored global preference",async({page})=>{
  await page.goto("/");
  await page.evaluate(()=>localStorage.setItem("theme","emerald-accord"));
  await page.goto("/games/");
  const settings=page.getByRole("button",{name:"Arcade settings"});
  await settings.click();
  const theme=page.getByLabel("Arcade appearance");
  await expect(theme.locator("option")).toHaveCount(2);
  await expect(theme).toHaveValue("classic");
  await theme.selectOption("summer");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-lounge","summer");
  await settings.click();
  await expect(theme).toHaveValue("summer");
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-palette","emerald-accord");
  await expect(page.locator("html")).not.toHaveAttribute("data-arcade","true");
});
test("CSF inserted lessons preserve six-function progress and source",async({page})=>{
  await page.goto("/");
  const old="x1:course:1:nist-csf-2";
  await page.evaluate(key=>localStorage.setItem(key,JSON.stringify({at:2,done:[0,1]})),old);
  await page.goto("/x1-academic/?desk=learn&standard=nist-csf-2");
  await expect(page.locator(".course aside [aria-current]")).toContainText("Protect");
  await expect(page.locator(".course")).toContainText("2 of 12 lessons complete");
  await page.locator(".course aside button").first().click();
  await page.reload();
  await expect(page.locator(".course aside [aria-current]")).toContainText("Introduction");
  expect(await page.evaluate(k=>localStorage.getItem(k),old)).toEqual(JSON.stringify({at:2,done:[0,1]}));
});
test("Every short decision has a retry, success and scoped reset",async({page})=>{
  await page.goto("/x1-academic/?desk=labs");
  const pane=page.locator(".quick-labs");
  for (const [i,answer] of [1,0,2,1,0,2].entries()){
    await pane.locator("div.panel > button").nth(i+1).click();
    const options=pane.locator("article > button");
    await options.nth((answer+1)%3).click();
    await expect(pane.getByRole("status")).toContainText("Try again");
    await options.nth(answer).click();
    await expect(pane.getByRole("status")).toContainText("Correct");
  }
  await page.reload();
  await expect(pane).toContainText("6 of 6 completed");
  page.once("dialog",d=>d.accept());
  await pane.getByText("Reset decision").click();
  await page.reload();
  await expect(pane).toContainText("5 of 6 completed");
});

for(const [index,f] of frameworkIds.entries()) test("V6 evidence, risk and leadership drill-down · "+f,async({page})=>{
  test.setTimeout(75000);
  const width=[360,390,768,1024,1440][index%5];
  await page.setViewportSize({width,height:910});
  await page.addInitScript(t=>localStorage.setItem("theme",t),themeModes[index%6]);
  const path=(d:string)=>"/x1-academic/?desk="+d+"&standard="+f+"&mode=demo&case=practice-v4";
  const fits=async()=>expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  await page.goto(path("board"));
  await page.getByRole("button",{name:"CISO analysis"}).click();
  await expect(page.getByText("Test exceptions and evidence gaps")).toBeVisible();
  await fits();
  await page.getByRole("button",{name:"CEO brief"}).click();
  await expect(page.locator(".brief-priorities")).toBeVisible();
  const saved=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)!),"x1-academic-console-v1-"+f+":case-copy-v4-demo");
  expect(saved.framework).toEqual(f);
  await page.goto(path("evidence"));
  const panel=page.locator(".connected-register");
  const count=Object.values(saved.findings.entries).filter((v:any)=>v.reference?.trim()).length;
  await expect(panel.getByRole("button",{name:"Referenced · "+count,exact:true})).toBeVisible();
  await expect(panel.locator("tbody tr")).toHaveCount(count);
  const missing=panel.getByRole("button",{name:/^Missing reference/});
  const total=Number((await missing.innerText()).split("·").at(-1));
  await missing.click();
  await expect(panel.locator("tbody tr")).toHaveCount(total);
  await fits();
  await page.goto(path("risks"));
  for(const residual of [true,false]){
    if(!residual) await page.getByRole("button",{name:"Show inherent"}).click();
    const cells=page.locator(".matrix a");
    await expect(cells).toHaveCount(25);
    const observed=await cells.evaluateAll(links=>links.map(x=>[x.getAttribute("aria-label"),x.className]));
    for(let y=5;y>=1;y--) for(let x=1;x<=5;x++){
      const n=saved.risks.filter((r:any)=>["Open","In progress"].includes(r.status)&&r[residual?"residualImpact":"impact"]===y&&r[residual?"residualLikelihood":"likelihood"]===x).length;
      const v=x*y;
      expect(observed[(5-y)*5+x-1]).toEqual([x+" likelihood, "+y+" impact, "+n+" risks",v<=4?"Low":v<=9?"Medium":v<=16?"High":"Critical"]);
    }
  }
  await fits();
});

import {createWorkspace,encodeProject,projectKey} from "../../src/academic/studio/persistence";
test("Historical register recovery is repeatable, bounded and read-only",async({page})=>{
  await page.goto("/");
  const source=createWorkspace("paysecure"),raw=encodeProject(source,"paysecure");
  const key=projectKey("paysecure");
  await page.evaluate(([key,raw])=>localStorage.setItem(key,raw),[key,raw]);
  await page.goto("/x1-academic/?desk=workspaces");
  const recovery=page.locator("details").filter({hasText:"Recover earlier fictional projects"});
  await recovery.locator("summary").click();
  await expect(recovery).toContainText(source.rows.length+" risks");
  async function save(label:string){
    const [download]=await Promise.all([page.waitForEvent("download"),recovery.getByText(label).click()]);
    return (await import("node:fs")).readFileSync(await download.path(),"utf8");
  }
  expect(await save("Save original")).toEqual(raw);
  const converted=await save("Save converted copy");
  expect(JSON.parse(converted)).toMatchObject({demo:true,framework:"nist-csf-2",risks:source.rows});
  expect(await save("Save converted copy")).toEqual(converted);
  expect(await page.evaluate(k=>localStorage.getItem(k),key)).toEqual(raw);
  for(const bad of ["{",encodeProject(source,"paysecure",new Date(0)),encodeProject(createWorkspace("petroshield"),"petroshield")]){
    await page.evaluate(([key,bad])=>localStorage.setItem(key,bad),[key,bad]);
    await page.reload();
    await recovery.locator("summary").click();
    await expect(recovery).toContainText("Conversion stopped");
    await expect(recovery.getByText("Save converted copy")).toHaveCount(0);
    expect(await page.evaluate(k=>localStorage.getItem(k),key)).toEqual(bad);
  }
});

test("Compatible dashboard bookmarks retain their storage mode in the modern shell",async({page})=>{
  await page.goto("/");
  await page.evaluate(()=>localStorage.setItem("x1-academic-console-v1-pci-dss","demo"));
  for(const [route,view] of Object.entries({standards:"profile",assess:"profile","knowledge-graph":"graph",simulate:"risk","risk-register":"matrix",report:"executive","simulate/privacy":"flow",implement:"planner"})){
    await page.goto("/x1-academic/"+route+"?standard=pci-dss");
    await expect(page.locator(".xpro .view-"+view)).toBeVisible();
    await expect(page.locator(".context")).toContainText("Fictional demo");
    await expect(page).toHaveURL(new RegExp("desk=tool-"+view+"&mode=demo"));
  }
});

test("Small-screen workpapers and priorities can be scrolled from the keyboard",async({page})=>{
  await page.setViewportSize({width:360,height:800});
  await page.addInitScript(()=>localStorage.setItem("theme","imperial-gold"));
  for(const [desk,name] of [["evidence","Workpaper history"],["roadmap","Priority by effort"]]){
    await page.goto("/x1-academic/?desk="+desk+"&standard=nist-csf-2&mode=demo&case=practice-v4");
    const table=page.getByRole("region",{name,exact:true});
    await expect(table).toHaveAttribute("tabindex","0");
    await table.focus();
    await expect(table).toBeFocused();
    if(await table.evaluate(e=>e.scrollWidth>e.clientWidth)){
      await page.keyboard.press("ArrowRight");
      await expect.poll(()=>table.evaluate(e=>e.scrollLeft)).toBeGreaterThan(0);
    }
  }
});
