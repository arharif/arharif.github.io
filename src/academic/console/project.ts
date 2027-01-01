import {engagement,asset} from "../pro/engagement";
import { caseExposure } from "./caseExposure";
import {ledgerSchema} from "../pro/methods";
import {professional} from "../pro/engine";
import { z } from "../studio/schema";
import {
  newTask,
  taskSchema,
  isoDate,
  today,
  type Task,
} from "../studio/model";
import { addDays, schedule } from "../studio/engines";
import {
  isOpenRisk,
  scenarioRisks,
  blankRisk,
  validateRisk,
  residualScore,
  type RiskRecord,
} from "../workspace/risk";
import { demoWorkpapers, enterpriseAssessment, enterpriseFindings, enterpriseScope } from "../enterprise/demoData";
import { isEnterpriseFramework, practiceFields } from "../enterprise/workpapers";
import { baselineIds, catalogue, frameworkIds, cases, nistActiveIds, nistParent, type Framework } from "./catalogue";

import { frameworkMetadata } from "./editions";
import { pciExamples } from "../data/pci401";

export const evidenceStates = [
  "Missing",
  "Requested",
  "Reviewed",
  "Tested",
] as const;
const rating = z.number().int().min(0).max(4);
const short = z.string().max(240);
const assessment = z.object({
  current: rating.nullable(),
  applicability: z.enum(["Applicable", "Excluded"]).default("Applicable"),
  exclusion: z.string().max(3000).default(""),
  target: rating,
  evidence: z.enum(evidenceStates),
  note: z.string().max(3000),
  reviewer: short.optional(),
  reviewedOn: z.union([isoDate, z.literal("")]).optional(),
  validUntil: z.union([isoDate, z.literal("")]).optional(),
  procedure: z.string().max(2000).optional(),
  outcome: z.enum(["Pending", "Passed", "Failed"]).optional(),
  decision: z.enum(["Pending", "Approved", "Rejected"]).optional(),
  decisionBy: short.optional(),
  decisionDate: z.union([isoDate, z.literal("")]).optional(),
  decisionNote: z.string().max(2000).optional(),
  owner: short,
  unit: short.default(""),
  location: short.default(""),
  asset: short.default(""),
  finding: z.string().max(3000),
  passport: short.optional(),
  provenance: short.optional(),
  confidence: short.optional(),
  rationale: z.string().max(2000).optional(),
  nextAction: z.string().max(2000).optional(),
  design: short.optional(),
  operation: short.optional(),
  reviewLog: z.array(z.object({date:isoDate,reference:z.string().max(3000),result:short,reviewer:short})).max(12).optional(),
  soa: z.enum(["Pending", "Included", "Excluded"]).default("Pending"),
  selection: z.enum(["System-specific", "Inherited", "Shared"]).default("System-specific"),
  tailoring: z.string().max(3000).default(""),
  treatment: z.enum(["Undecided", "Modify", "Avoid", "Share", "Retain"]).default("Undecided"),
});
export type Assessment = z.infer<typeof assessment>;
export const unassessed: Assessment = {
  current: null,
  applicability: "Applicable",
  exclusion: "",
  target: 3,
  evidence: "Missing",
  note: "",
  owner: "",
  unit: "",
  location: "",
  asset: "",
  finding: "",
  soa: "Pending",
  selection: "System-specific",
  tailoring: "",
  treatment: "Undecided",
};
export const flowStages = [
  "Collection",
  "Ingestion",
  "Processing",
  "Retention",
] as const;
const flow = z.object({
  id: short.min(1),
  stage: z.enum(flowStages),
  name: short.min(1),
  field: short,
  owner: short,
  next: z.array(short).max(20),
});
export type Flow = z.infer<typeof flow>;
const riskSchema = z
  .custom<RiskRecord>(
    (v) =>
      !!v &&
      typeof v === "object" &&
      !validateRisk(v as Record<string, unknown>).errors.length,
  )
  .transform(
    (v) => validateRisk(v as unknown as Record<string, unknown>).record,
  );
