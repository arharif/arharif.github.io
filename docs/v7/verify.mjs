// Node 24. Run from the repository root after npm ci and npm run build.
import {readFileSync as read,existsSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {frameworkIds} from '../../src/academic/console/editions.ts'
import {lessons} from '../../src/academic/console/learningContent.ts'
import {practicum} from '../../src/academic/pro/practicum.ts'
import {implementation} from '../../src/academic/pro/implementation.ts'
const root='docs/v7/'
const sections=[
 "53","53","01 52","02 03 37","04 05","33 34","34 41","08","09","09 10 44","11 12 13 14","15 16 17 18","19","20 21 22","23 24","25 26","27 28","29 30 51","31 32","39","37 38","06 07 45 46 48","35 36 40 41","49","47","44 45 52","42 43","50","53","53","54 55","56","53"
]
const file=path=>read(root+path,'utf8')
const data=JSON.parse(file('gates.json'))
assert.equal(sections.length,33)
assert.equal(data.length,56)
for(const [i,r] of data.entries()){
 assert.equal(r.gate,'G'+String(i+1).padStart(2,'0'))
 assert.deepEqual(r.sections,sections.flatMap((s,j)=>s.split(' ').includes(r.gate.slice(1))?[j+1]:[]))
 assert.ok(['PASS','FAIL','BLOCKED'].includes(r.status))
 for(const k of ['required_acceptance','evidence_required','location','method','actual','remaining'])assert.ok(r[k]?.trim(),r.gate+" "+k)
 assert.ok(r.evidence.length)
 for(const path of r.evidence)assert.ok(existsSync(root+path),r.gate+" "+path)
}
for(const [status,prior] of [["FAIL","06 07 11 12 26 27 28 45 46 53"],["BLOCKED","10 13 30 32 35 36 40 42 48"]]){
 assert.equal(data.filter(g=>g.previous===status).map(g=>g.gate.slice(1)).join(" "),prior)
}
const map=read("dist/sitemap.xml","utf8")
assert.equal(frameworkIds.length,11)
for(const id of frameworkIds){
 const steps=[...lessons[id].steps,...practicum[id]]
 assert.ok(steps.length>=(id==='nist-csf-2'?12:8))
 const route='/x1-academic/course/'+id+'/'
 const body=read('dist'+route+'index.html','utf8')
 for(const key of ["canonical","application/ld+json","og:title","https://arharif.github.io"+route])assert.ok(body.includes(key),id+' missing '+key)
 assert.ok(map.includes("https://arharif.github.io"+route))
 console.log(id,steps.length,'lessons',implementation[id].length,'phases',implementation[id].reduce((a,v)=>a+v[3],0),'template hours')
}
assert.equal(new Set(frameworkIds.map(f=>JSON.stringify(implementation[f]))).size,11)
const games=JSON.parse(file('tests/arcade.json'))
assert.equal(new Set(games.map(t=>t.game)).size,43)
assert.ok(games.every(t=>t.passed===true))
assert.ok(file('tests/accessibility.txt').includes('Screens with findings 0'))
assert.ok(file('tests/reconciliation.txt').endsWith('11 / 11\n'))
function run(command,args){
 const p=spawnSync(command,args,{stdio:"inherit",env:{...process.env,X1_ALL_BROWSERS:"1"}})
 if(p.status!==0)process.exit(p.status||1)
}
if(process.argv.includes('--run')){
 run("npm",["run","lint"])
 run("npm",["test"])
 run("node",["scripts/check-staging.mjs"])
 run("npx",["playwright","test","v5.spec.ts","v6.spec.ts","v7.spec.ts","v7-acceptance.spec.ts","v7-labs.spec.ts","refinement.spec.ts","integrated.spec.ts","universe.spec.ts","x1-elite.spec.ts"])
}
for(const state of ["PASS","FAIL","BLOCKED"]){
 const rows=data.filter(g=>g.status===state)
 console.log(state,rows.length,rows.map(g=>g.gate).join(" "))
}
if(process.argv.includes("--release")&&data.some(g=>g.phase==="pre"&&g.status!=="PASS")){
 console.error("Mandatory pre-release evidence incomplete. No deployment action taken.")
 process.exitCode=1
}
