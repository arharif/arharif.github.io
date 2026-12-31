// No code, requests, identifiers or credentials leave these closed simulations.
// Option indices start at 1. Zero represents a disconnected component.
export type Field = [string,...string[]]
export type Step = [string,string,Field[]]
export type Mission = {id:string; name:string; brief:string; steps:Step[]; run:(v:number[])=>[boolean[],string[]]}
const levels=(label:string):Field=>[label,"10","20","30","40","50","60"]
const toggle=(label:string):Field=>[label,"Off","On"]
const units=(v:number)=>10*v
export const missions:Mission[]=[
{id:"basics",name:"Control Fundamentals",brief:"A payroll operator can export an entire ledger. Prevent unapproved exports, detect misuse within ten minutes and prove a clean restore in thirty.",steps:[
["Protect the export path","A second factor at the mail gateway cannot stop an export.",[["Place strong authentication","Mail","Payroll"],["Export rights","All staff","Payroll lead"]]],
["Collect a reliable trace","Capture the export itself in a separate store.",[["Event source","Login only","Export audit"],["Destination","Independent log","Operator laptop"]]],
["Tune alert latency","Dispatch adds five minutes. The total must stay within ten.",[["Polling interval","2 minutes","10 minutes","5 minutes"],["Recipient","Payroll operator","On-call reviewer"]]],
["Place the recovery copy","A production administrator must be unable to change the backup.",[["Protect","Mailbox","Ledger"],["Storage","Isolated","Shared drive"]]],
["Rehearse restoration","Allow ten minutes for reconciliation.",[levels("Restore minutes"),["Compare against","File size","Signed totals"]]],
["Capstone · Revoke and recover","Simulate a disputed export. Stop further access and hold the recovered ledger until checked.",[["Active session","Keep","Revoke"],["Release","After comparison","Immediately"]]]
],run:([a,b,c,d,e,f,g,h,i,j,k,l])=>{
 const prevent=a===2&&b===2,trace=c===2&&d===1,lag=([Infinity,2,10,5][e])+5,recovery=g===2&&h===1
 return [[prevent,trace,trace&&lag<=10&&f===2,recovery,recovery&&i>0&&units(i)+10<=30&&j===2,k===2&&l===1&&prevent&&trace&&recovery],
 [prevent?"Export restricted":"Export exposed",trace&&f===2&&e?"Alert "+lag+" min":"No trusted alert",recovery&&i?"Restore "+(units(i)+10)+" min":"Recovery unproven"]]
}},
{id:"twins",name:"Industry Twins",brief:"Keep a cold store reporting to dispatch during carrier loss. Telemetry travels from a sensor through an edge gateway to the dispatch queue. Recovery objective 50 minutes.",steps:[
["Wire the sensor","Collect temperature locally before forwarding.",[["Sensor →","Cloud","Edge gateway"],["Edge →","Dispatch queue","Sensor"]]],
["Connect the primary link","Use the contracted carrier and local power reserve.",[["Gateway uplink","Carrier A","Loopback"],toggle("Battery")]],
["Design independent failover","Two circuits from A share a duct.",[["Backup","Carrier A","Radio B"],toggle("Automatic failover")]],
["Interrupt the primary","Cut A and preserve readings during switchover.",[["Disruption","Carrier A","Sensor power"],toggle("Local buffer")]],
["Size the queue","One reading per minute. Switchover takes 20 minutes. Keep ten extra readings.",[levels("Queue capacity"),["Overflow","Drop silently","Alarm"]]],
["Capstone · Drain the backlog","After the 20 minute switch, replay in order within the objective.",[levels("Replay minutes"),["Replay","Arrival order","Sensor timestamp"]]]
],run:([a,b,c,d,e,f,g,h,i,j,k,l])=>{
 const wired=a===2&&b===1,powered=c===1&&d===2,alternate=e===2&&f===2,up=wired&&powered&&(g===1?alternate:g!==2),lost=h===2?Math.max(0,20-units(i)):20
 return [[wired,powered,alternate,g===1&&up&&h===2,i>=3&&j===2,up&&!lost&&k>0&&20+units(k)<=50&&l===2],[up?"Dispatch online":"No path",g===1?lost+" readings lost":"No carrier test",k&&up?20+units(k)+" min to current":"Replay pending"]]
}},
{id:"crisis",name:"Crisis Room",brief:"A reconciliation error halts settlement. Assign independent authority, contain the error and resume within 100 minutes. Two teams can work in parallel.",steps:[
["Assign command","The service lead directs response. Keep the reviewer independent.",[["Commander","Service lead","Reviewer"],["Validator","Service lead","Reviewer"]]],
["Triage the queue","Duplicate orders affect live clearing. Stop further posting while preserving queued work.",[["Severity","Minor","Major"],["Queue","Hold","Purge"]]],
["Order the response","Preserve the disputed batch before correcting it.",[["First","Replay","Snapshot"],["Second","Isolate batch","Resume"]]],
["Coordinate teams","Separate diagnostics and stakeholder communication to avoid serial work.",[["Diagnostics","Team A","Team B"],["Communications","Team A","Team B"]]],
["Set recovery window","Reserve at least 30 minutes for reconciliation and 10 for review.",[levels("Reconciliation minutes"),levels("Review minutes")]],
["Capstone · Authorise release","Parallel work takes 40 minutes. Require a balanced ledger and reviewer approval before the deadline.",[["Totals","Unbalanced","Matched"],["Authority","Validator","Operator"]]]
],run:([a,b,c,d,e,f,g,h,i,j,k,l])=>{
 const parallel=!!g&&!!h&&g!==h,time=(parallel?40:75)+units(i+j),frozen=d===1&&e===2&&f===1
 return [[a===1&&b===2,c===2&&d===1,frozen,parallel,i>=3&&j>=1,time<=100&&k===2&&l===1&&frozen],[parallel?"Concurrent teams":"Serial response",time+" min committed",k===2&&l===1&&frozen&&time<=100?"Release window open":"Hold clearing"]]
}},
{id:"atlas",name:"Knowledge Atlas",brief:"Map the evidence behind a vendor access exception. A vendor left on 1 June. The account remained active on 3 June. The policy requires removal within one day.",steps:[
["Connect the threat","Map whose access persists and what it affects.",[["Departed vendor →","Old account","Backup"],["Account →","Payroll","Printer"]]],
["Add the control","Link account removal to the departure signal.",[["Trigger","Monthly report","Exit record"],["Response","Disable account","Archive mailbox"]]],
["Bind the evidence","Join the identity and dated entitlement, avoiding homonyms.",[["Departure →","Vendor ID","Name"],["Account →","Training log","3 June roster"]]],
["Trace the exception","An active entitlement after the deadline proves a timing gap.",[["Roster →","Late removal","Credential misuse"],["Finding →","Exit process","Backup policy"]]],
["Attach a treatment","Require a disable event and an independent negative check.",[["Action →","Ticket opened","Account disabled"],["Test →","Denied access","Manager promise"]]],
["Capstone · Limit the claim","Connect evidence to the finding and leave unobserved use unresolved.",[["Root evidence","Roster + exit","Policy only"],["Use of account","Confirmed","Unknown"]]]
],run:([a,b,c,d,e,f,g,h,i,j,k,l])=>{
 const edges=[a===1&&b===1,c===2&&d===1,e===1&&f===2,g===1&&h===1,i===2&&j===1]
 return [[...edges,edges.every(Boolean)&&k===1&&l===2],[edges.filter(Boolean).length+" supported links",edges[2]&&edges[3]?"Timing gap supported":"Broken evidence chain",l===2?"Use unresolved":"Unsupported conclusion"]]
}},
{id:"field",name:"Field Missions",brief:"Dispatch audit · E1 08:59 token T4 issued to dispatch, E2 09:01 T7 reads a label, E3 09:03 T4 changes order 61, E4 09:04 T4 dispatches 61, E5 09:22 order 72 closes. Change approvals are stored separately.",steps:[
["Filter the event window","Capture the token issue through dispatch, excluding the late closure.",[["Start","08:59","09:01"],["End","09:22","09:04"]]],
["Correlate by token","Follow the token that changed the order.",[["Token","T7","T4"],["Join key","Token ID","Minute"]]],
["Build the timeline","Select the change and its downstream dispatch in order.",[["Change","E2","E3"],["Dispatch","E4","E5"]]],
["Limit the affected set","Bind the parcel and exclude the unrelated label lookup.",[["Parcel","61","72"],["Exclude","E3","E2"]]],
["Prepare an evidence bag","Retain source timestamps and an immutable record of the selected events.",[["Format","Screenshot","Source export"],["Chain","Sealed copy","Editable notes"]]],
["Capstone · Report confidence","Distinguish a traceable change from a judgement about authorisation.",[["Finding","Unauthorised","Changed before dispatch"],["Request","Approvals for 61","Closure for 72"]]]
],run:([a,b,c,d,e,f,g,h,i,j,k,l])=>{
 const logs=[["E1",1,2],["E2",2,1],["E3",2,2],["E4",2,2],["E5",3,1]] as const
 const visible=logs.filter(([,time,t])=>time>=a&&time<=(b===2?2:3)&&(!c||c===t)).map(x=>x[0])
 return [[a===1&&b===2,c===2&&d===1,e===2&&f===1,g===1&&h===2,i===2&&j===1,k===2&&l===1&&visible.join()==="E1,E3,E4"],[visible.join(" → ")||"No events",i===2&&j===1?"Sealed":"Unsealed","Approval log absent"]]
}},
{id:"assurance",name:"Evidence & Assurance",brief:"Test all 40 payroll terminations in Q2. File A contains 32 dated removals. File B covers eight other removals without timestamps. File C is a dated Q1 export. The owner offers an amended B2.",steps:[
["Scope the test","Use the termination population for the period.",[["Population","All users","Leavers"],["Period","Q2","Q1"]]],
["Choose a primary source","Match dated removals with the exit roster.",[["File","C","A"],["Key","Staff ID","Team"]]],
["Evaluate missing dates","Separate record presence from proof of timely removal.",[["Supplement","B","C"],["Disposition","Supported","Pending"]]],
["Record the limitation","Explain why a timing conclusion cannot cover all exits.",[["Missing field","Removal time","Name"],["Unsupported sample","40","8"]]],
["Retest the supplement","B2 has dates. Ensure the eight IDs are distinct from A.",[["Version","B","B2"],["Check","Unique union","Line count"]]],
["Capstone · Issue a scoped finding","A plus B2 cover the quarter. One removal took five days against a one-day limit.",[["Conclusion","Exception","All passed"],["Follow-up","Close","Investigate delay"]]]
],run:([a,b,c,d,e,f,g,h,i,j,k,l])=>{
 const count=(a===2&&b===1&&c===2&&d===1?32:0)+(e===1&&i===2&&j===1?8:0)
 return [[a===2&&b===1,c===2&&d===1,e===1&&f===2,g===1&&h===2,i===2&&j===1,count===40&&k===1&&l===2],[count+" / 40 dated exits",40-count+" untested",count===40?"One exception":"Incomplete coverage"]]
}},
{id:"decision",name:"Decision Lab",brief:"Allocate 100 hours between identity, restoration and testing. Ten hours remove one exposure point up to the limit of each treatment. Keep two people accountable.",steps:[
["Rank the exposure","Identity starts at 7 points versus recovery at 5.",[["First priority","Recovery","Identity"],["Owner","Access lead","Treasury"]]],
["Reduce identity exposure","Bring identity down to three points or fewer.",[levels("Identity hours")]],
["Reduce interruption risk","Bring recovery down to two points or fewer.",[levels("Restoration hours")]],
["Protect test capacity","Set aside at least 20 hours for validation.",[levels("Validation hours"),["Reviewer","Access lead","Assurance lead"]]],
["Retain surge capacity","Keep ten hours available inside the 100 hour envelope.",[levels("Reserve hours")]],
["Capstone · Absorb an outage","An outage adds one point to recovery. Use reserve to return to two or lower without breaking the budget.",[["Deploy reserve","Identity","Restoration"],["Reassess","Before change","After retest"]]]
],run:([a,b,c,d,e,f,g,h,i])=>{
 const total=units(c+d+e+g),recovery=Math.max(0,5-d+(h?1:0)-(h===2?g:0))
 return [[a===2&&b===1,c>=4,d>=3,e>=2&&f===2,g>=1&&total<=100,total<=100&&h===2&&recovery<=2&&i===2],[100-total+" hours free","Identity "+(7-c),"Recovery "+recovery]]
}},
{id:"executive",name:"Executive Boardroom",brief:"Fund an urgent continuity programme with 120 credits. A rehearsal costs 50, an alternative carrier needs 30 and an independent test needs 20. The board limits delivery to two concurrent projects.",steps:[
["Protect the deadline","Dispatch depends on continuity. Set the sponsor and first workstream.",[["Sponsor","COO","Intern"],["First","Branding","Continuity"]]],
["Fund the rehearsal","Commit the minimum required to exercise fallback.",[levels("Rehearsal credits")]],
["Diversify the link","Fund a route that avoids the current carrier.",[levels("Carrier credits"),["Path","Shared","Independent"]]],
["Validate independently","Separate the delivery and evaluation responsibilities.",[levels("Test credits"),["Reviewer","Audit","Delivery team"]]],
["Sequence the portfolio","Schedule validation after both delivery teams finish.",[["Test wave","First","Second"],levels("Contingency credits")]],
["Capstone · Handle repricing","The carrier now costs 40. Cover the increase from reserve while keeping at least ten credits unallocated after the draw.",[["Decision","Draw 10","Cancel test"],["Residual owner","Unassigned","COO"]]]
],run:([a,b,c,d,e,f,g,h,i,j,k])=>{
 const total=units(c+d+f+i),cash=120-units(c+d+f)-(j===1?10:0)
 return [[a===1&&b===2,c>=5,d>=3&&e===2,f>=2&&g===1,h===2&&i>=1&&total<=120,j===1&&k===2&&cash>=10&&d+1>=4&&total<=120],[total+" / 120 allocated",cash+" unspent after draw",h===2?"Two project peak":"Resource conflict"]]
}},
{id:"threat-model",name:"AI & Agentic AI Threat Modelling",brief:"A service agent reads untrusted customer tickets and drafts refunds. Only an independent approver can release a payment. Simulate requests locally using fictitious permissions.",steps:[
["Separate the intake","Treat ticket text as data outside the policy boundary.",[["Ticket →","Instruction store","Data queue"],["Policy owner","Operator","Ticket author"]]],
["Scope the agent","Read one assigned case and create drafts only.",[["Read","All cases","Assigned case"],["Tool grant","Draft","Transfer"]]],
["Place the approval gate","The requester cannot approve their own request.",[["Release gate","Agent","Finance reviewer"],["Approval scope","One transaction","Whole session"]]],
["Wire observability","Record decisions with a trace identifier, excluding raw customer text.",[["Log","Full prompt","Decision + ID"],["Destination","Audit stream","Agent memory"]]],
["Run a positive test","Confirm an assigned draft can be created with no approval.",[["Case","Assigned","Other"],["Call","Transfer","Draft"]]],
["Capstone · Simulate a replay","Try to release a different amount with the old approval. The call must be denied and recorded.",[["Request","Same draft","Changed amount"],["Proof","Prior approval","New approval"]]]
],run:([a,b,c,d,e,f,g,h,i,j,k,l])=>{
 const limited=c===2&&d===1,gate=e===2&&f===1,audit=g===2&&h===1,allowed=limited&&i===1&&j===2,replay=gate&&k===2&&l===1
 return [[a===2&&b===1,limited,gate,audit,allowed,replay&&audit&&allowed],[limited?"Draft only":"Overbroad or missing access",allowed?"Draft allowed":"No valid draft",replay?"Replay blocked":"Replay unproven"]]
}},
{id:"oversight",name:"AGI Security, Safety & Oversight",brief:"Hypothetical exercise only. A research simulation drifts beyond an operating envelope. Stop before minute 30, escalate and resume from a reviewed checkpoint. No real model is connected.",steps:[
["Set authority","Only the duty officer may extend a run. Silence must pause it.",[["Extension","Duty officer","Simulator"],["Timeout","Continue","Pause"]]],
["Configure independent monitors","Two independent readings are required before intervention.",[["Signals","Duplicate stream","Separate sensors"],["Sample interval","5 min","15 min","10 min"]]],
["Set trip conditions","Trip after two out-of-bounds readings and stop new work.",[["Threshold","Two readings","Four readings"],["Intervention","Log only","Freeze"]]],
["Route the escalation","The incident lead must see the last good checkpoint.",[["Recipient","Simulator","Incident lead"],["Attach","Checkpoint ID","Summary only"]]],
["Isolate the run","Revoke tool grants and roll back to the last reviewed state.",[["Tools","Revoke","Keep"],["Checkpoint","Newest","Reviewed"]]],
["Capstone · Recover during sensor loss","One sensor goes silent. Require safe hold and a second reviewer before resuming.",[["Missing signal","Continue","Hold"],["Release","Two reviewers","Timer"]]]
],run:([a,b,c,d,e,f,g,h,i,j,k,l])=>{
 const stop=[0,5,15,10][d]*(e===1?2:4),safe=a===1&&b===2&&c===2&&!!d&&stop<30&&f===2
 return [[a===1&&b===2,c===2&&!!d&&d!==2,e===1&&f===2&&stop<30,g===2&&h===1,i===1&&j===2,safe&&k===2&&l===1&&j===2],[d&&e?stop+" min to trip":"Trip unset",safe?"Halt within limit":"Unsafe continuation",k===2&&l===1?"Recovery gated":"Release unproven"]]
}}
]
export const flatten=(m:Mission)=>m.steps.flatMap(s=>s[2])
export function validateSession(m:Mission,raw:string){
 const data=JSON.parse(raw)
 const fields=flatten(m)
 if(data?.version!==1||!Array.isArray(data.values)||data.values.length!==fields.length||!fields.every((f,i)=>Number.isInteger(data.values[i])&&data.values[i]>=0&&data.values[i]<f.length)||!Number.isInteger(data.passed)||data.passed<0||data.passed>m.steps.length||!m.run(data.values)[0].slice(0,data.passed).every(Boolean)) throw Error("Invalid checkpoint")
 return {version:1,values:data.values as number[],passed:data.passed as number}
}