const scope = z.object({
  baseline: z.enum(["ALL", "LOW", "MODERATE", "HIGH", "NONE"]),
  privacy: z.boolean(),
  added: z.array(short).max(1200),
  overlay: short,
  context: z.string().max(3000),
  decision: z.string().max(3000),
  decisionType: short.default(""),
  evidenceRef: short.default(""),
  tier: z.enum(["", "1", "2", "3", "4"]),
  targetTier: z.enum(["", "1", "2", "3", "4"]),
});
const defaultScope: z.infer<typeof scope> = {
  baseline: "ALL", privacy: false, added: [], overlay: "", context: "", decision: "", decisionType: "", evidenceRef: "", tier: "", targetTier: "",
};
const generatedEstimate = z.object({
  duration: z.number().int().min(1).max(730),
  effort: z.number().finite().min(0).max(10000),
  priority: z.enum(["Low", "Medium", "High"]),
});
const money=z.number().finite().min(0).max(1e12)
const costPlan=z.object({currency:z.string().regex(/^[A-Z]{3}$/),approved:money,spent:money,committed:money,forecast:money,rate:money}).refine(v=>Math.round(v.forecast*100)>=Math.round(v.spent*100)+Math.round(v.committed*100))
const projectSchema = z.object({
  scenario: z.strictObject({
    version: z.literal(10), source: z.uuid(), snapshot: z.iso.date(),
    origin: z.enum(["baseline", "upgrade"]), edited: z.boolean(),
  }).optional(),
  outlook:z.strictObject({asOf:z.iso.date(),annualNew:z.number().int().min(0).max(2000),annualClosures:z.number().int().min(0).max(2000)}).optional(),
  programmeFinance:costPlan.and(z.object({history:z.array(z.strictObject({at:z.iso.datetime(),previous:costPlan})).max(200)})).optional(),
  riskHistory:z.array(z.strictObject({at:z.iso.datetime(),previous:riskSchema})).max(1000).optional(),
  engagement:engagement.optional(), assets:z.array(asset).max(120).optional(), scopeReview:z.string().max(600).optional(), caseDate:z.iso.date().optional(),
  identity:z.strictObject({id:z.uuid(),created:z.iso.datetime(),framework:z.enum(frameworkIds),demo:z.boolean()}).optional(),
  professional:professional.optional(),
  findings:ledgerSchema.optional(),
  governance:z.object({
    industry:short,objective:z.string().max(2000),rubric:z.string().max(2000),
    decisions:z.array(z.strictObject({challenge:short,option:short,owner:short,reason:z.string().max(2000),date:isoDate,score:z.number().int().min(0).max(100),risk:short})).max(250),
    snapshots:z.array(z.strictObject({date:isoDate,rated:z.number().int().nonnegative(),total:z.number().int().nonnegative(),mean:z.number().min(0).max(4).nullable(),supported:z.number().int().nonnegative()})).max(120)
  }).strict().optional(),
  version: z.literal(1),
  framework: z.enum(frameworkIds),
  demo: z.boolean(),
  scope: scope.default(defaultScope),
  name: short.min(1),
  start: isoDate,
  assessments: z.record(short, assessment),
  practice: z.record(short,z.string().max(1500)).optional(),
  briefing: z.string().max(4000).optional(),
  mappings: z.array(z.object({sourceRevision:z.number().int().nonnegative().optional(),sourceBaseline:z.number().int().nonnegative().optional(),evidence:z.string().max(1500).optional(),boundary:short.optional(),confidence:z.enum(["Low","Moderate","High"]).optional(),limitations:short.optional(),origin:short,target:z.enum(frameworkIds),destination:short,sourceEdition:short,targetEdition:short,relation:z.enum(["Related","Supports","Partial"]),reason:z.string().trim().min(1).max(1200),reviewer:short.min(1),date:isoDate})).max(250).optional(),
  workpapers: z.array(z.object({id: z.uuid(), tool: short, values: z.array(z.string().max(2500)).max(20), updated: isoDate})).max(500).default([]),
  trustCategories: z.array(z.enum(["A","PI","C","P"])).max(4).default([]),
  risks: z.array(riskSchema).max(2000),
  tasks: z.array(taskSchema).max(500),
  automaticEstimates: z.record(short, generatedEstimate).default({}),
  planIssue: z.string().max(1000).default(""),
  flow: z.array(flow).max(120),
  history: z
    .array(
      z.object({
        date: isoDate,
        captured: z.literal(true).optional(),
        baseline: z.number().int().nonnegative().optional(),
        counts: z.array(z.number().int().min(0).max(2000)).length(4),
      }),
    )
    .max(120),
  experiment: z.object({
    model: z.number().int().min(0).max(2),
    threshold: z.number().min(0).max(1),
    prevalence: z.number().int().min(1).max(99),
  }),
});
export type Project = z.infer<typeof projectSchema>;
export const resources = [
  { id: "control-owner", name: "Engineering", hoursPerDay: 8, rate: 95 },
  { id: "assessor", name: "Assurance", hoursPerDay: 8, rate: 110 },
  { id: "lead", name: "Programme office", hoursPerDay: 8, rate: 120 },
];
export const plan = (tasks: Task[], start: string) =>
  schedule(tasks, resources, start, {
    weekdays: [1, 2, 3, 4, 5],
    holidays: [],
  });
