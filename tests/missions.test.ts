import {test} from "node:test"
import assert from "node:assert/strict"
import {missions,flatten,validateSession} from "../src/academic/pro/missions.ts"
import {modules,working,simulate} from "../src/academic/pro/officeModel.ts"
for(const m of missions)test("Simulation · "+m.name,()=>{
 const fields=flatten(m)
 const values=fields.map(()=>0)
 assert.equal(m.steps.length,6)
 let offset=0
 for(const [i,step] of m.steps.entries()){
  const pass=()=>m.run(values)[0].slice(0,i+1).every(Boolean)
  assert.equal(pass(),false,step[0])
  const n=step[2].length
  const candidates=step[2].reduce<number[][]>((a,f)=>a.flatMap(v=>f.slice(1).map((_,k)=>[...v,k+1])),[[]])
  const result=candidates.map(v=>{values.splice(offset,n,...v);return pass()})
  assert.ok(result.includes(false)&&result.includes(true),step[0])
  values.splice(offset,n,...candidates[result.indexOf(true)])
  offset+=n
  const checkpoint={values,passed:i+1,version:1}
  assert.deepEqual(validateSession(m,JSON.stringify(checkpoint)),checkpoint)
 }
 assert.throws(()=>validateSession(m,JSON.stringify({version:1,passed:6,values:fields.map(()=>0)})))
 assert.throws(()=>validateSession(m,JSON.stringify({version:1,passed:0,values:fields.map(()=>1e5)})))
})
for(const [i,[title,,,keys]] of modules.entries())test("Office · "+title,()=>{
 const broken={...working}
 for(const k of keys)broken[k]=0
 assert.ok(simulate(i,broken).some(row=>!row.ok))
 assert.ok(simulate(i,working).every(row=>row.ok))
})
