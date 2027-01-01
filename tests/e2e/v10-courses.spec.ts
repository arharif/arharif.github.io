import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { frameworkIds } from "../../src/academic/console/editions";
import { evidenceCases } from "../../src/academic/pro/evidenceCases";

test("Each course pairs its evidence discussion with the matching reference sheet", async ({page})=>{
  test.setTimeout(120000);
  const questions=new Set<string>();
  for (const id of frameworkIds){
    const item=evidenceCases[id];
    questions.add(item.question);
    await page.goto("/x1-academic/course/"+id+"/");
    const course=page.locator(".course");
    await course.getByText("Evidence review · "+item.question,{exact:true}).click();
    await course.getByText("Reveal the next finding",{exact:true}).click();
    await expect(course.getByText(item.changed,{exact:true})).toBeVisible();
    await course.getByText("Compare your decision",{exact:true}).click();
    await expect(course.getByText(item.implication,{exact:true})).toBeVisible();
    const download=page.waitForEvent("download");
    await course.getByText("Download reference sheet",{exact:true}).click();
    const sheet=await readFile(await(await download).path(),"utf8");
    for(const part of Object.values(item))expect(sheet).toContain(part);
  }
  expect(questions.size).toBe(11);
});
