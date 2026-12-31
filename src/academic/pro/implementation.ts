import type { Framework } from "../console/editions.ts";

// X1 project estimates in person-hours. The gates are management decisions,
// separate from the official structure or conformance of a standard.
type Phase = [activity:string, output:string, acceptance:string, hours:number];
export const implementation:Record<Framework,Phase[]> = {
 "nist-csf-2":[
 ["Frame the production mission","Profile charter","Operations names the essential service and disruption limit.",20],
 ["Assign risk authority","Governance map","A named sponsor can resolve supplier exceptions.",14],
 ["Trace production dependencies","Asset and supplier inventory","Trace a customer order across the site boundary.",24],
 ["Build the Current Profile","Observed outcomes","Link each claim to a sample and date.",28],
 ["Agree Target Profile and Tier context","Target outcomes","Explain priorities and governance separately.",16],
 ["Fund priority gaps","Sequenced action plan","An owner accepts each urgent gap and due date.",12],
 ["Pilot access and detection changes","Pilot record","Review a vendor entitlement and trace its monitoring signal.",32],
 ["Exercise recovery and set review cadence","Profile decision","Reconcile a restored order and record remaining gaps.",0]],
 "iso-27001":[
 ["Define the ISMS boundary","Context and interfaces","Include outsourced processing and interested parties.",18],
 ["Mandate security objectives","Policy and responsibilities","Leadership assigns measures and accountable owners.",16],
 ["Apply risk criteria","Risk register","Two assessors reproduce one risk decision.",22],
 ["Approve treatments and reconcile the SoA","Statement of Applicability","Trace required controls and justify Annex A omissions.",32],
 ["Operate the access workflow","Access review file","Sample a changed role and confirm removal.",24],
 ["Run the internal audit","Audit report","Document scope, impartiality and sampled exceptions.",26],
 ["Hold management review","Improvement decisions","Owners accept corrective action and a verification date.",0]],
 "pci-dss":[
 ["Inventory payment channels","Payment flow","Identify redirect, terminal and support paths without card data.",24],
 ["Map CDE connectivity","Segmentation diagram","Identify all connected and security-impacting components.",30],
 ["Validate responsibility boundaries","Provider matrix","Name a testing party for each shared service.",16],
 ["Implement configuration and log controls","Configuration change record","Confirm approved settings and timestamped events.",34],
 ["Test access and segmentation","Testing register","Reconcile the sample to scoped components.",28],
 ["Correct and retest exceptions","Retest file","Match the revised configuration to a fresh result.",20],
 ["Determine readiness reporting","Reporting decision","Identify the recipient, reporting route and outstanding limitations.",0]],
 "nist-800-53":[
 ["Describe the research platform","System boundary","Name information types, mission impact and external interfaces.",19],
 ["Select and tailor the baseline","Tailoring log","Distinguish security baseline selection from privacy needs.",32],
 ["Allocate parameters and inheritance","Implementation statements","Confirm provider responsibilities and local parameters.",24],
 ["Implement and plan examinations","Assessment plan","Connect methods and depth to selected objectives.",36],
 ["Evaluate control objectives","Assessment results","Retain examination, interview or test evidence for each result.",30],
 ["Commission continuous monitoring","POA&M review","Give deficiencies milestones, owners and reassessment triggers.",0]],
 dora:[
 ["Determine entity obligations","Applicability record","Document the entity role and relevant supervisory authority.",21],
 ["Map functions to ICT providers","Dependency register","Trace critical or important functions through subcontractors.",26],
 ["Assign ICT risk oversight","Management mandate","Identify escalation thresholds and review owners.",12],
 ["Rehearse incident classification","Incident decision record","Document relevant thresholds, facts and reporting route.",18],
 ["Exercise service recovery","Resilience test log","Observe recovery without the primary ICT dependency.",34],
 ["Address concentration and exit","Contract and exit review","Validate a credible substitute with a different failure path.",22],
 ["Escalate unresolved exposures","Management decision","Agree accountable owners for residual disruption.",0]],
 gdpr:[
 ["Establish processing roles","Role analysis","Identify who determines each purpose and essential means.",17],
 ["Map collection and disclosure","Processing register","Link recipients and retention to each purpose.",22],
 ["Justify purposes and lawful bases","Basis assessment","Check separate uses against their own justification.",18],
 ["Implement rights and deletion workflows","Request simulation","Trace a fictional request through all relevant stores.",25],
 ["Screen for high risk","DPIA decision","Document risk to people and the reason for further assessment.",16],
 ["Validate processors and transfers","Safeguards review","Trace actual locations and onward processing.",24],
 ["Review breach readiness","Accountability decision","Record notification reasoning and unresolved safeguards.",0]],
 "eu-ai-act":[
 ["Inventory intended purposes","System and actor register","Identify who supplies and who deploys each version.",23],
 ["Resolve classification questions","Classification record","Check exclusions and prohibitions before assigning obligations.",26],
 ["Establish obligation dates","Applicability schedule","Cite current law and flag any transition uncertainty.",17],
 ["Implement human oversight","Intervention procedure","An operator can challenge a recommendation and stop use.",28],
 ["Validate safeguards and documentation","Evaluation dossier","Bind results to a system version and deployment context.",32],
 ["Authorise monitoring responsibilities","Oversight decision","Allocate incident handling, change review and escalation.",0]],
 "nist-ai-rmf":[
 ["Govern release authority","Risk tolerance statement","Name who can pause a release and why.",22],
 ["Map affected communities","Impact pathways","Include people harmed indirectly by the model.",18],
 ["Design the evaluation","Measurement protocol","Specify units, sample limitations and threshold direction.",26],
 ["Measure failure modes","Evaluation results","Report subgroup uncertainty against the agreed threshold.",34],
 ["Manage residual harm","Treatment register","Test a human fallback and record exceptions.",21],
 ["Review monitoring and rollback","Deployment decision","Set a drift trigger and an independent stop authority.",0]],
 "iso-22301":[
 ["Define continuity responsibilities","BCMS scope","Agree service boundaries and invocation authority.",20],
 ["Perform business impact analysis","Time-impact assessment","Identify when disruption becomes unacceptable.",28],
 ["Select viable recovery strategies","Recovery objectives","Check capacity and data loss constraints separately.",24],
 ["Mobilise alternative resources","Continuity procedures","Verify people, sites and suppliers can activate.",32],
 ["Exercise priority dispatch","Observed performance","Measure restored throughput and data currency.",22],
 ["Review continuity improvements","Exercise review","Assign unresolved dependencies and retest timing.",0]],
 itgc:[
 ["Trace reporting reliance","Assertion map","Reconcile a ledger balance to its source application.",20],
 ["Identify relevant IT dependencies","System and interface inventory","Account for automated jobs and privileged roles.",24],
 ["Walk through control design","Control matrix","Show how each activity addresses a reporting risk.",16],
 ["Repair approval segregation","Change workflow","A developer cannot authorise their own release.",26],
 ["Sample period operation","Population and sample log","Reconcile the full population before selecting items.",30],
 ["Investigate deviations and retest","Exception workpaper","Separate design changes from later operating evidence.",18],
 ["Report reliance limitations","Reliance decision","Identify affected assertions and alternative procedures.",0]],
 "soc-2":[
 ["Define service commitments","System boundary","Reconcile user commitments with the service description.",18],
 ["Select relevant criteria","Criteria map","Document category choices and unaddressed commitments.",20],
 ["Describe subservice dependencies","System description","Identify customer controls and provider boundaries.",26],
 ["Evaluate control design","Readiness assessment","Trace one commitment to an implemented activity.",16],
 ["Prepare evidence for the examination window","Evidence calendar","Separate as-of evidence from period operation.",28],
 ["Remediate sample exceptions","Remediation register","Retain evidence of subsequent operation after change.",23],
 ["Review readiness with management","Readiness decision","Record open exceptions without implying an opinion.",0]]
};