export function parseProject(raw: string) {
  if (raw.length > 3000000)
    throw Error("Projects can contain up to 3 MB of data.");
  const data=JSON.parse(raw);
  function guard(value:unknown, depth:number) {
    if(depth>24) throw Error("Project nesting exceeds the limit.");
    if(!value || typeof value!=="object") return;
    if(Array.isArray(value) && value.length>5000) throw Error("Too many entries.");
    for(const [key,child] of Object.entries(value)) {
      if(["__proto__","constructor","prototype"].includes(key)) throw Error("Invalid project key.");
      guard(child,depth+1);
    }
  }
  guard(data,0);
  const p = projectSchema.parse(data);
  if (p.scenario && (!p.demo || p.scenario.source === p.identity?.id)) throw Error("Invalid scenario identity.");
  if (p.caseDate && !p.demo) throw Error("Fictional dates cannot be applied to personal work.");
  if(p.identity && (p.identity.framework!==p.framework || p.identity.demo!==p.demo)) throw Error("Engagement identity mismatch.");
  if (new Set(p.workpapers.map(row => row.id)).size !== p.workpapers.length || p.workpapers.some(row => {
    if (!isEnterpriseFramework(p.framework)) return true;
    const tool = practiceFields(p.framework,row.tool);
    return !tool || row.values.length > tool.fields.length || !row.values[0]?.trim();
  })) throw Error("Invalid practitioner workpapers.");
  const allowed = new Set(catalogue(p.framework).items.map((c) => c.id));
  if(p.findings?.decisions?.some(r=>r.control && !allowed.has(r.control))) throw Error("Unknown decision reference.");
  if(p.findings?.revisions?.some(r=>!allowed.has(r.id))) throw Error("Unknown historical reference.");
  if(p.findings?.history.some((h,i,a)=>Date.parse(h.at)>Date.now()+60000 || (i>0 && h.at<=a[i-1].at))) throw Error("Invalid snapshot chronology.");
  if(p.findings && (p.findings.framework!==p.framework || Object.keys(p.findings.entries).some(id=>!allowed.has(id)))) throw Error("Mismatched assessment ledger.");
  if ([...(p.professional?.proofs??[]),...(p.professional?.training??[])].some(e=>!allowed.has(e.control))) throw Error("Unknown workpaper control.");
  const seen = new Set<string>();
  for (const m of p.mappings ?? []) {
    const key = JSON.stringify([m.origin,m.target,m.destination]);
    if (seen.has(key) || !allowed.has(m.origin) || m.target===p.framework || !catalogue(m.target).items.some(c=>c.id===m.destination)) throw Error("Check linked control references.");
    seen.add(key);
  }
  if (p.framework === "iso-27001") allowed.add("ISO-A.5"); // Retain the historic aggregate in project exports.
  if (p.framework === "nist-800-53" && p.scope.added.some((id) => !nistActiveIds.has(id)))
    throw Error("Unknown overlay or tailored control.");
  if (Object.keys(p.assessments).some((id) => !allowed.has(id)))
    throw Error("Unknown framework control.");
  if (new Set(p.risks.map((r) => r.id.toLowerCase())).size !== p.risks.length)
    throw Error("Duplicate risk IDs.");
  const flowIds = new Set(p.flow.map((n) => n.id));
  if (
    flowIds.size !== p.flow.length ||
    p.flow.some((n) => n.next.some((id) => !flowIds.has(id)))
  )
    throw Error("Invalid data-flow connections.");
  plan(p.tasks, p.start);
  return p;
}
export function blank(framework: Framework): Project {
  return {
    version: 1,
    framework,
    demo: false,
    scope: { ...defaultScope },
    name: "My assessment",
    start: today(),
    assessments: {},
    workpapers: [],
    trustCategories: [],
    risks: [],
    tasks: [],
    automaticEstimates: {},
    planIssue: "",
    flow: [],
    history: [],
    experiment: { model: 0, threshold: 0.5, prevalence: 30 },
  };
}
export const phaseNames = {
  FRAME: "Initiation",
  DIAGNOSE: "Discovery",
  DESIGN: "Design",
  PLAN: "Planning",
  IMPLEMENT: "Implementation",
  ASSURE: "Validation",
  EMBED: "Handover",
};
export function makePlan(
  framework: Framework,
  demo: boolean,
  start: string,
): Task[] {
  const [scoping, design, validation] = frameworkMetadata[framework].plan;
  const stages: [Task["stage"], string, string, number][] = [
    ["FRAME", scoping, "lead", 3],
    ["DIAGNOSE", "Inventory and evidence review", "assessor", 5],
    ["DESIGN", design, "control-owner", 4],
    ["PLAN", "Approve treatment plan", "lead", 0],
    ["ASSURE", validation, "assessor", 5],
    ["EMBED", "Management sign-off", "lead", 0],
  ];
  const tasks: Task[] = [];
  stages.forEach(([stage, title, resourceId, days], i) => {
    const t = newTask("objective:" + framework + ":" + stage, title, stage);
    t.id = `roadmap:${framework}:${i}`;
    const progress = demo && i < 4 ? 100 : 0;
    tasks.push({
      ...t,
      resourceId,
      owner:
        !demo ? "Unassigned" : resourceId === "lead"
          ? cases[framework].owner
          : resourceId === "assessor"
            ? "Ellis Morgan"
            : "Rin Alvarez",
      duration: days,
      effort: days * 7,
      milestone: days === 0,
      dependencies: i ? [tasks[i - 1].id] : [],
      progress,
      status:
        progress === 100 ? "Implemented" : progress ? "In progress" : "Planned",
      deadline: demo && i === 5 ? addDays(start, 18) : "",
    });
  });
  return tasks;
}
export function demoProject(framework: Framework): Project {
  const p = blank(framework),
    scenario = cases[framework],
    { items, groups } = catalogue(framework);
  p.demo = true;
  p.name = scenario.name;
  p.start = "2026-11-04";
  const scenarioDate = "2026-11-27";
  const enterprise = isEnterpriseFramework(framework) ? framework : undefined;
  if (enterprise) {
    p.scope.context = enterpriseScope[enterprise];
    p.scope.decision = scenario.scope;
    p.workpapers = demoWorkpapers(enterprise);
  }
  if (framework === "soc-2") p.trustCategories = ["A", "PI", "C", "P"];
  const demoNist = new Set(["AC-2", "AU-6", "CM-3", "IR-4", "RA-5", "SA-15", "SI-2", "SI-7", "SR-11", "SA-15(13)", "SA-24", "SI-2(7)"]);
  if (framework === "nist-800-53") p.scope = { ...p.scope, baseline: "MODERATE", added: [...demoNist].filter((id) => !baselineIds("MODERATE").includes(id)) };
  const pciSampleIds = new Set(pciExamples.map(([id]) => id));
  const sample = items.filter((item) => framework === "nist-800-53"
    ? demoNist.has(item.id)
    : framework === "iso-27001" && item.id.startsWith("A.") ? /^A\.[5-8]\.[1-3]$/.test(item.id)
    : framework === "pci-dss" ? pciSampleIds.has(item.id) : true);
  sample.forEach((c, i) => {
    if (enterprise) {
      const unit = enterprise === "iso-22301" ? "Payments continuity" : enterprise === "itgc" ? "Finance technology" : "Service assurance";
      p.assessments[c.id] = { ...unassessed, ...enterpriseAssessment(enterprise, c.id, scenario.owner), unit, asset: scenario.scope };
      return;
    }
    const family = groups.findIndex((g) => g.id === c.group);
    const current = Math.max(
      0,
      Math.min(4, [3, 2, 3, 1, 2, 1, 3][family % 7] + [0, 1, 0, -1, 1][i % 5]),
    );
    const target = Math.min(
      4,
      [4, 3, 4, 3, 3, 4, 4][family % 7] - (i % 9 === 0 ? 1 : 0),
    );
    const evidence = evidenceStates[Math.min(3, current)];
    const excluded = (framework === "dora" && c.id === "Art. 26") ||
      (framework === "eu-ai-act" && c.group === "V");
    p.assessments[c.id] = {
      current: excluded ? null : current,
      applicability: excluded ? "Excluded" : "Applicable",
      exclusion: excluded
        ? framework === "dora" ? "Fictional assumption: the authority has not identified this entity for TLPT." : "Fictional assumption: the employer deploys an AI system and does not provide a GPAI model."
        : "",
      target,
      evidence: excluded ? "Missing" : evidence,
      owner:
        i % 3 === 0
          ? scenario.owner
          : i % 3 === 1
            ? "Rin Alvarez"
            : "Ellis Morgan",
      unit: ["Operations", "Technology", "Assurance"][i % 3],
      location: ["North campus", "Field office", "Central office"][i % 3],
      asset: ["Service platform", "Identity provider", "Data store"][i % 3],
      note: !excluded && current > 0 ? "SAMPLE DATA " + (i + 1) + " · " + c.evidence : "",
      soa: framework === "iso-27001" && c.id.startsWith("A.") ? "Included" : "Pending",
      selection: "System-specific",
      tailoring: framework === "iso-27001" && c.id.startsWith("A.") ? "SAMPLE DATA · Selected for the scoped service and recorded in the draft risk treatment plan." : "",
      treatment: framework === "iso-27001" && c.id.startsWith("A.") && current < target ? "Modify" : "Undecided",
      finding:
        !excluded && current < target
          ? "Follow up on " +
            c.title.toLowerCase() +
            " across the scoped service."
          : "",
    };
  });
  const existingRiskLinks = {
    "nist-csf-2": ["PR.AA-05", "PR.AA-03", "PR.DS-11", "DE.CM-09", "ID.RA-01", "DE.AE-02", "PR.AT-01", "PR.AA-01"],
    "iso-27001": ["A.8.2", "A.8.5", "A.8.13", "A.8.15", "A.8.8", "A.5.9", "A.6.3", "A.5.18"],
    "pci-dss": ["7.2.2", "8.4.2", "3.2.1", "10.5.1", "6.3.3", "11.6.1", "5.4.1", "7.2.2"],
  } as const;
  const anchors = {
    "nist-ai-rmf": [["MEASURE 2.11", "Uneven false positives by merchant cohort"], ["MEASURE 2.10", "Triage logs retain excessive merchant details"], ["MANAGE 4.1", "Model drift escalates too late"], ["GOVERN 6.1", "Supplier changes model behaviour without notice"]],
    "nist-800-53": [["AC-2", "Unreviewed privileged access"], ["SI-7", "Undetected integrity change"], ["SI-2", "Delayed flaw remediation"]],
    dora: [["Art. 5", "Unclear board accountability"], ["Art. 19", "Late major incident notification"], ["Art. 28", "Settlement provider outage"]],
    gdpr: [["Art. 30", "Incomplete processing inventory"], ["Arts. 5–6", "Undisclosed analytics use"], ["Arts. 33–34", "Delayed breach assessment"]],
    "eu-ai-act": [["Arts. 2–3, 6", "Incorrect recruitment classification"], ["Arts. 9–10", "Biased candidate ranking"], ["Arts. 26–27", "Ineffective human oversight"]],
  };
  const risks = framework in existingRiskLinks
    ? scenarioRisks(scenario.caseId).map((risk, i) => {
        const key = framework as keyof typeof existingRiskLinks;
        const [asset, threat, vulnerability, businessImpact, treatment] = caseExposure[key][risk.id];
        return {
          ...risk, asset, threat, vulnerability, businessImpact, treatment,
          controls: existingRiskLinks[key][i],
          evidence: risk.evidence ? "SAMPLE DATA · " + risk.evidence : "",
        };
      })
    : enterprise ? enterpriseFindings[enterprise].map((finding, i) => ({
        ...blankRisk(),
        id: `R-${enterprise}-${i+1}`,
        asset: finding.asset,
        threat: finding.title,
        vulnerability: items.find(item => item.id === finding.control)?.title ?? finding.control,
        businessImpact: finding.impact,
        controls: finding.control,
        likelihood: 4,
        impact: finding.severity,
        residualLikelihood: 3,
        residualImpact: finding.severity,
        treatment: finding.action,
        evidence: "SAMPLE DATA · " + finding.evidence,
        owner: finding.owner,
        status: "In progress",
      }))
    : anchors[framework as keyof typeof anchors].map(([id, threat], i) => {
        const control = items.find((row) => row.id === id)!;
        return {
          ...blankRisk(),
          id: `R-${framework}-${i + 1}`,
          asset: scenario.scope,
          threat,
          vulnerability: control.title,
          controls: control.id,
          likelihood: 4 - (i % 2),
          impact: 5 - (i % 2),
          residualLikelihood: 3 - (i % 2),
          residualImpact: 5 - (i % 2),
          treatment: control.example,
          evidence: "SAMPLE DATA · " + control.evidence,
          owner: scenario.owner,
        };
      });
  p.risks = risks.map((r, i) => ({
    ...r,
    openedDate: addDays(scenarioDate, -[98, 42, 18, 76, 8, 31][i % 6]),
    reviewDate: addDays(scenarioDate, i * 8 - 5),
  }));
  // A new exercise has no captured observations.
  p.history = [];
  const scheduled = syncPlan({ ...p, tasks: makePlan(framework, true, p.start) });
  const sources: Record<Framework, [string, string, string]> = {
    "nist-ai-rmf": ["Transaction feed", "Vendor model", "Human triage queue"],
    "nist-800-53": ["Identity provider", "Build pipeline", "Component register"],
    dora: ["Payment switch", "Settlement provider", "Incident intake"],
    gdpr: ["Support portal", "Member directory", "Analytics collection"],
    "eu-ai-act": ["Application portal", "Evaluation set", "Human review queue"],
    "pci-dss": ["Checkout", "Merchant portal", "Settlement file"],
    "iso-27001": ["Service desk", "Field operations", "Supplier portal"],
    "nist-csf-2": ["Factory sensors", "Operator portal", "Supplier feed"],
    "iso-22301": ["Card authorization", "Clearing and presentment", "Merchant settlement"],
    itgc: ["General ledger", "Payments platform", "Identity provider"],
    "soc-2": ["Merchant tenant", "Hosting provider", "Service support"],
  };
  const source = sources[framework];
  const flows: [string, number, string, string, string[]][] = [
    ["a", 0, source[0], "Event ID", ["d", "e"]],
    ["b", 0, source[1], "User ID", ["d"]],
    ["c", 0, source[2], "Account ID", ["e"]],
    ["d", 1, "Event gateway", "Session ID", ["f", "g"]],
    ["e", 1, "Batch intake", "Record ID", ["f"]],
    ["f", 2, "Analytics store", "Service ID", ["h", "i"]],
    ["g", 2, "Access review", "User ID", ["i"]],
    ["h", 3, "Archive", "Retention policy", []],
    ["i", 3, "Review log", "Deletion record", []],
  ];
  p.flow = flows.map(([id, s, name, field, next]) => ({
    id,
    stage: flowStages[s],
    name,
    field,
    next,
    owner: scenario.owner,
  }));
  return { ...p, tasks: scheduled.tasks, automaticEstimates: scheduled.automaticEstimates, planIssue: scheduled.planIssue };
}
export function stats(p: Project) {
  const { items, groups } = catalogue(p.framework);
  const scope = p.scope ?? defaultScope;
  const selected = new Set([
    ...(scope.baseline !== "ALL" && scope.baseline !== "NONE" ? baselineIds(scope.baseline) : []),
    ...(scope.privacy ? baselineIds("PRIVACY") : []),
    ...scope.added,
    ...scope.added.flatMap((id) => {
      const parent = nistParent(id);
      return parent ? [parent] : [];
    }),
  ]);
  const rows = items.filter((control) => !control.withdrawn &&
    (p.framework !== "soc-2" || control.group.startsWith("CC") || p.trustCategories.some(category => category === control.group)) &&
    (p.framework !== "nist-800-53" || scope.baseline === "ALL" || selected.has(control.id)) &&
    (p.framework !== "pci-dss" || !control.id.startsWith("PCI-") || p.assessments[control.id]),
  ).map((c) => ({ ...c, ...(p.assessments[c.id] ?? unassessed) }));
  const applicable = rows.filter((r) => r.applicability === "Applicable");
  const scored = applicable.filter((r) => r.current !== null);
  const reviewed = applicable.filter((c) => c.evidence === "Reviewed" || c.evidence === "Tested");
  const outstanding = applicable.filter((c) => c.evidence === "Missing" || c.evidence === "Requested");
  const avg = (values: number[]) =>
    values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
  const profiles = groups.map((g) => {
    const members = applicable.filter((c) => c.group === g.id),
      rated = members.filter((r) => r.current !== null);
    return {
      ...g,
      total: members.length,
      assessed: rated.length,
      current: avg(rated.map((c) => c.current!)),
      target: avg(members.map((c) => c.target)),
    };
  });
  return {
    rows,
    applicable,
    profiles,
    reviewed,
    outstanding,
    scored,
    current: avg(scored.map((c) => c.current!)),
    target: avg(applicable.map((c) => c.target)),
    met: scored.filter((c) => c.current! >= c.target).length,
    gaps: scored.filter((c) => c.current! < c.target),
    verified: reviewed.length,
  };
}

