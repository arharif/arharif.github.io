import {frameworkIds, type Framework} from "../console/editions.ts"
import type {Project} from "../console/project"
import type {Report} from "./intelligence"
import {shift,type Package} from "./engagement.ts"
import type {RiskRecord} from "../workspace/risk.ts"

// Each pair identifies a decision-critical record and the harm if the service
// relying on it loses integrity or availability. These are teaching assumptions.
export const scenarios:Record<Framework,[string,string][]>={
"nist-csf-2":[
["Maintenance window","An unplanned supplier session interrupts line calibration"],
["Batch release record","A lot ships before quality staff release it"],
["Telemetry alarm","An overheated machine remains in service"],
["Shift access roster","An unassigned operator retains console access"],
["Spare controller image","A replacement controller restarts with the wrong recipe"],
["Supplier escalation list","Night staff cannot reach the maintenance provider"],
["Production order","A duplicate order consumes scarce material"],
["Safety inspection log","An overdue interlock inspection goes unnoticed"],
["Recovery sequence","Dispatch resumes before stock counts reconcile"],
["Agent tool approval","A scheduling agent reschedules a protected maintenance slot"],
["Network zoning map","Remote maintenance reaches the wrong production cell"]],
"iso-27001":[
["ISMS boundary","A subcontracted field office escapes the audit sample"],
["Field tablet inventory","A missing tablet stays outside remote management"],
["Treatment approval","A site relies on an unfunded mitigation"],
["Applicability rationale","A necessary physical safeguard is omitted at a depot"],
["Contractor induction","A technician lacks instructions for reporting lost devices"],
["Service key register","A former contractor retains a substation key"],
["Maintenance media log","An unapproved image enters the field kit"],
["Audit population","An entire night shift is excluded from testing"],
["Corrective action file","Management closes a recurring depot exception prematurely"],
["Management review minutes","An unresolved supplier dependency has no sponsor"],
["Risk criteria","Two sites make opposite decisions on identical exposure"]],
"pci-dss":[
["Checkout redirect","A customer is sent to an unapproved checkout destination"],
["Terminal inventory","A substituted terminal remains in operation"],
["CDE boundary diagram","A connected support server misses required testing"],
["Payment script register","An unapproved script changes a checkout field"],
["Segmentation results","A shared back office route remains unexamined"],
["Processor responsibility matrix","Neither party monitors the hosted payment page"],
["Retention schedule","Expired payment records remain accessible to support"],
["Refund entitlement","A cashier can approve their own reversal"],
["Log review queue","A payment service anomaly misses investigation"],
["Service provider assurance","The merchant relies on an expired scope statement"],
["Remediation retest","Checkout returns to service with an unresolved finding"]],
"nist-800-53":[
["Research impact analysis","Sensitive research receives an inadequate protection baseline"],
["Baseline tailoring record","A local exception removes a required safeguard"],
["Inherited service statement","A laboratory assumes the host checks local users"],
["Build provenance","A research tool is distributed without traceable origin"],
["Repository authorisations","A departed fellow can modify shared analysis"],
["Audit review queue","Unusual changes to study results escape review"],
["Component inventory","An outdated dependency remains outside patch coverage"],
["Parameter register","Teams enforce different session limits on the same system"],
["Assessment objective","Testing accepts an interview without operational support"],
["Deficiency register","A repeat failure is hidden by a duplicate closure"],
["Continuous monitoring plan","A material platform change misses reassessment"]],
dora:[
["Critical function map","Management overlooks a dependency of payment settlement"],
["Carrier diversity map","A shared exchange disables both settlement links"],
["ICT contract exit plan","Data cannot be transferred before service termination"],
["Provider concentration ledger","A fourth party failure affects both primary suppliers"],
["Incident chronology","The response lead cannot establish the disruption duration"],
["Impact classification","Affected transactions are understated during escalation"],
["Resilience test scope","A recovery exercise excludes the authentication provider"],
["Reconciliation backlog","Clearing restarts with unmatched transfers"],
["Service recovery sequence","Downstream reporting resumes before settlement stabilises"],
["Supplier notice register","The bank misses a change in subcontracted processing"],
["Exercise action register","A recurring outage remains unresolved at the next test"]],
gdpr:[
["Purpose register","A member receives advertising based on a support request"],
["Consent withdrawal feed","A person who opted out is contacted again"],
["Rights request queue","A member cannot access their file in time"],
["Identity check log","A response discloses a different member’s correspondence"],
["Retention exception list","Closed complaints reveal personal circumstances for longer than necessary"],
["Processor instruction","A vendor reuses messages outside the requested service"],
["Analytics field map","A rare combination of fields identifies a member"],
["Rectification feed","An inaccurate address directs correspondence to a stranger"],
["Transfer assessment","Support histories become accessible in an unreviewed location"],
["Impact assessment","People with vulnerable circumstances face unexpected profiling"],
["Breach contact roster","Affected members cannot take protective action promptly"]],
"eu-ai-act":[
["Recruitment purpose statement","Candidate ranking is reused for dismissal decisions"],
["Role allocation","A product change leaves evaluation duties unassigned"],
["Classification decision","Recruiters rely on an unsupported exemption"],
["Training data review","Candidates with nontraditional histories are underrepresented"],
["Candidate information notice","Applicants cannot understand how ranking influences review"],
["Human review queue","A qualified candidate is screened out without intervention"],
["Override log","A reviewer cannot reconstruct a disputed rejection"],
["System instructions","An employer uses a score outside its evaluated context"],
["Competence record","A recruiter treats a recommendation as a final decision"],
["Monitoring sample","A pattern of rejection in one region remains hidden"],
["Change assessment","A new screening feature enters use without classification review"]],
"nist-ai-rmf":[
["Fraud triage objective","Investigators optimise alert volume at the expense of missed fraud"],
["Merchant cohort map","A small merchant segment is left out of evaluation"],
["False positive sample","Legitimate payments are held without sufficient review"],
["Threshold approval","A silent threshold change floods the manual queue"],
["Model release manifest","Evaluation results refer to an obsolete model"],
["Agent permission policy","An agent freezes a merchant account beyond its mandate"],
["Appeal disposition","Repeated false alerts prevent restoration of merchant access"],
["Drift monitor","A seasonal change hides a deterioration in recall"],
["Human override audit","Analyst interventions cannot be distinguished from model output"],
["Calibration dataset","Confidence scores overstate reliability on new merchants"],
["Rollback approval","A degraded classifier stays active during an incident"]],
"iso-22301":[
["Business impact analysis","A short authorisation outage exceeds merchant tolerance"],
["Recovery time objective","Teams restore reporting ahead of time-critical approvals"],
["Recovery point objective","A restored ledger omits acknowledged transactions"],
["Settlement cutoff calendar","A recovered batch misses regional clearing"],
["Standby capacity plan","The secondary region cannot absorb peak demand"],
["Contact cascade","Regional staff receive conflicting invocation instructions"],
["Alternate carrier register","Failover depends on the interrupted exchange"],
["Queue replay log","Replayed requests create duplicate merchant charges"],
["Exercise script","The rehearsal omits loss of the primary support team"],
["Failback checklist","Two regions post transactions concurrently"],
["Continuity action log","The next exercise repeats an unresolved failover delay"]],
itgc:[
["Posting permissions","One user creates and approves a loan adjustment"],
["Leaver reconciliation","A former employee can amend repayment terms"],
["Privileged access review","A support role can change ledger mappings unnoticed"],
["Rate table release","Interest accruals use an unapproved rate"],
["Emergency change record","A temporary posting rule persists through close"],
["Batch schedule","A missed accrual job understates income"],
["Interface control totals","Loan balances differ between servicing and the ledger"],
["Report parameters","The impairment report excludes delinquent accounts"],
["Backup verification","The close team cannot recover period-end balances"],
["Exception queue","Suspense transactions age without investigation"],
["Journal approval","A manual journal bypasses segregation of duties"]],
"soc-2":[
["Service description","A customer relies on an excluded processing service"],
["Commitment register","An availability promise lacks an operating control"],
["Subservice mapping","A provider control is assumed to cover tenant settings"],
["Tenant onboarding","A user receives another tenant’s settlement report"],
["Support access expiry","Temporary support access remains after case closure"],
["Evidence period calendar","A quarter of access reviews is omitted from readiness testing"],
["Release approval history","Customer-facing changes lack a design review"],
["Reconciliation totals","A daily report omits a processed settlement batch"],
["Availability log","A regional interruption is omitted from service reporting"],
["Customer responsibility list","A tenant omits an expected configuration check"],
["Exception follow-up","An unresolved deficiency is represented as remediated"]]
}
// The six independent failure mechanisms affect different lifecycle stages.
const modes=[
 ["A shared role permits an unreviewed amendment","A superseded value is authorised","Monthly permissions review","Split approval from preparation and test a rejected change"],
 ["A schema change drops a mandatory field","A partial record reaches operations","File-level checksum","Reconcile required fields to the originating record after each release"],
 ["The standby copy predates the last update","Failover restores a stale decision","Nightly replication","Rehearse failover and compare the last accepted entry on both sides"],
 ["The overnight queue has no substitute owner","An urgent exception misses handover","Weekday escalation list","Assign a deputy and test acknowledgement during a night shift"],
 ["An exception has no sunset condition","A temporary override persists at review","Manual waiver log","Require expiry and inspect a fresh sample after automatic withdrawal"],
 ["The upstream clock omits its time zone","Events are applied in the wrong order","Daily reconciliation","Record UTC and replay a pair of events across a date boundary"]
]
const ratings=[[[5,4],[4,5],[5,5]],[[3,4],[4,4],[5,3],[2,5]],[[2,3],[3,3],[4,2],[1,5]],[[2,2],[1,2],[1,3],[2,1]]]
export function provision(p:Project,report:Report){
 const f=p.framework,idx=frameworkIds.indexOf(f),assets=scenarios[f],ledger=p.findings!,model=p.engagement!
 const openCount=[52,46,55,47,51,48,53,49,50,45,54][idx],accepted=8-idx%4
 const active=report.actions.filter(a=>a.open),closed=report.actions.find(a=>!a.open)!
 const critical=4+idx%3,high=14+idx%5,medium=22-idx%7
 const roles=["Rharif Anass","Maya","Rayan","Service owner","Assurance lead"]
 const rows:RiskRecord[]=[]
 for(let n=0;n<66;n++){
  const sequence=(n*19+idx*7)%66
  const [asset,harm]=assets[sequence%11], [cause,event,safeguard,response]=modes[Math.floor(sequence/11)]
  const status=n<openCount?"Open":n<openCount+accepted?"Accepted":"Closed"
  const tier=n<critical?0:n<critical+high?1:n<critical+high+medium?2:3
  const [L,I]=ratings[tier][sequence%ratings[tier].length]
  const candidates=status==="Closed"?[closed]:active
  const words=(asset+" "+harm).toLowerCase().match(/[a-z]{5,}/g)||[]
  const score=(row:typeof closed)=>words.filter(w=>row.title.toLowerCase().includes(w)).length
  const offset=n%candidates.length
  const a=candidates.slice(offset).concat(candidates.slice(0,offset)).sort((x,y)=>score(y)-score(x))[0]
  const id=f.toUpperCase()+"-R"+String(n+1).padStart(2,"0")
  const due=shift("2026-09-30",status==="Closed"?-5:tier===0?21+n:tier===1?35+n*2:100+sequence*10)
  const v=ledger.entries[a.id]
  if(!v.risk)v.risk=id
  rows.push({id,asset,threat:asset+" · "+event,vulnerability:cause,businessImpact:harm+". The rating assumes the failure persists until the next review.",likelihood:Math.min(L+1,5),impact:Math.min(I+(sequence%2),5),residualLikelihood:L,residualImpact:I,controls:a.id,safeguard,treatment:response+" · "+asset,owner:roles[sequence%roles.length],unit:v.initiative,status,openedDate:shift("2026-07-01",sequence),reviewDate:status==="Closed"?"2026-09-25":shift(due,-4),dueDate:due,acceptance:status==="Accepted"?"Service owner accepts temporary residual exposure while "+safeguard.toLowerCase()+" remains effective. Reopen at review or on any exception.":"",evidence:status==="Closed"?v.closure:v.reference})
 }
 p.risks=rows
 const approved=[1800000,990000,1470000,1150000,2320000,640000,860000,1230000,1950000,780000,920000][idx]
 const spent=idx===0?540000:Math.round(approved*(0.17+idx/65))
 p.programmeFinance={currency:"USD",approved,spent,committed:Math.round(approved*.23),forecast:Math.round(approved*(.94+idx%4*.04)),rate:72+idx*3,history:[]}
 p.outlook={asOf:"2026-09-30",annualClosures:5+idx%4,annualNew:2+idx%3}
 active.forEach((a,i)=>{
   const v=ledger.entries[a.id]
   const offset=Math.floor(700*i/active.length)
   v.start=shift("2026-09-22",offset);v.due=shift(v.start,35+i%6*8)
   v.progress=offset>8?"Open":"In progress"
   v.owner=roles[i%roles.length]
   v.benefit="Prevent this service impact · "+assets[i%11][1]+". Verify at owner review."
   v.investment="USD "+(Number(v.effort)*(72+idx*3)).toLocaleString("en-GB")+" requested for labour"
 })
 // Each service gets an implementation ticket and a dependent acceptance test.
 model.capacity.push({owner:"Maya",hours:36},{owner:"Rayan",hours:36})
 const gate=model.tasks.at(-1)!
 // Width, interval, implementation days and independent verification days.
 const waves:Record<Framework,[number,number,number,number]>={
   "nist-csf-2":[2,14,6,4],"iso-27001":[1,10,5,3],"pci-dss":[3,21,9,5],
   "nist-800-53":[2,21,11,6],dora:[2,18,8,6],gdpr:[3,14,4,5],
   "eu-ai-act":[1,15,8,4],"nist-ai-rmf":[2,12,5,4],
   "iso-22301":[3,24,12,8],itgc:[1,9,4,3],"soc-2":[2,16,7,5]
 }
 const [width,interval,build,verify]=waves[f]
 for(const [i,[asset,harm]] of assets.entries()){
  const start=shift("2026-10-05",Math.floor(i/width)*interval+i%width)
  const [cause,,safeguard,response]=modes[(i+idx)%6]
  const first:Package={...gate,id:"S"+(i+1),title:asset+" · "+response,after:gate.id,milestone:false,percent:0,actual:0,finished:"",estimate:16+i%3*4,category:"Task",owner:i%2?"Maya":"Rayan",consult:"Rharif Anass",start,end:shift(start,build-1),notes:cause,deliverable:asset+" · revised operating procedure",acceptance:"Owner demonstrates the safeguard and documents how to prevent this outcome. "+harm+".",reference:rows.find(r=>r.asset===asset)!.controls}
  const second:Package={...first,id:first.id+"-T",title:"Verify "+asset.toLowerCase()+" under exception conditions",packageId:first.id,category:"Test",after:first.id,start:shift(start,build+1),end:shift(start,build+verify),estimate:verify*2,owner:"Reviewer",deliverable:"Retest log · "+asset,acceptance:"Compare the change against the prior safeguard ("+safeguard.toLowerCase()+"). Record the observed exception, reviewer and decision."}
  model.tasks.push(first,second);model.baseline.push({...first},{...second})
 }
}
