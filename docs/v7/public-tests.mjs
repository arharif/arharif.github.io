// Run the same browser interactions against a specific public Pages revision.
// All changes use isolated browser storage. Never forward credentials or writes.
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from "node:fs"
import {spawnSync,execFileSync} from "node:child_process"
import assert from "node:assert/strict"
const sha=process.env.SHA
const dir=mkdtempSync("tests/release-")
const site="https://arharif.github.io"
function identify(){
 if(!sha)return
 assert.match(sha,/^[0-9a-f]{40}$/)
 const metadata=JSON.parse(execFileSync("curl",["-fsS","--retry","2",site+"/deployment.json?revision="+sha]))
 assert.equal(metadata.commit,sha)
 console.log("Verified public revision",sha)
}
try{
 identify()
 for(const suite of ["missions","arcade-rounds","guardian","signature","puzzle","v7-acceptance","v7-labs","v7","v5","v6","hybrid","astra"]){
 let test=readFileSync((["missions","puzzle"].includes(suite)?"docs/v7/":"tests/e2e/")+suite+".spec.ts","utf8")
 // Pages canonicalises these document paths with a trailing slash.
 if(sha)test=test.replace(/\.goto\("\/(games|industry-twins|evidence-passport|boardroom|crisis-room)(?=[?"])/g,'.goto("/$1/')
 if(suite==="guardian")test='import {connect} from "../../docs/v7/public-fixture"\n'+test.replace('await p.addInitScript(', 'await connect(p); await p.addInitScript(')
 writeFileSync(dir+"/"+suite+".spec.ts",test.replace('"@playwright/test"','"../../docs/v7/public-fixture"'))
 }
 writeFileSync(dir+"/playwright.config.ts",`
 import { defineConfig } from "@playwright/test"
 export default defineConfig({
  testDir:".",workers:1,reporter:"list",timeout:160000,
  expect:{timeout:30000},
  use:{baseURL:"${sha?site:"http://127.0.0.1:4174"}",serviceWorkers:"block",launchOptions:{
  executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
  args:["--no-sandbox","--enable-unsafe-swiftshader"]}}
 })
 `)
 const grep=process.env.SELECT||"Mobile mission checkpoint|Guardian 2d 390|renders and handles its own controls|the catalogue loads original covers|touch bowling releases|All eleven lab cards|V7 complete guided engagement|validate, revise, undo|Office · validate|Safeguards · assign|Crisis Room keeps|keyboard alternative and complete|Passport edits|Boardroom persists|Studio (oversight|threat-model) 2d|Every short decision|2048 save acknowledgement|Arcade theme is independent"
 const r=spawnSync("node_modules/.bin/playwright",["test","-c",dir+"/playwright.config.ts","--grep",grep,"--output",dir+"/results"],{stdio:"inherit"})
 identify()
 process.exitCode=r.status??1
}finally{
 rmSync(dir,{recursive:true,force:true})
}
