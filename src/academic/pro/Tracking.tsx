import type { Report } from "./intelligence";
import { applicableRow } from "./methods";

type Row = Report["rows"][number];
type Slice = { label: string; includes:(r:Row)=>boolean };
export function assessmentSlices(data:Report): Slice[] {
  return [
    {label:"Assessed",includes:r=>applicableRow(r)&&r.tested},
    {label:"Outstanding tests",includes:r=>applicableRow(r)&&!r.tested},
    {label:"Scope unresolved",includes:r=>!applicableRow(r)&&!["Excluded","Not Applicable"].includes(r.state)},
    {label:"Open gaps",includes:r=>r.gap},
    {label:"Draft records",includes:r=>r.state==="Draft"},
    {label:"Reassessed",includes:r=>r.tested&&!!data.l.revisions?.some(v=>v.id===r.id)},
    {label:"Reviewed tests",includes:r=>applicableRow(r)&&r.tested&&r.v.review==="Reviewed"},
    {label:"Tests without support",includes:r=>r.tested&&r.support!=="Recorded evidence support"},
    ...Object.keys(data.distribution).filter(s=>data.distribution[s]).map(s=>({label:"Finding · "+s,includes:(r:Row)=>r.state===s}))
  ];
}
export function evidenceSlices(asOf:string):Slice[] {
  const referenced=(r:Row)=>!!r.v.reference?.trim();
  return [
    {label:"Referenced",includes:referenced},
    {label:"Missing reference",includes:r=>!referenced(r)},
    {label:"Pending evaluation",includes:r=>referenced(r)&&!r.v.test?.trim()},
    {label:"Pending review",includes:r=>referenced(r)&&r.v.review!=="Reviewed"},
    {label:"Review recorded",includes:r=>referenced(r)&&r.v.review==="Reviewed"},
    {label:"Expired",includes:r=>referenced(r)&&!!r.v.expires&&r.v.expires<asOf},
    {label:"Expiry unknown",includes:r=>referenced(r)&&!r.v.expires},
    {label:"Expires within 30 days",includes:r=>referenced(r)&&!!r.v.expires&&r.v.expires>=asOf&&Date.parse(r.v.expires)-Date.parse(asOf)<=30*86400000},
    {label:"Reference without support",includes:r=>referenced(r)&&r.support!=="Recorded evidence support"},
    {label:"Recorded support",includes:r=>r.support==="Recorded evidence support"}
  ];
}
export function Tracking({data,slices,active,select,evidence=false}:{
  data:Report; slices:Slice[]; active:string; select:(s:string)=>void; evidence?:boolean;
}) {
  const {applicable,assessed,total}=data.metrics;
  const n=evidence?data.evidence.length:assessed, d=evidence?total:applicable;
  const pct=d?Math.round(100*n/d):null;
  return <section className="panel x1-tracking" aria-label={evidence?"Evidence tracking":"Assessment tracking"}>
    <div aria-hidden="true" className="x1-ring" style={{background:"conic-gradient(var(--accent) "+(d?100*n/d:0)+"%,var(--line) 0)"}}>
      <b>{pct===null?"—":pct+"%"}</b>
    </div>
    <div>
      <h2>{evidence?"Evidence tracking":"Assessment tracking"}</h2>
      <p>{d?n+" / "+d:"Coverage unavailable"} · {evidence?"selected records with a reference":"confirmed applicable records assessed"}</p>
      <p>{evidence?"Each finding counts once. A reference alone cannot establish support.":"A completed test can record an unsuccessful finding."} Filters can overlap.</p>
      <div className="line">
        <button aria-pressed={!active} onClick={()=>select("")}>All {total}</button>
        {slices.map(s=><button key={s.label} aria-pressed={active===s.label} onClick={()=>select(active===s.label?"":s.label)}>
          {s.label} · {data.rows.filter(s.includes).length}
        </button>)}
      </div>
    </div>
  </section>
}
