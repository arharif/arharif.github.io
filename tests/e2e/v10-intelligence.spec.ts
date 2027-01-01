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

test("Risk export includes exactly the selected open severity band", async ({page})=>{
  await page.goto("/x1-academic/?standard=dora&mode=demo&case=practice-v4&desk=risks");
  const panel=page.getByRole("region",{name:"Risk intelligence"});
  const critical=panel.getByRole("button",{name:/^Critical ·/});
  await critical.click();
  const download=page.waitForEvent("download");
  await panel.getByRole("button",{name:/selected exposures/}).click();
  const selection=JSON.parse(await readFile(await(await download).path(),"utf8"));
  expect(selection.records.length).toBeGreaterThan(0);
  expect(selection.records.every((r:any)=>r.band==="Critical" && ["Open","In progress"].includes(r.status))).toEqual(true);
  await expect(critical).toHaveText("Critical · "+selection.records.length);
});
