import {useLayoutEffect,useState} from "react"
import {ArrowRight, Network, ShieldCheck, Factory, Siren, GitFork, Search, Files, SlidersHorizontal, Landmark, Bot, Eye, RotateCcw, Undo2} from "lucide-react"
import {safeStorage} from "@/lib/storage"
import {save, useDesk, url} from "./shared"
import Networking from "./Networking"
import {missions, flatten, validateSession, type Mission} from "./missions"

const symbols=[Network,ShieldCheck,Factory,Siren,GitFork,Search,Files,SlidersHorizontal,Landmark,Bot,Eye]
export const labs=[{id:"network",name:"Networking",brief:"Build an office network. Troubleshoot a service and enforce staff-only access to the portal."},...missions].map(m=>({...m,skills:m.brief,href:url("labs","nist-csf-2",false,m.id)}))
const key=(m:Mission)=>"x1:missions:1:"+m.id
function restore(m:Mission){
 const raw=safeStorage.get(key(m))
 if(raw)try{return {...validateSession(m,raw),corrupt:false}}catch{/* keep the original for export */}
 return {values:flatten(m).map(()=>0),passed:0,corrupt:!!raw,version:1}
}
export function Labs(){
 const {item}=useDesk()
 const mission=missions.find(m=>m.id===item)
 useLayoutEffect(()=>{if(labs.some(l=>l.id===item))safeStorage.set("x1:last-lab",item)},[item])
 return <>
 <div className="line spread"><h1>Cyber Labs</h1>{item&&<a href={url("labs")} className="external">All labs</a>}</div>
 {item==="network"?<Networking/>:mission?<Challenge key={mission.id} mission={mission}/>:<>
 <p>Practise on fictional systems. Checkpoints stay in this browser. Previous lab records remain available through Workspaces.</p>
 <div className="grid three lab-list">{labs.map((l,i)=>{
 const Icon=symbols[i]
 const n=i?restore(missions[i-1]).passed:0
 return <a key={l.id} className="panel" href={l.href}>
 <div className="line spread lab-label"><Icon aria-hidden/><small>{i?"Simulation · "+n+" / 6":"10 network exercises"}</small></div>
 <h2>{l.name}</h2><p>{i?missions[i-1].steps[0][0]+" → "+missions[i-1].steps[5][0].split(" · ").at(-1):l.skills}</p>
 {i>0&&<progress aria-label={l.name+" progress"} max="6" value={n}/>}
 <span className="external">{n===6?"Review report":n?"Resume":"Open lab"} <ArrowRight/></span></a>
 })}</div></>}
 </>
}
function Challenge({mission:m}:{mission:Mission}){
 const [state,set]=useState(()=>restore(m)),[history,track]=useState<typeof state[]>([]),[notice,say]=useState(""),[error,warn]=useState(false)
 const {values,passed}=state, [checks,outcome]=m.run(values),fields=flatten(m)
 function write(next:typeof state,remember=true){
  if(remember)track([...history.slice(-29),state])
  const raw=JSON.stringify(next)
  set(next);safeStorage.set(key(m),raw);warn(safeStorage.get(key(m))!==raw)
 }
 function change(i:number,n:number){
  const updated=values.map((v,j)=>j===i?n:v)
  const broken=m.run(updated)[0].slice(0,passed).findIndex(x=>!x)
  write({...state,values:updated,passed:broken<0?passed:broken})
  say(broken<0?"Settings changed. Validate to continue.":"An earlier condition changed. Recheck step "+(broken+1)+".")
 }
 function validate(){
  const issue=checks.slice(0,passed+1).findIndex(x=>!x)
  if(issue>=0)return say("Retry · "+m.steps[issue][1]+" "+outcome.join(" · "))
  write({...state,passed:passed+1})
  say("Validated · "+m.steps[passed][0]+". "+outcome.join(" · "))
 }
 const reset=()=>{if(confirm("Clear this mission and its checkpoint?")){track([]);write({version:1,passed:0,corrupt:false,values:fields.map(()=>0)},false);say("Mission reset.")}}
 if(state.corrupt)return <div role="alert">Checkpoint cannot be read. <button onClick={()=>save(m.id+"-raw",safeStorage.get(key(m)))}>Export original</button><button onClick={reset}>Reset</button></div>
 return <section className="challenge">
 <header><h2>{m.name}</h2><p>{m.brief}</p></header>
 <div className="line spread"><strong>{passed} / 6 validated</strong><progress aria-label="Validated steps" max={6} value={passed}/><button disabled={!history.length} onClick={()=>{write(history.at(-1)!,false);track(history.slice(0,-1));say("Last change undone.")}}><Undo2/> Undo</button>
 <button onClick={reset}><RotateCcw/> Reset</button></div>
 {error&&<p role="alert">Changes are in memory only. <button onClick={()=>write(state,false)}>Retry save</button></p>}
 <div className="mission-space">
 <ol>{m.steps.map(([title],i)=><li key={title} aria-current={passed===i?"step":undefined}>{i<passed?"✓":i+1} · {title}</li>)}</ol>
 <div>
 <div className="lab-flow" role="group" aria-label="Configured steps">
 {m.steps.slice(0,Math.min(6,passed+1)).map(([title,,parts],n)=>{
  const at=m.steps.slice(0,n).reduce((a,v)=>a+v[2].length,0)
  return <div key={title} data-status={n<passed?"validated":"draft"}>
  <small>{n<passed?"✓ Verified":"Editing"} · {title}</small>
  {parts.map(([label,...choices],j)=><span key={label}>{label} · <b>{choices[values[at+j]-1]||"—"}</b></span>)}
  </div>})}</div>
 <div className="model-output" role="group" aria-label="Simulation output">{outcome.map((o,i)=><b key={i}>{o}</b>)}</div>
 {passed===6?<section><h3>Mission complete</h3><p>All six conditions hold together. Review how the configuration produced this result.</p>
 <ol>{m.steps.map(([title,hint])=><li key={title}><strong>{title}</strong> · {hint}</li>)}</ol>
 <button onClick={()=>save(m.id+"-report",{lab:m.name,settings:fields.map(([label,...opts],i)=>[label,opts[values[i]-1]]),checks,outcome})}>Export completion report</button></section>:
 <section><h3>{m.steps[passed][0]}</h3><p>{m.steps[passed][1]}</p></section>}
 {m.steps.slice(0,passed+1).map(([title,hint,parts],step)=>{
 const offset=m.steps.slice(0,step).reduce((n,s)=>n+s[2].length,0)
 const controls=<div className="formgrid">{parts.map(([label,...options],i)=><label key={label}>{label}<select value={values[offset+i]} onChange={e=>change(offset+i,+e.target.value)}><option value={0}>Unconfigured</option>{options.map((v,j)=><option key={v} value={j+1}>{v}</option>)}</select></label>)}</div>
 return step===passed?<div key={title}>{controls}<details><summary>Hint</summary>{hint} Check the effect on {outcome[0].toLowerCase()} and the other live indicators before validating.</details></div>:<details key={title}><summary>✓ {title}</summary>{controls}</details>
 }).reverse()}
 {passed<6&&<button className="primary" onClick={validate}>Validate step {passed+1} <ArrowRight/></button>}
 <p role="status">{notice}</p>
 </div></div></section>
}
