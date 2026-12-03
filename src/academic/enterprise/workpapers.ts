import { descriptionTopics } from './soc';

export type Field = { label: string; type?: 'number' | 'date' | 'note' | 'select'; options?: readonly string[]; help?: string };
export type Tool = { id: string; title: string; guidance: string; fields: Field[] };
const text = (label: string, help?: string): Field => ({label,help});
const note = (label: string, help?: string): Field => ({label,type:'note',help});
const number = (label: string): Field => ({label,type:'number'});
const date = (label: string): Field => ({label,type:'date'});
const pick = (label: string, ...options: string[]): Field => ({label,type:'select',options});
const tool = (id: string, title: string, guidance: string, ...fields: Field[]): Tool => ({id,title,guidance,fields});
const assignee = text('Accountable owner');
const status = pick('Status','Open','In progress','Verified','Accepted');
const evidence = text('Evidence reference', 'Record an approved reference or location. Keep sensitive evidence in your controlled repository.');
const due = date('Due date');
export const enterpriseTools = {
 'iso-22301': [
   tool('bia','Business impact analysis and critical process inventory','Estimate impacts over time, identify the tolerable limit and approve recovery objectives with the service owner.',text('Critical process or service'),assignee,note('Impact over time and criteria'),number('MTPD (hours)'),number('RTO (hours)'),number('RPO (hours)'),number('Recovery level objective (RLO) (%)'),note('Dependencies and resource constraints'),evidence),
   tool('dependencies','Critical dependency mapping','Record dependencies by process. Identify shared or irreplaceable dependencies and verify recovery compatibility.',text('Dependent process'),text('Upstream dependency'),pick('Dependency type','People','Technology','Facility','Information','Supplier','Utility'),number('Dependency recovery time (hours)'),note('Single points of failure and alternatives'),assignee,evidence),
   tool('continuity-risks','Continuity risk and audit findings','Capture credible disruptions and assess their effect on prioritized activities. Record the clause when the issue is an audit finding.',text('Disruption scenario or finding'),text('Process and clause'),pick('Likelihood','Low','Medium','High'),pick('Impact','Low','Medium','High'),note('Cause, timeline and impact'),note('Treatment or corrective action'),assignee,due,status,evidence),
   tool('strategies','Continuity strategy comparison','Compare alternatives against approved targets, implementation constraints and evidence of feasibility.',text('Strategy option'),text('Linked critical process'),number('Estimated recovery time (hours)'),number('Expected capacity (%)'),number('Illustrative cost'),pick('Decision','Shortlisted','Selected','Rejected'),note('Trade-offs and dependencies'),assignee,evidence),
   tool('plan','Business continuity plan','Write an executable plan covering activation, escalation, workarounds, recovery and return to stable operation.',text('Plan name'),text('Service and escalation owner'),note('Activation and authority'),note('Warning and stakeholder communication'),note('Minimum service and workarounds'),note('Recovery steps and dependencies'),note('Restoration, reconciliation and stand-down'),evidence),
   tool('exercise','Disaster recovery exercise planner','Set an objective and expected conditions before exercising. Record achieved times and follow up on deviations.',text('Exercise or test'),date('Exercise date'),text('Service'),pick('Method','Tabletop','Walkthrough','Simulation','Technical recovery'),number('Target RTO (hours)'),number('Actual recovery time (hours)'),number('Target RPO (hours)'),number('Observed data loss (hours)'),note('Scenario, injects and outcomes'),assignee,evidence,number('Target capacity (%)'),number('Observed capacity (%)')),
   tool('audit','BCMS audit checklist and remediation','Link the clause and criteria to a testable procedure. Record the finding and an independent retest.',text('Clause or audit topic'),note('Checklist question and test'),pick('Assessment outcome','Conforms','Nonconformity','Opportunity','Unassessed'),note('Observation and corrective action'),assignee,due,status,evidence),
 ],
 itgc: [
   tool('scope','Financial reporting and audit scoping','Trace the account and assertion to the relying process, application, infrastructure and dependent controls.',text('Significant account or disclosure'),text('Financial assertion'),text('Business process and report'),text('Application and technical dependencies'),note('Reliance and scope rationale'),assignee,evidence),
   tool('rcm','Risk and control matrix','Describe the relationship between the financial reporting risk, the control and the application dependency. Select key status for this engagement.',text('Risk and assertion'),text('Control identifier'),text('System and process'),pick('Control type','IT general control','Automated application control','IT-dependent manual','Extended technology control'),pick('Key status','Key','Supporting','Undetermined'),note('Control activity, frequency and reliance'),assignee,evidence),
   tool('walkthrough','Control walkthrough and design evaluation','Follow an event with the performer and reviewer, inspect evidence, then conclude separately on design and implementation.',text('Control and walkthrough item'),date('Walkthrough date'),note('Trigger, steps and people interviewed'),note('Design and implementation evidence'),pick('Design','Effective','Deficient','Undetermined'),pick('Implementation','Implemented','Partial','Not implemented','Undetermined'),assignee,evidence),
   tool('population','Population and sample assessment','Validate completeness and accuracy against independent sources. Explain the sampling rationale using risk, reliance and the applicable methodology.',text('Control and population source'),date('Period start'),date('Period end'),number('Population count'),number('Selected sample count'),note('Completeness, accuracy and exclusions'),note('Selection method and rationale'),assignee,evidence),
   tool('testing','Operating effectiveness and evidence tracker','Test attributes against the defined population. Evaluate deviations and document the evidence and conclusion for reviewer follow-up.',text('Control and sample identifier'),date('Occurrence date'),text('Attributes and timing'),pick('Operating result','Pass','Exception','Not tested'),note('Procedure and observed result'),text('Reviewer'),assignee,evidence,pick('Test phase','Period sample','Retest')),
   tool('exceptions','Deficiency evaluation and remediation','Determine root cause, affected population, likelihood, business impact and whether tested compensating controls address the risk.',text('Control exception or deficiency'),pick('Preliminary classification','Isolated deviation','Design deficiency','Operating deficiency','Under review'),note('Population, cause, duration and impact'),note('Compensating or related controls'),note('Remediation and independent retest'),assignee,due,status,evidence),
   tool('conclusion','Audit conclusion and executive reporting','Summarize scope, sources, unresolved exceptions and limitations. Record the engagement reviewer’s disposition.',text('Scope or workpaper area'),pick('Conclusion','Supported','Qualified by exception','Insufficient evidence','Under review'),note('Basis and related test records'),note('Significant exceptions and limitations'),text('Reviewer'),date('Conclusion date'),evidence),
 ],
 'soc-2': [
   tool('readiness','Type I and Type II readiness','Set the service boundary and dates. Type I uses an as-of date. Type II requires design and period operating evidence.',text('In-scope service'),pick('Readiness type','Type I','Type II'),date('As-of date or period start'),date('Observation period end'),note('Scope, exclusions and category rationale'),assignee,evidence),
   tool('description','System description builder','Use these nine description topics to assemble and review management’s system description.',text('Description version'),...descriptionTopics.map(([label,help]) => note(label,help)),assignee,evidence),
   tool('control-map','Risk and control ownership matrix','Link each selected criterion to risks, control activities and evidence. Reuse the assessment profile to rate implementation and gaps.',text('Criterion identifier'),text('Service risk'),text('Control activity and cadence'),assignee,note('Boundary, ownership and applicability rationale'),evidence),
   tool('evidence','Evidence and observation period tracker','Record a source, coverage dates, review and gaps for each control evidence item.',text('Criterion and control'),date('Evidence coverage start'),date('Evidence coverage end'),pick('Evidence state','Requested','Collected','Reviewed','Exception'),note('Coverage gaps and source validation'),assignee,due,evidence),
   tool('effectiveness','Operating effectiveness testing','Tie the selected item to the control population and document operation, consistency and exceptions during the Type II observation period.',text('Control and sample identifier'),date('Occurrence date'),note('Population and source verification'),note('Procedure and observed attributes'),pick('Result','Pass','Exception','Not tested'),assignee,evidence),
   tool('subservices','Subservice and complementary controls','Record the dependent service and reporting method. Identify complementary user entity and subservice organization controls and track assurance coverage.',text('Dependency or user entity'),pick('Reporting method','Inclusive','Carve-out','Customer responsibility','Under review'),note('Relevant service, commitments and risk'),note('Complementary user entity controls (CUECs)'),note('Complementary subservice organization controls (CSOCs)'),note('Assurance scope, period and gaps'),assignee,evidence),
   tool('deficiencies','Readiness gaps, exceptions and remediation','Evaluate cause and extent, assign remediation, verify the result and summarize remaining exposure for leadership.',text('Control exception or readiness gap'),pick('Impact','Low','Medium','High','Undetermined'),note('Cause, period and affected components'),note('Correction and retest approach'),assignee,due,status,evidence),
 ],
} satisfies Record<string, Tool[]>;
export type EnterpriseFramework = keyof typeof enterpriseTools;
export const isEnterpriseFramework = (id: string): id is EnterpriseFramework => Object.prototype.hasOwnProperty.call(enterpriseTools,id);
export const trustCategories = [['A','Availability'], ['PI','Processing integrity'], ['C','Confidentiality'], ['P','Privacy']] as const;
export const auditCases = [
 ['Bank', 'Reconcile production changes to core lending and posting systems. Trace selected changes to independent approvals and regression tests for interest accrual.'],
 ['Payment processor', 'Identify duplicate-settlement exposure. Reconcile batch reruns to approved exceptions and independently verified settlement totals.'],
 ['SaaS provider', 'Test tenant access lifecycle and release authorization for the accounting integration. Document reliance on cloud-provider controls and date gaps.'],
 ['Industrial organization', 'Identify the production and inventory interfaces used for valuation. Evaluate privileged changes and reconciliation of degraded-mode operations.'],
 ['Multinational enterprise', 'Trace ERP consolidation dependence across regions. Compare centralized controls with local overrides and evaluate coverage of significant components.'],
] as const;
export const continuityExercise = {
  question: 'The primary authorization region has failed. Authorization RTO is 30 minutes and RLO is 65%. The secondary region can serve 72% capacity in 25 minutes, but the clearing journal replay point is 19 minutes old against a 15-minute RPO.',
  options: [
    ['Activate the secondary region and reconcile missing clearing sequences before release', 'Authorization meets its recovery time and capacity objectives. Reconcile the four-minute clearing journal exception and document the decision before releasing affected files.'],
    ['Wait for the primary region', 'A regional outage could outlast the 30-minute authorization recovery objective and increase merchant declines.'],
    ['Activate the secondary region and release the clearing files immediately', 'Authorization capacity does not establish clearing completeness. Reconcile the missing data window before releasing files.'],
  ],
};
export function practiceFields(framework: EnterpriseFramework, toolId: string) {
  return enterpriseTools[framework].find(item => item.id === toolId);
}
export function recordFindings(toolId: string, values: string[]) {
  const value = (index: number) => numericField(values[index]);
  const above = (a: number, b: number) => { const x = value(a), y = value(b); return x !== null && y !== null && x > y; };
  if (toolId === 'bia' && above(4,3)) return 'Recovery time exceeds the maximum tolerable disruption. Revisit the target and strategy.';
  if (toolId === 'population' && above(4,3)) return 'Selected samples exceed the recorded population.';
  if (toolId === 'population' && values[1] && values[2] && values[2] < values[1]) return 'The population end date precedes the start date.';
  if (toolId === 'exercise') {
    if (above(5,4) || above(7,6) || above(11,12)) return 'At least one recorded recovery result missed its target.';
    if ([4,5,6,7].every(index => value(index) !== null)) return 'The recorded recovery time and recovery point both meet target.';
  }
  if (toolId === 'readiness' && values[1] === 'Type II' && (!values[2] || !values[3] || values[3] <= values[2])) return 'Enter a Type II observation end date after its start.';
  if (toolId === 'evidence' && values[1] && values[2] && values[2] < values[1]) return 'The evidence coverage end date precedes the start date.';
  return '';
}