// Keep one scheduled work package per group. Exact findings and linked risks
// remain available in the register even when the task's reference list is capped.
export function riskControls(reference: string) {
  // A grouped legal citation can contain commas. Semicolons and new lines
  // separate explicit identifiers; comma lists are supported for simple IDs.
  return reference.split(/[;\n]+/).flatMap((entry) =>
    /^Arts?\./i.test(entry.trim()) ? entry.trim() : entry.split(",").map((id) => id.trim()),
  ).filter(Boolean);
}
function residualByControl(source?: Project) {
  const map = new Map<string, number>();
  for (const risk of source?.risks ?? []) {
    if (!isOpenRisk(risk)) continue;
    for (const id of riskControls(risk.controls)) {
      const key = id.toUpperCase();
      map.set(key, Math.max(map.get(key) ?? 0, residualScore(risk)));
    }
  }
  return map;
}
export function syncPlan(project: Project, previous?: Project): Project {
  const prefix = `remediation:${project.framework}:`;
  const gaps = stats(project).gaps;
  const oldGaps = previous ? stats(previous).gaps : [];
  if (!project.tasks.length && !gaps.length) return { ...project, planIssue: "" };
  const currentRisks = residualByControl(project);
  const previousRisks = residualByControl(previous);
  const estimates = (rows: typeof gaps, risks: Map<string, number>) => {
    const gap = Math.max(0, ...rows.map((row) => row.target - row.current!));
    const risk = Math.max(0, ...rows.map((row) => risks.get(row.id.toUpperCase()) ?? 0));
    const priority = risk >= 10 || gap >= 3 ? "High" : risk >= 5 || gap >= 2 ? "Medium" : "Low";
    const duration = Math.min(730, Math.max(1, rows.reduce((total, row) => total + row.target - row.current!, 0)));
    return { priority, duration, effort: duration * 6 } satisfies z.infer<typeof generatedEstimate>;
  };
  const generated = project.tasks.some(t => t.id.startsWith(`roadmap:${project.framework}:`));
  const scaffold = makePlan(project.framework, project.demo, project.start);
  const schedule = generated || !gaps.length || project.tasks.length + scaffold.length > 500
    ? project.tasks : [...scaffold, ...project.tasks];
  const approval = schedule.find((task) => task.stage === "PLAN" && task.id.startsWith("roadmap:"));
  const assurance = schedule.find((task) => task.stage === "ASSURE" && task.id.startsWith("roadmap:"));
  const tasks = [...schedule];
  const automaticEstimates = { ...project.automaticEstimates };
  for (const group of catalogue(project.framework).groups) {
    const id = prefix + group.id;
    const linked = gaps.filter((row) => row.group === group.id)
      .sort((a, b) => (currentRisks.get(b.id.toUpperCase()) ?? 0) - (currentRisks.get(a.id.toUpperCase()) ?? 0) || b.target - b.current! - (a.target - a.current!));
    const index = tasks.findIndex((task) => task.id === id);
    const task = tasks[index];
    if (!linked.length && (!task || !oldGaps.some((row) => row.group === group.id))) continue;
    const next = estimates(linked, currentRisks);
    const old = automaticEstimates[id] ?? estimates(oldGaps.filter((row) => row.group === group.id), previousRisks);
    automaticEstimates[id] = next;
    const sourceIds = [group.id, ...linked.slice(0, 29).map((row) => row.id)];
    if (task) {
      tasks[index] = {
        ...task, sourceIds: linked.length ? sourceIds : task.sourceIds,
        owner: task.owner === "Unassigned" && linked[0]?.owner.trim() ? linked[0].owner : task.owner,
        duration: task.duration === old.duration ? next.duration : task.duration,
        effort: task.effort === old.effort ? next.effort : task.effort,
        priority: !task.priority || task.priority === old.priority ? next.priority : task.priority,
      };
    } else if (tasks.length < 500) {
      const first = linked[0];
      tasks.push({
        ...newTask(first.id, group.title + " controls", "IMPLEMENT"),
        id, sourceIds, ...next,
        subphase: group.title.slice(0, 120),
        owner: first.owner || (project.demo ? cases[project.framework].owner : "Unassigned"),
        dependencies: approval ? [approval.id] : [],
        evidence: (`${first.id}: ${first.example} Evidence: ${first.evidence}`).slice(0, 3000),
      });
    }
  }
  if (assurance && approval) {
    const index = tasks.findIndex((task) => task.id === assurance.id);
    const existing = new Set(assurance.dependencies);
    // Only the generated predecessor list is managed automatically.
    if (existing.has(approval.id)) {
      tasks[index] = {
        ...assurance,
        dependencies: [...new Set([...assurance.dependencies, ...tasks.filter((t) => t.id.startsWith(prefix)).map((t) => t.id)])].slice(0, 100),
      };
    }
  }
  try {
    plan(tasks, project.start);
    return { ...project, tasks, automaticEstimates, planIssue: "" };
  } catch (error) {
    // Assessments and risk edits remain valid even when the proposed schedule
    // does not fit. Keep the last valid tasks and estimate provenance together.
    const message = error instanceof Error ? error.message : "The revised schedule could not be calculated.";
    return { ...project, planIssue: message.slice(0, 1000) };
  }
}
