import { useState } from "react"
import {save,useDesk} from "./shared"
import {referenceDay} from "./referenceDay"
import {intelligence} from "./intelligence"
import {isOpenRisk,residualScore} from "../workspace/risk"
import type {Project} from "../console/project"
import {decisions} from "./advisory"

const fields={approved:"Approved budget",spent:"Actual spend",committed:"Unpaid commitments",forecast:"Forecast at completion",rate:"Planning rate per hour"}
type Costs=NonNullable<Project["programmeFinance"]>
export function balance(c:Costs){
 return {remaining:c.approved-c.spent,unallocated:c.approved-c.spent-c.committed,variance:c.forecast-c.approved}
}
export function Finance({edit=false}:{edit?:boolean}){
 const {p,update,link,pro}=useDesk(), c=p.programmeFinance, tasks=p.engagement?.tasks
 const [message,notify]=useState(""),[initiative,filter]=useState("")
 const report=intelligence(p), open=report.actions.filter(a=>a.open)
 const initiatives=[...new Set(open.map(a=>a.v.initiative||"Needs assignment"))]
 const selected=open.filter(a=>!initiative||(a.v.initiative||"Needs assignment")===initiative)
 const risks=p.risks.filter(r=>isOpenRisk(r)&&residualScore(r)>=pro.threshold)
 const fmt=(value:number)=>c?.currency+" "+value.toLocaleString("en-GB",{maximumFractionDigits:2})
 const results=c?balance(c):undefined
 const hours=tasks?.reduce((n,t)=>n+t.actual,0)
 const at=referenceDay(p)
 return <section className="panel funds" aria-label="Programme finance">
 <div className="line spread"><h2>{edit?"Strategic portfolio":"CFO · Funding decision"}</h2><small>{p.demo?"Fictional data":"Local records"} · {at}</small>
 <button onClick={()=>save("finance-"+p.framework,{name:p.name,framework:p.framework,demo:p.demo,at,programme:c??null,results:results??null,implementationHours:hours??null,initiative,actions:selected.map(a=>({id:a.id,...a.v}))})}>Export finance</button></div>
 <p>{p.demo?"Illustrative budget and spending assumptions for this fictional case. ":""}Amounts cover the complete programme. Filters on actions do not allocate commitments or spend.</p>
 {c&&results?<><div className="v7-summary">
 <strong>{fmt(c.approved)} approved</strong><strong>{fmt(c.spent)} spent</strong>
 <strong>{fmt(c.committed)} committed</strong><strong>{fmt(results.remaining)} remaining</strong>
 </div>
 <div className="fund-grid">
 <div>{([["Spent",c.spent],["Spent + committed",c.spent+c.committed],["Forecast",c.forecast],["Approved",c.approved]] as const).map(([key,value])=>
 <div key={key}><div className="line spread"><b>{key}</b><span>{fmt(value)}</span></div><progress aria-label={key} value={value} max={Math.max(1,c.forecast,c.approved)}/></div>)}</div>
 <div><h3>{results.variance>0?"Funding gap · "+fmt(results.variance):"Forecast headroom · "+fmt(-results.variance)}</h3>
 <p>{fmt(results.unallocated)} available after commitments. Remaining equals approved less spend. Forecast variance equals forecast less approved.</p>
 <a href={link("plan")} className="external">{hours===undefined?"Plan effort":hours+" h × "+fmt(c.rate)+" = "+fmt(hours*c.rate)+" modelled labour"}</a>
 <p>Labour is an estimate. It is excluded from booked expenditure.</p></div></div>
 </>:<p>Finance unavailable. Enter the authorised budget, spend, commitments and forecast in Roadmap.</p>}
 {edit?<details open={!c}><summary>{c?"Edit budget and review history":"Enter programme budget"}</summary>
 <form className="formgrid" key={c?.history.length} onSubmit={e=>{
 e.preventDefault()
 const data=new FormData(e.currentTarget)
 const amounts=Object.fromEntries(Object.keys(fields).map(k=>[k,Number(data.get(k))])) as Record<keyof typeof fields,number>
 const currency=String(data.get("currency")).toUpperCase()
 if(!/^[A-Z]{3}$/.test(currency)||Object.values(amounts).some(n=>!Number.isFinite(n)||n<0||n>1e12)||Math.round(amounts.forecast*100)<Math.round(amounts.spent*100)+Math.round(amounts.committed*100))return notify("Forecast must cover all spend and unpaid commitments. Check amounts and currency.")
 const history=c?.history.slice()??[]
 if(c){
 if(history.length>=200)return notify("Finance history is full. Export a backup before continuing.")
 const {history:_,...previous}=c
 history.push({at:new Date().toISOString(),previous})
 }
 update({programmeFinance:{currency,...amounts,history}})
 notify("Budget updated. Check the project save status.")
 }}>
 <label>Currency code<input name="currency" pattern="[A-Za-z]{3}" maxLength={3} required readOnly={!!c} defaultValue={c?.currency}/></label>
 {(Object.keys(fields) as (keyof typeof fields)[]).map(k=><label key={k}>{fields[k]}<input required type="number" step=".01" min="0" max="1000000000000" name={k} defaultValue={c?.[k]}/></label>)}
 <button className="primary">Save budget</button></form><p role="status">{message}</p>
 {c?.history.slice().reverse().map(({at,previous:v},i)=><p key={i}>{at.slice(0,16)} · {v.currency} · Approved {v.approved} · Spent {v.spent} · Committed {v.committed} · Forecast {v.forecast} · Rate {v.rate}</p>)}
 </details>:<>
 <p>{decisions[p.framework][0]} <a className="external" href={link("risks")}>{risks.length} open risks at or above {pro.threshold}/25</a>. Compare the cost of deferral with the stated service impacts. No loss estimate is inferred.</p>
 <nav aria-label="Funding requests by initiative" className="line">
 <button aria-pressed={!initiative} onClick={()=>filter("")}>All · {open.length}</button>
 {initiatives.map(i=><button key={i} onClick={()=>filter(i)} aria-pressed={initiative===i}>{i} · {open.filter(a=>(a.v.initiative||"Needs assignment")===i).length}</button>)}</nav>
 <p>Requested investment is separate from the approved programme totals. The filter applies to the list below.</p>
 {selected.length===0 ? <p>No open funding requests in this selection.</p> : <div className="register-scroll" role="region" aria-label="Open funding requests" tabIndex={0}><table><caption>Open requests · {selected.length}</caption><thead><tr>{["Project","Owner","Investment","Intended benefit","Due"].map(k=><th key={k}>{k}</th>)}</tr></thead><tbody>{selected.map(({id,v})=><tr key={id}><th><a className="external" href={link("assess",id)}>{v.deliveryProject||id}</a></th><td>{v.owner||"Unassigned"}</td><td>{v.investment||"Unknown"}</td><td>{v.benefit||"Unspecified"}</td><td>{v.due||"Pending"}</td></tr>)}</tbody></table></div>}
 <a className="external" href={link("roadmap")}>Review allocations and schedule →</a></>}
 </section>
}
