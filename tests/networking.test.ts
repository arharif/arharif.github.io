import {test} from "node:test"
import assert from "node:assert/strict"
import {modules,working,simulate} from "../src/academic/pro/officeModel.ts"
modules.forEach(([title,,,keys],i)=>test("Office simulation · "+title,()=>{
 assert.ok(simulate(i,working).every(row=>row.ok))
 for(const k of keys)assert.ok(simulate(i,{...working,[k]:0}).some(row=>!row.ok),k)
}))
