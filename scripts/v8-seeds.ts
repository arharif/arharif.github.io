import {newPractice} from "../src/academic/pro/completed"
import {frameworkIds,editions} from "../src/academic/console/editions"
import {intelligence} from "../src/academic/pro/intelligence"
import {band,residualScore,isOpenRisk} from "../src/academic/workspace/risk"
import {lessons} from "../src/academic/console/learningContent"
import {practicum} from "../src/academic/pro/practicum"
import {parseProject} from "../src/academic/console/project"
import {missions} from "../src/academic/pro/missions"
import {modules} from "../src/academic/pro/officeModel"
import assert from "node:assert/strict"
const ids=new Set<string>()
const frameworks=frameworkIds.map(f=>{
 const p=parseProject(JSON.stringify(newPractice(f)))
 const report=intelligence(p)
 const count=(field:"programme"|"initiative"|"deliveryProject")=>new Set(report.actions.map(a=>a.v[field]).filter(Boolean)).size
 const orphans=report.actions.filter(a=>!(a.v.programme&&a.v.initiative&&a.v.deliveryProject))
 const open=p.risks.filter(isOpenRisk)
 const bands=["Critical","High","Medium","Low"].map(b=>open.filter(r=>band(residualScore(r))===b).length)
 const accepted=p.risks.filter(r=>r.status==="Accepted").length
 const closed=p.risks.filter(r=>r.status==="Closed").length
 assert.equal(p.risks.length,66)
 assert.equal(open.length+accepted+closed,66)
 assert.equal(bands.reduce((x,y)=>x+y,0),open.length)
 assert.equal(new Set(p.risks.map(r=>r.threat)).size,66)
 assert.ok(open.length>=40)
 assert.equal(orphans.length,0)
 if(f==="nist-csf-2")assert.deepEqual([open.length,accepted,closed,...bands],[52,8,6,4,14,22,12])
 for(const r of p.risks){
  assert.ok(!ids.has(r.id)&&r.owner&&r.controls&&r.asset&&r.dueDate&&r.openedDate<=r.dueDate)
  ids.add(r.id)
 }
 return {framework:f,name:p.name,edition:editions[f].name,sources:editions[f].sources,lessons:lessons[f].steps.length+practicum[f].length,first:lessons[f].steps[0][0],tickets:p.engagement?.tasks.length,packages:p.engagement?.tasks.filter(t=>!t.packageId).length,programmes:count("programme"),initiatives:count("initiative"),projects:count("deliveryProject"),actions:report.actions.length,orphans:orphans.length,risks:p.risks.length,open:open.length,accepted,closed,criticalToLow:bands,dueYears:[...new Set(p.risks.map(r=>r.dueDate?.slice(0,4)))].sort(),uniqueControlReferences:new Set(p.risks.map(r=>r.controls)).size,unlinkedEvidence:p.risks.filter(r=>!r.evidence).length}
})
assert.equal(ids.size,726)
console.log(JSON.stringify({records:ids.size,frameworks,labs:[{name:"Networking",tasks:modules.map(x=>x[0])},...missions.map(m=>({name:m.name,tasks:m.steps.map(s=>s[0])}))]},null,2))
