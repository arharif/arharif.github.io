const dep=n=>require(process.cwd()+'/node_modules/'+n)
const {chromium,expect}=dep("@playwright/test"),Excel=dep("exceljs"),zip=dep("jszip"),assert=require("node:assert/strict"),fs=require("node:fs")
;(async()=>{
const b=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox']})
let ok=0
for(const f of ['nist-csf-2','iso-27001','pci-dss','nist-800-53','dora','gdpr','eu-ai-act','nist-ai-rmf','iso-22301','itgc','soc-2']){
 const ctx=await b.newContext({reducedMotion:'reduce',serviceWorkers:'block'})
 let baseline=false
 await ctx.route('http://127.0.0.1:4174/**',r=>r.continue({url:baseline?r.request().url().replace(':4174/',':4175/'):r.request().url()}))
 const p=await ctx.newPage();p.setDefaultTimeout(20000)
 const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),'x1-academic-console-v1-'+f+':case-copy-v4-demo')
 const go=(d,demo=true)=>p.goto("http://127.0.0.1:4174/x1-academic/?desk="+d+"&standard="+f+(demo?"&mode=demo&case=practice-v4":"&mode=work"))
 const download=async name=>{
 const [d]=await Promise.all([p.waitForEvent('download'),p.getByRole('button',{name,exact:true}).click()])
 return fs.readFileSync(await d.path())
 }
 try{
 const panel=p.locator('.x1-tracking')
 await go('assess',false);await expect(panel).toContainText('Coverage unavailable')
 await go('assess');await panel.waitFor()
 const all=async()=>{
 let records=[]
 for(let i=0;i<200;i++){
 const rows=await p.locator('.assessment-register .editable tbody tr').evaluateAll(rows=>rows.map(r=>{const td=r.querySelectorAll('td');return [r.querySelector('th').innerText,td[1].querySelector('select').value,td[2].querySelector('select').value,td[td.length-6].innerText]}))
 records.push(...rows)
 let next=p.getByRole("button",{name:"Next 10",exact:true})
 if(await next.isDisabled())break
 await next.click()
 await expect(p.locator(".editable tbody th button").first()).not.toHaveText(rows[0][0])
 }
 return records}
 const records=await all()
 assert.equal(new Set(records.map(r=>r[0])).size,records.length)
 const applicable=records.filter(([id,s,claim,state])=>s==='Applicable'&&state!=='Not Applicable'&&state!=='Excluded'&&!(claim==='Not Applicable'&&state==='Draft'))
 const assessed=applicable.filter(r=>!['Unassessed','Draft','Unknown','Not Tested'].includes(r[3]))
 const pop=assessed.length+' / '+applicable.length
 await expect(panel).toContainText(pop+' · confirmed applicable')
 await panel.getByRole('button',{name:/^Assessed ·/}).click()
 while(await p.getByRole("button",{name:"Previous 10",exact:true}).isEnabled())await p.getByRole("button",{name:"Previous 10",exact:true}).click()
 const subset=await all()
 assert.deepEqual(subset.map(r=>r[0]).sort(),assessed.map(r=>r[0]).sort())
 await go("board")
 await p.locator('.brief-priorities').waitFor()
 const saved=await read()
 const book=new Excel.Workbook()
 await book.xlsx.load(await download('Excel workpapers'))
 const findings=book.getWorksheet("Findings"),evidence=book.getWorksheet("Evidence register"),schedule=book.getWorksheet("Engagement")
 assert.equal(findings.rowCount,records.length+1)
 assert.equal(schedule.rowCount,saved.engagement.tasks.length+1)
 assert.ok(book.getWorksheet("Coverage").getCell("B3").text.startsWith(pop+' ('))
 const refs=Object.entries(saved.findings.entries).filter(([id,v])=>v.reference?.trim())
 assert.equal(evidence.rowCount,refs.length+1)
 const ids=[]
 for(let i=2;i<=findings.rowCount;i++)ids.push(findings.getCell('A'+i).text)
 assert.deepEqual(ids.sort(),Object.keys(saved.findings.entries).sort())
 for(let i=2;i<=evidence.rowCount;i++){
 const id=evidence.getCell('A'+i).text
 assert.equal(evidence.getCell('C'+i).text,saved.findings.entries[id].reference)
 }
 for(const [i,t] of saved.engagement.tasks.entries()){
 assert.equal(schedule.getCell('A'+(i+2)).text,t.title)
 assert.equal(+schedule.getCell('E'+(i+2)).text,t.estimate)
 assert.equal(+schedule.getCell('F'+(i+2)).text,t.actual)
 }
 let cells=0
 for(const ws of book.worksheets)ws.eachRow(r=>r.eachCell(c=>{cells++;assert.equal(c.formula,undefined)}))
 const slides=await zip.loadAsync(await download('PowerPoint brief'))
 const files=Object.keys(slides.files).filter(n=>/^ppt\/slides\/slide[0-9]+\.xml$/.test(n))
 const xml=(await Promise.all(files.map(n=>slides.file(n).async("string")))).join('\n')
 assert.ok(xml.includes(pop+' (')&&xml.includes("Full workspace"))
 console.log(f,records.length,"records",refs.length,"references",cells,"cells",files.length,"slides. Coverage",pop,"verified")
 await go('assess')
 const button=p.locator(".editable tbody th button").first()
 const id=await button.innerText(),original=saved.findings.entries[id]
 await button.focus();await p.keyboard.press("Enter")
 const dialog=p.getByRole('dialog')
 p.once('dialog',d=>d.accept())
 await dialog.getByText("Reassess",{exact:true}).press("Enter")
 await expect(dialog).toContainText("Supplementary assessment")
 const next=(await read()).findings
 assert.deepEqual(next.revisions.at(-1).record,original)
 assert.equal(next.entries[id].review,'Pending')
 assert.equal(next.entries[id].committed,'No')
 const closed=dialog.getByRole("combobox",{name:"Action status",exact:true})
 await expect(closed).toBeVisible()
 await expect(closed.locator('option[value="Closed"],option:text-is("Closed")')).toHaveCount(0)
 await dialog.getByLabel("Procedure and results").fill("Additional fictional test")
 await dialog.getByLabel("Evidence reference",{exact:true}).fill('REF-A, REF-B')
 await p.keyboard.press('Escape')
 await p.reload();await button.waitFor()
 const updated=(await read()).findings
 assert.deepEqual(updated.revisions.at(-1).record,original)
 assert.equal(updated.entries[id].reference,"REF-A, REF-B")
 const count=Object.values(updated.entries).filter(r=>r.reference?.trim()).length
 await go('evidence')
 const pane=p.locator(".connected-register")
 await expect(pane.getByRole("button",{name:"Referenced · "+count,exact:true})).toBeVisible()
 await p.getByLabel("Search evidence",{exact:true}).fill('REF-B')
 await expect(pane.locator("tbody tr")).toHaveCount(1)
 console.log(f,id,'keyboard, preserved revision, pending review, closure guard, two references count once passed')
 await go("plan")
 await p.getByText('Add work package',{exact:true}).click()
 let m=p.getByRole('dialog'),save=m.getByText('Save package',{exact:true}),label=k=>m.getByLabel(k,{exact:true})
 let tasks=(await read()).engagement.tasks
 await m.getByLabel("Parent work package").selectOption("P1")
 await m.getByLabel("Finish-to-start").selectOption("P1")
 await m.getByRole('combobox',{name:"Priority",exact:true}).selectOption("Critical")
 const obj={title:"Confirm decision "+f,owner:"Reda RIFNS",start:"2026-08-24",end:"2026-09-28",estimate:"7",notes:"QA owner approval"}
 for(let [k,v] of Object.entries(obj))await label(k).fill(v)
 await label("blocked").check()
 await save.click();await expect(m.getByRole('alert')).toContainText("predecessor")
 assert.equal((await read()).engagement.tasks.length,tasks.length)
 await label("start").fill("2026-09-27");await save.click()
 await expect(m).toHaveCount(0);await p.reload()
 await expect(p.locator(".metrics")).toContainText("1 Blocked")
 const sums=k=>tasks.reduce((s,t)=>s+t[k],0)
 await expect(p.locator(".metrics")).toContainText(sums('actual')+' / '+(7+sums('estimate'))+' Actual')
 let last=(await read()).engagement.tasks.at(-1)
 assert.deepEqual(last,{...last,...obj,start:'2026-09-27',estimate:7,blocked:true,priority:'Critical',after:'P1',packageId:'P1'})
 await p.locator(".metrics button").filter({hasText:"Blocked"}).click()
 await expect(p.locator(".ticket-board button")).toHaveCount(1)
 p.once("dialog",d=>d.accept())
 await p.getByRole("button",{name:"Archive",exact:true}).last().click()
 await expect(p.locator(".metrics")).toContainText("0 Blocked")
 await p.reload();await p.getByText(/Ticket history ·/).click()
 await p.getByText('Restore '+obj.title,{exact:true}).click()
 assert.deepEqual((await read()).engagement.tasks.at(-1),last)
 await go('risks')
 for(const name of ["Residual likelihood","Residual impact"])await p.getByRole("combobox",{name,exact:true}).selectOption("1")
 await p.getByText('Save risk',{exact:true}).click()
 await expect(p.getByText("Risk saved",{exact:true})).toBeVisible()
 const rr=(await read()).risks
 const amount=rr.filter(r=>['Open','In progress'].includes(r.status)&&r.residualImpact===1&&r.residualLikelihood===1).length
 assert.ok(amount)
 await p.locator(".matrix a").nth(20).click()
 await expect(p.locator('#risk-results')).toContainText(amount+" risks")
 await p.getByRole("region",{name:"Risk status"}).getByText(/Accepted ·/).click()
 await expect(p.locator('#risk-results')).toContainText(rr.filter(r=>r.status==="Accepted").length+" risks")
 await go('roadmap')
 await p.locator(".delivery-lanes td a").first().waitFor()
 const before=await p.locator('.delivery-lanes td a').count()
 await p.getByLabel('Due quarter').selectOption({index:1})
 const value=await p.getByLabel('Due quarter').inputValue()
 const laneCount=await p.locator('.delivery-lanes td a').count()
 await expect(p.locator('.delivery-lanes')).toContainText(value)
 assert.ok(laneCount>0&&laneCount<=before)
 await expect(p.locator('[aria-label="Corrective delivery"] tbody tr')).toHaveCount(laneCount)
 console.log(f,"ticket, dependency, archive, residual and accepted counts, quarter",value,laneCount,"of",before,"passed")
 const raw=()=>p.evaluate(k=>localStorage.getItem(k),'x1-academic-console-v1-'+f+':case-copy-v4-demo')
 const prior=await raw()
 for(baseline of [true,false]){
 await go('plan');await expect(p.locator(".ticket-board")).toContainText(obj.title)
 await expect(p.locator('.walk-v7')).toHaveCount(baseline?0:1)
 assert.equal(await raw(),prior)
 }
 console.log(f,'candidate → baseline → candidate identical saved bytes')
 ok++
 }catch(e){console.error(f,e.message.slice(0,420));if(!ok)break}finally{await ctx.close()}
}
await b.close();console.log(ok,"/ 11");if(ok!==11)process.exitCode=1
})().catch(e=>{console.error(e);process.exit(1)})
