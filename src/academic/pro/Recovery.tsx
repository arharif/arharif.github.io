import {useState} from "react";
import {parseProject as readStudio, projectKey, isExpired} from "../studio/persistence";
import {blank, parseProject} from "../console/project";
import {catalogue} from "../console/catalogue";
import {frameworkIds,names,type Framework} from "../console/editions";
import {emptyLedger} from "./methods";
import {demoUrl} from "./shared";

// Recovery never writes to either project store. The ordinary import guard
// checks the destination again and requires confirmation before replacing it.
function projectCopy(raw:string,id:Parameters<typeof projectKey>[0],f:Framework){
  const old=readStudio(raw);
  if(old.caseId!==id || isExpired(old.savedAt) || Date.parse(old.savedAt)>Date.now()+60000) throw Error();
  const {studio,asOf,rows}=old.data;
  const findings=emptyLedger(f), allowed=new Set(catalogue(f).items.map(c=>c.id));
  const same=studio.findings.filter(r=>r.framework===f);
  for(const r of same){
    if(!allowed.has(r.controlId)||same.filter(v=>v.controlId===r.controlId).length!==1) continue;
    const draft={scope:r.applicability,owner:r.owner,reference:r.evidence,rationale:r.rationale,
      test:r.currentState,committed:"No",review:"Pending"};
    if(Object.values(draft).every(v=>v.length<=1500))findings.entries[r.controlId]=draft;
  }
  const copy=parseProject(JSON.stringify({...blank(f),start:asOf,risks:rows,findings,demo:true,name:"Recovered · "+id}));
  const count=Object.keys(findings.entries).length;
  return {copy,count,unmapped:studio.findings.length-count,tasks:studio.tasks.length};
}
function download(name:string,raw:string){
  const url=URL.createObjectURL(new Blob([raw],{type:"application/json"}));
  const el=document.createElement("a");
  el.href=url;el.download=name+".json";el.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
export default function Recovery(){
  const [f,choose]=useState<Framework>(frameworkIds[0]);
  const [show,toggle]=useState(false);
  return <details className="panel" onToggle={e=>toggle(e.currentTarget.open)}>
    <summary>Recover earlier fictional projects</summary>
    <p>Keep the original JSON file. The converted file contains the risk register and matching control drafts only. It omits reviews, ratings, unrecognised or conflicting findings, schedules, privacy work and lab drafts. Reconcile the source before recording new results.</p>
    <label>Conversion framework <select value={f} onChange={e=>choose(e.target.value as Framework)}>
      {frameworkIds.map(i=><option key={i} value={i}>{names[i]}</option>)}
    </select></label>
    {show&&(["paysecure","petroshield","smartfactory"] as const).map(id=>{
      let raw:string|null;
      try{raw=localStorage.getItem(projectKey(id))}catch{return <p key={id}>Storage unavailable for {id}.</p>}
      if(!raw)return <p key={id}>{id} · No earlier file found</p>;
      try{
        const data=projectCopy(raw,id,f);
        return <section key={id}><h3>{id}</h3>
          <p>{data.copy.risks.length} risks · {data.count} matching drafts · {data.unmapped} findings and {data.tasks} tickets kept only in the original</p>
          <div className="line">
            <button className="btn" onClick={()=>download(id+"-studio-v2",raw)}>Save original</button>
            <button className="btn" onClick={()=>download(id+"-"+f+"-recovery-v1",JSON.stringify(data.copy))}>Save converted copy</button>
            <a href={demoUrl(f,"risks")}>Open fictional register</a>
          </div>
          <p>Export the current demo before importing the converted copy. Confirming import replaces its edits. Personal projects stay separate.</p>
        </section>
      }catch{return <p key={id} role="status">{id} · Expired, damaged or incompatible file. Conversion stopped. No changes made.</p>}
    })}
  </details>
}
