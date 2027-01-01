import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {frameworkIds} from "../../src/academic/console/editions";

test("Every Boardroom matrix and escalation list reconciles to its saved register",async({page})=>{
  test.setTimeout(120000);
  for(const framework of frameworkIds){
    await page.goto("/x1-academic/?mode=demo&desk=board&case=practice-v4&standard="+framework);
    const download=page.waitForEvent("download");
    await page.getByRole("button",{name:"Export five perspectives"}).click();
    const report=JSON.parse(await readFile(await(await download).path(),"utf8"));
    const project=await page.evaluate(f=>JSON.parse(localStorage.getItem("x1-academic-console-v1-"+f+":case-copy-v4-demo")!),framework);
    const open=project.risks.filter((r:any)=>["Open","In progress"].includes(r.status));
    const expected=Array.from({length:5},(_,y)=>Array.from({length:5},(_,x)=>
      open.filter((r:any)=>r.residualImpact===5-y && r.residualLikelihood===x+1).length));
    expect(report.residualMatrix).toEqual(expected);
    expect(report.trace.escalatedRisks.sort()).toEqual(open.filter((r:any)=>r.residualLikelihood*r.residualImpact>=project.professional.threshold).map((r:any)=>r.id).sort());
    await expect(page.locator(".council strong")).toHaveText(report.views.map((v:any)=>v.measure));
  }
});