function numericField(value?: string) {
  const parsed = value?.trim() ? Number(value) : NaN;
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

export function practiceMetrics(framework: EnterpriseFramework, rows: { tool: string; values: string[] }[]): [string, string | number][] {
  const count = (toolId: string) => rows.filter(row => row.tool === toolId);
  const metrics: [string, string | number][] = [
    ["Workpapers", rows.length],
    ["Review observations", rows.filter(row => {
      const finding = recordFindings(row.tool, row.values);
      return finding && !finding.includes("both meet target");
    }).length],
  ];
  if (framework === "iso-22301") {
    const exercises = count("exercise").map(row => row.values.map(numericField));
    const pairs = [[4, 5, "Recovery time targets met"], [6, 7, "Recovery point targets met"], [11, 12, "Recovery level targets met"]] as const;
    for (const [target, result, label] of pairs) {
      const measured = exercises.filter(row => row[target] != null && row[result] != null);
      const met = measured.filter(row => target === 11 ? row[result]! >= row[target]! : row[result]! <= row[target]!).length;
      metrics.push([label, `${met} of ${measured.length}`]);
    }
    const timed = exercises.filter(row => [4, 5, 6, 7].every(index => row[index] != null));
    metrics.push(["Exercises meeting both recovery targets", `${timed.filter(row => row[5]! <= row[4]! && row[7]! <= row[6]!).length} of ${timed.length}`]);
  } else {
    const audit = framework === "itgc";
    const statusIndex = audit ? 3 : 4;
    const tested = count(audit ? "testing" : "effectiveness").filter(row =>
      row.values[8] !== "Retest" && ["Pass", "Exception"].includes(row.values[statusIndex]),
    );
    metrics.push([audit ? "Operating test exceptions" : "Period test exceptions", `${tested.filter(row => row.values[statusIndex] === "Exception").length} of ${tested.length}`]);
    const pending = count(audit ? "exceptions" : "deficiencies").filter(row => ["Open", "In progress"].includes(row.values[audit ? 7 : 6]));
    metrics.push(["Open corrective actions", pending.length]);
  }
  return metrics;
}
