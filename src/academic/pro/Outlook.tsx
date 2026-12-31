import {useState} from "react"
import {useDesk,save} from "./shared"
import {referenceDay} from "./referenceDay"
import {isOpenRisk,residualScore} from "../workspace/risk"
export function Outlook(){
 const {p,update,link,pro,edit}=useDesk()
 const now=referenceDay(p),start=Number(now.slice(0,4)),o=p.outlook
 const [period,set]=useState(0),[error,warn]=useState("")
 const open=p.risks.filter(isOpenRisk)
 const high=open.filter(r=>residualScore(r)>=10),due=high.filter(r=>r.dueDate)
 const overdue=due.filter(r=>r.dueDate!<now)
 const deadlines=p.risks.filter(r=>r.dueDate&&(!period||r.dueDate.startsWith(String(period))))
 const projection=o?[1,2].map(t=>({year:start+t,count:Math.max(0,open.length+t*(o.annualNew-o.annualClosures))})):[]
 const actual=p.findings?.history.flatMap(s=>s.exposure&&s.at.slice(0,10)<=now?[{date:s.at.slice(0,10),count:s.exposure.open}]:[])||[]
 const years=[...new Set([start,start+1,start+2,...p.risks.flatMap(r=>r.dueDate?[Number(r.dueDate.slice(0,4))]:[])])].sort()
 const max=Math.max(1,open.length,...[...actual,...projection].map(d=>d.count))
 const actions=p.findings?Object.values(p.findings.entries).filter(v=>v.action&&v.due&&v.due<=now):[]
 const timely=actions.filter(v=>v.progress==="Closed"&&v.result==="Passed"&&v.retested&&v.retested<=v.due)
 return <section className="panel funds" aria-label="Exposure outlook">
 <div className="line spread"><h2>Risk outlook · {now}</h2><span>{p.demo?"Simulated exercise":"Local records"}</span></div>
 <div className="fund-grid"><div>
 <h3>Open records</h3>
 {actual.map((s,i)=><div key={i}>{s.date} · snapshot · {s.count}<progress aria-label={s.date} max={max} value={s.count}/></div>)}
 <div>Current register · {open.length}<progress aria-label="Open now" max={max} value={open.length}/></div>
 {projection.map(s=><div className="projection" key={s.year}>{s.year} · projection · {s.count}<progress aria-label={"Projection "+s.year} max={max} value={s.count}/></div>)}
 {o?<p>Assumes {o.annualNew} new and {o.annualClosures} closed per year, floored at zero. Acceptances held constant.</p>:<p>No projection assumptions recorded.</p>}</div>
 <div><h3>Monthly review · {p.engagement?.lead||"Assign lead"}</h3>
 <a className="external" href={link("roadmap")}>KPI · {actions.length?timely.length+" / "+actions.length:"Unavailable"} due actions closed with a passing retest on time. Target 100%.</a>
 <details><summary>KRI · {overdue.length} overdue of {due.length} dated high or critical treatments. Target zero.</summary>
 {overdue.map(r=><a className="entry" href={link("risks",r.id)} key={r.id}>{r.threat} · {r.dueDate}</a>)}</details>
 <p>{high.length-due.length} high or critical treatments lack dates. Escalation threshold {pro.threshold}/25, independent of severity bands.</p>
 </div></div>
 <details><summary>Change assumptions and tolerance</summary>
 <form className="formgrid" onSubmit={e=>{
 e.preventDefault()
 const form=new FormData(e.currentTarget),asOf=String(form.get("asOf"))
 if(asOf<(p.engagement?.tasks.map(t=>t.finished).sort().at(-1)||"") || p.risks.some(r=>r.openedDate>asOf))return warn("As-of date must include recorded completions and assessments.")
 update({outlook:{asOf,annualNew:Number(form.get("new")),annualClosures:Number(form.get("closed"))},professional:{...pro,threshold:Number(form.get("threshold"))}})
 warn("Updated. Check the project save status.")
 }}>
 <label>As of<input name="asOf" type="date" required min="1900-01-01" max="2200-12-31" defaultValue={now}/></label>
 <label>New per year<input name="new" type="number" min="0" max="2000" required defaultValue={o?.annualNew}/></label>
 <label>Closures per year<input name="closed" type="number" min="0" max="2000" required defaultValue={o?.annualClosures}/></label>
 <label>Escalate at<input name="threshold" type="number" min="5" max="25" required defaultValue={pro.threshold}/></label>
 <button className="primary" disabled={!!p.caseDate}>Update outlook</button></form><p role="status">{error}</p>
 </details>
 <nav className="line" aria-label="Treatment due year">{[0,...years].map(y=><button key={y} aria-pressed={period===y} onClick={()=>set(y)}>{y||"All due dates"}</button>)}
 <button onClick={()=>save("deadlines",{asOf:now,period,deadlines,demo:p.demo})}>Export {deadlines.length} dated treatments</button></nav>
 <details key={period} open={!!period}><summary>Review {deadlines.length} dated treatments · {p.risks.filter(r=>!r.dueDate).length} undated excluded</summary>
 {deadlines.slice().sort((a,b)=>a.dueDate!.localeCompare(b.dueDate!)).map(r=><a key={r.id} className="entry" href={link("risks",r.id)}>{r.dueDate} · {r.threat} · {r.status} · {r.owner}</a>)}</details>
 </section>
}
