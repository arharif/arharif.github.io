import { z } from "../studio/schema.ts";
import { frameworkIds, type Framework } from "../console/editions.ts";

export type FieldSpec = [
  key: string,
  label: string,
  options?: string[] | "date" | "number",
];
type Method = {
  title: string;
  instruction: string;
  correction: string;
  states: string[];
  scope: FieldSpec[];
  fields: FieldSpec[];
  views: string[];
  labels: string[];
};
const design: FieldSpec = [
  "design",
  "Control design",
  ["Suitable", "Deficient"],
];
const operation: FieldSpec = [
  "operation",
  "Operating effectiveness",
  ["Effective", "Exception", "Not tested"],
];
const sample: FieldSpec[] = [
  ["population", "Population size", "number"],
  ["sample", "Items tested", "number"],
  ["exceptions", "Exceptions", "number"],
  ["sampling", "Selection method and population source"],
];
const conformity = [
  "Conforming",
  "Nonconformity",
  "Observation",
  "Improvement opportunity",
];
const fulfilment = ["Supported", "Gap", "Partial"];
const binary = ["Yes", "No"];
const date: FieldSpec = ["date", "Review date", "date"];
export const methods: Record<Framework, Method> = {
  "nist-csf-2": {
    title: "Cybersecurity profiles",
    instruction:
      "Compare the observed outcome with the desired Profile. Record the evidence for the current state. Tiers describe governance and risk practices separately.",
    correction:
      "Prioritise the missing outcome, assign a capability owner and demonstrate the change on a new sample.",
    states: ["Achieved", "Partly achieved", "Not achieved"],
    scope: [["boundary", "Profile boundary and business priority"]],
    fields: [
      [
        "target",
        "Target Profile",
        ["Achieved", "Partly achieved", "Not achieved"],
      ],
      ["priority", "Outcome priority", ["Critical", "High", "Routine"]],
    ],
    views: ["priority", "target"],
    labels: ["Outcome priority", "Target Profile"],
  },
  "iso-27001": {
    title: "ISMS conformity",
    instruction:
      "Examine clauses 4–10 against the licensed edition. Record a separate Statement of Applicability (SoA) justification for each Annex A control. Include other necessary controls in the treatment record.",
    correction:
      "Trace the cause to a process, update treatment and the SoA, then test corrective action effectiveness.",
    states: conformity,
    scope: [["boundary", "ISMS boundary and risk criteria"]],
    fields: [
      ["treatment", "Risk treatment and control reference"],
      [
        "implementation",
        "SoA implementation",
        ["Implemented", "Partial", "Not implemented"],
      ],
    ],
    views: ["implementation", "progress"],
    labels: ["SoA implementation", "Audit closure"],
  },
  "pci-dss": {
    title: "Payment security assurance",
    instruction:
      "Trace card data and security dependencies. Apply each official testing procedure. Validate exclusions by testing. Not Tested denotes missing assessment and cannot support validation. Confirm SAQ eligibility and reporting rules with the accepting entity.",
    correction:
      "Resolve the control failure, retest the affected population and preserve the original exception. Confirm any customised approach is eligible for this requirement.",
    states: ["In Place", "Not in Place", "Not Applicable", "Not Tested"],
    scope: [
      ["boundary", "CDE, payment channels, connected systems and providers"],
      ["path", "Validation path", ["ROC", "SAQ", "Internal readiness"]],
      [
        "eligibility",
        "Eligibility, SAQ variant or accepting entity instructions",
      ],
    ],
    fields: [
      [
        "approach",
        "Testing approach",
        ["Defined", "Defined with compensating control", "Customised"],
      ],
      [
        "worksheet",
        "Constraint and compensating worksheet, or controls matrix, targeted analysis and derived tests",
      ],
    ],
    views: ["approach", "progress"],
    labels: ["Testing approaches", "Remediation status"],
  },
  "nist-800-53": {
    title: "Control determinations",
    instruction:
      "Select the SP 800-53B baseline and document tailoring. Link the relevant 800-53A determination statements, objects and depth. A finding applies only to the objectives actually assessed.",
    correction:
      "Record the unmet determination in the POA&M, set a milestone and repeat the assessment procedure.",
    states: ["Satisfied", "Other Than Satisfied"],
    scope: [
      ["boundary", "System boundary, baseline authority and tailoring source"],
    ],
    fields: [
      ["objective", "800-53A determination IDs and objectives"],
      [
        "method",
        "Assessment methods",
        [
          "Examine",
          "Interview",
          "Test",
          "Examine + Interview",
          "Examine + Test",
          "Interview + Test",
          "Examine + Interview + Test",
        ],
      ],
      ["objects", "Objects, depth and coverage"],
    ],
    views: ["method", "progress"],
    labels: ["Assessment method coverage", "POA&M status"],
  },
  dora: {
    title: "Digital resilience",
    instruction:
      "Confirm Article 2 scope and exclusions, the applicable regime and technical standards. Link important functions to ICT suppliers, contracts, testing and reporting duties.",
    correction:
      "Escalate missed notifications, test fallback arrangements and assign contract corrections to the service owner.",
    states: fulfilment,
    scope: [
      ["boundary", "Entity type, exclusions and applicable ICT regime"],
      ["rts", "Applicable RTS and ITS versions"],
      date,
    ],
    fields: [
      ["service", "Critical or important function"],
      ["supplier", "Provider or internal dependency"],
      ["contract", "Contract or exit arrangement"],
      [
        "exercise",
        "Resilience test",
        ["Passed", "Failed", "Pending", "Outside this duty"],
      ],
      [
        "incident",
        "Reporting stage",
        [
          "Classify",
          "Notify",
          "Intermediate",
          "Final",
          "Closed",
          "No incident",
        ],
      ],
      ["deadline", "Reporting or review deadline", "date"],
    ],
    views: ["supplier", "exercise", "incident"],
    labels: [
      "Supplier concentration by duty",
      "Resilience tests",
      "Incident reporting",
    ],
  },
  gdpr: {
    title: "Processing accountability",
    instruction:
      "Use one activity per engagement. Identify purpose, lawful basis, rights, processor roles, retention, transfers, impact assessment and notification duties. Record metadata only.",
    correction:
      "Restrict unsupported processing and document the rights, deletion or transfer measure before reassessment.",
    states: fulfilment,
    scope: [
      ["boundary", "Controller or processor, activity and purpose"],
      ["retention", "Data categories and retention rule"],
      ["transfer", "Transfer safeguards or reason none apply"],
    ],
    fields: [
      [
        "basis",
        "Article 6 basis",
        [
          "Consent",
          "Contract",
          "Legal obligation",
          "Vital interests",
          "Public task",
          "Legitimate interests",
          "Unresolved",
        ],
      ],
      [
        "dpia",
        "Impact assessment",
        ["Screening", "Required", "Consultation", "Complete", "Not required"],
      ],
      ["rights", "Rights request", ["Open", "Responded", "No request"]],
      [
        "incident",
        "Breach review",
        ["Investigating", "Notification due", "Resolved", "No breach"],
      ],
      ["deadline", "Response or notification due", "date"],
    ],
    views: ["basis", "dpia", "rights", "incident"],
    labels: [
      "Lawful basis by duty",
      "DPIA pipeline",
      "Rights requests",
      "Breach workflow",
    ],
  },
  "eu-ai-act": {
    title: "AI obligations",
    instruction:
      "Check scope and prohibitions first. Identify the operator and intended purpose. Assess Article 6 routes and exceptions, then check transparency and GPAI duties independently. Verify dates against amended Article 113 and transitional rules.",
    correction:
      "Pause prohibited uses. Resolve classification and document the responsible operator, oversight tests and applicable conformity steps.",
    states: ["Ready for review", "Gap", "Partial"],
    scope: [
      ["boundary", "AI system or model, purpose and deployment context"],
      ["exception", "Exemptions and transitional analysis"],
    ],
    fields: [
      [
        "role",
        "Operator role",
        [
          "Provider",
          "Deployer",
          "Importer",
          "Distributor",
          "Product manufacturer",
          "Authorised representative",
          "GPAI provider",
        ],
      ],
      [
        "class",
        "Applicable route",
        [
          "Prohibited",
          "Annex III",
          "Regulated product",
          "Transparency",
          "GPAI",
          "Other",
          "Unresolved",
        ],
      ],
      ["basis", "Legal analysis and obligation reference"],
      ["oversight", "Human oversight", ["Tested", "Missing", "Not required"]],
      ["deadline", "Effective date", "date"],
    ],
    views: ["role", "class", "oversight"],
    labels: [
      "Obligations by role",
      "Risk and obligation routes",
      "Oversight evidence",
    ],
  },
  "nist-ai-rmf": {
    title: "Trustworthiness and residual risk",
    instruction:
      "Govern continuously across Map, Measure and Manage. Define a measurable harm, evaluation set, acceptance direction and uncertainty before interpreting observations.",
    correction:
      "Restrict the operating envelope, mitigate the harm and monitor a repeat evaluation against the same threshold.",
    states: ["Outcome supported", "Risk unresolved", "Partial"],
    scope: [["boundary", "Model version, AI use, population and harms"]],
    fields: [
      ["metric", "Measure, units and evaluation set"],
      ["limit", "Threshold", "number"],
      ["direction", "Acceptance", ["At most", "At least"]],
      ["observed", "Observed measure", "number"],
      ["uncertainty", "Uncertainty and limitations"],
      ["treatment", "Treatment and residual risk"],
    ],
    views: ["direction", "progress"],
    labels: ["Threshold directions", "Risk treatment"],
  },
  "iso-22301": {
    title: "Business continuity and recovery",
    instruction:
      "Check BCMS clauses against the licensed edition. Link impact analysis to service dependencies and compare timed exercise results with declared recovery and data-loss objectives.",
    correction:
      "Address the limiting dependency, revise the continuity strategy and repeat the timed exercise.",
    states: conformity,
    scope: [["boundary", "BCMS scope and continuity strategy"]],
    fields: [
      ["service", "Critical service"],
      ["bia", "Business impact and dependencies"],
      ["rto", "RTO in minutes", "number"],
      ["restore", "Tested recovery minutes", "number"],
      ["rpo", "RPO in minutes", "number"],
      ["loss", "Tested data loss minutes", "number"],
      ["deadline", "Exercise date", "date"],
    ],
    views: ["service", "progress"],
    labels: ["Critical services by clause", "Corrective actions"],
  },
  itgc: {
    title: "Financial reporting controls",
    instruction:
      "Trace significant accounts and assertions to applications, technology dependencies and key controls. Separate design, implementation and operating tests. Evaluate exceptions in context.",
    correction:
      "Evaluate compensating procedures and financial impact, remediate the deficiency and draw a fresh sample.",
    states: ["Control supported", "Deficiency", "Design only"],
    scope: [["boundary", "Reporting process, period and system boundary"]],
    fields: [
      ["assertion", "Financial assertion and system dependency"],
      design,
      ["implemented", "Implemented", binary],
      operation,
      ...sample,
    ],
    views: ["design", "implemented", "operation"],
    labels: ["Design suitability", "Implementation", "Operation"],
  },
  "soc-2": {
    title: "Service organisation readiness",
    instruction:
      "Define the service, subservice organisations and applicable Trust Services Criteria. Type 1 addresses description and design as of a date. Type 2 also tests operation across a period.",
    correction:
      "Correct the control or description and collect fresh evidence for the applicable date or period. Obtain independent CPA examination separately.",
    states: ["Ready for review", "Exception", "Incomplete"],
    scope: [
      ["boundary", "Service boundary and commitments"],
      ["type", "Examination type", ["Type 1", "Type 2"]],
      ["start", "As of date or period start", "date"],
      ["end", "Period end (Type 2)", "date"],
    ],
    fields: [
      ["mapping", "Description and mapped control"],
      design,
      operation,
      ...sample,
      ["from", "Evidence from", "date"],
      ["through", "Evidence through", "date"],
    ],
    views: ["design", "operation", "progress"],
    labels: ["Design readiness", "Operating tests", "Corrective actions"],
  },
};
export type Values = Record<string, string>;
const values = z.record(
  z.string().regex(/^[a-zA-Z]{1,30}$/),
  z.string().max(1500),
);
export const ledgerSchema = z.strictObject({
  version: z.literal(1),
  framework: z.enum(frameworkIds),
  decisions: z
    .array(
      z
        .strictObject({
          at: z.iso.datetime(),
          ask: z.string().min(1).max(240),
          response: z.enum(["Requested", "Approved", "Deferred", "Declined"]),
          authority: z.string().trim().min(1).max(200),
          alternative: z.string().trim().min(1).max(600),
          rationale: z.string().trim().min(1).max(600),
          conditions: z.string().trim().min(1).max(600),
          due: z.iso.date(),
          review: z.iso.date(),
          control: z.string().max(120),
          risk: z.string().max(240),
        })
        .refine((r) => r.review >= r.due),
    )
    .max(250)
    .optional(),
  baseline: z.number().int().nonnegative().optional(),
  revisions: z
    .array(
      z.strictObject({
        at: z.iso.datetime(),
        id: z.string().min(1).max(120),
        scope: values,
        record: values,
      }),
    )
    .max(2000)
    .optional(),
  scope: values,
  entries: z.record(z.string().max(120), values),
  history: z
    .array(
      z
        .strictObject({
          at: z.iso.datetime(),
          baseline: z.number().int().nonnegative().optional(),
          applicable: z.number().int().nonnegative().optional(),
          unknown: z.number().int().nonnegative().optional(),
          assessed: z.number().int().nonnegative(),
          total: z.number().int().nonnegative(),
          open: z.number().int().nonnegative(),
          exposure: z
            .strictObject({
              threshold: z.number().int().min(5).max(25),
              open: z.number().int().nonnegative(),
              escalated: z.number().int().nonnegative(),
              accepted: z.number().int().nonnegative(),
              closed: z.number().int().nonnegative(),
            })
            .refine((v) => v.escalated <= v.open)
            .optional(),
          observations: z.array(z.string().max(400)).max(2000),
        })
        .refine(
          (h) =>
            h.assessed <= (h.applicable ?? h.total) &&
            (h.applicable ?? 0) + (h.unknown ?? 0) <= h.total &&
            h.open <= h.total,
        ),
    )
    .max(120),
});
export type Ledger = z.infer<typeof ledgerSchema>;
export const emptyLedger = (framework: Framework): Ledger => ({
  framework,
  version: 1,
  scope: {},
  entries: {},
  history: [],
});
export const filled = (v?: string) => !!v?.trim();
export const validDate = (s: string) =>
  /^\d{4}-\d\d-\d\d$/.test(s) &&
  Number.isFinite(Date.parse(s)) &&
  new Date(s).toISOString().slice(0, 10) === s;
export function fieldsFor(f: Framework, scope: Values, id: string) {
  return methods[f].fields.filter(([k]) => {
    if (f === "soc-2" && scope.type !== "Type 2")
      return ["mapping", "design", "from"].includes(k);
    if (f === "iso-27001" && k === "implementation") return id.startsWith("A.");
    return true;
  });
}
export function issues(
  f: Framework,
  s: Values,
  id: string,
  v: Values,
  now: string,
) {
  const m = methods[f],
    result = v.finding,
    errors: string[] = [];
  const need = (key: string, label: string) => {
    if (!filled(v[key])) errors.push(label);
  };
  const check = (x: Values, fields: FieldSpec[], optional: string[] = []) => {
    for (const [key, label, kind] of fields) {
      if (!filled(x[key])) {
        if (!optional.includes(key)) errors.push(label);
        continue;
      }
      if (
        (Array.isArray(kind) && !kind.includes(x[key])) ||
        (kind === "date" && !validDate(x[key])) ||
        (kind === "number" &&
          (!Number.isFinite(+x[key]) || (+x[key] < 0 && f !== "nist-ai-rmf")))
      )
        errors.push(label);
    }
  };
  check(
    s,
    m.scope.filter(([k]) => k !== "end" || s.type === "Type 2"),
  );
  if (f === "soc-2" && s.type === "Type 2" && s.end <= s.start)
    errors.push("Period must end after its start");
  if (!["Applicable", "Excluded"].includes(v.scope))
    errors.push("Applicability");
  need("rationale", "Applicability rationale");
  if (v.scope === "Excluded") {
    if (f === "pci-dss")
      errors.push(
        "Record a tested exclusion as Not Applicable or record Not Tested",
      );
    if ((f === "iso-27001" && id.startsWith("ISO-")) || f === "iso-22301")
      errors.push("Management system clauses cannot be excluded");
    if (
      !filled(v.reviewer) ||
      v.review !== "Reviewed" ||
      !validDate(v.reviewed) ||
      v.reviewed > now
    )
      errors.push("Record an exclusion review and date");
    return errors;
  }
  if (!m.states.includes(result)) errors.push("Finding");
  if (result === "Not Tested") return errors;
  need("test", "Procedure and results");
  need("reference", "Evidence reference");
  need("reviewer", "Reviewer");
  if (!validDate(v.reviewed) || v.reviewed > now)
    errors.push("Review date must be valid and not in the future");
  if (
    filled(v.expires) &&
    (!validDate(v.expires) || v.expires < now || v.expires < v.reviewed)
  )
    errors.push("Renew expired or invalid evidence");
  if (
    filled(v.observation) &&
    (!validDate(v.observation) || v.observation > v.reviewed)
  )
    errors.push("Observation must precede review");
  if (v.review !== "Reviewed") errors.push("Confirm evidence review");
  if (f === "pci-dss" && result === "Not Applicable") {
    need("validation", "Test of non-applicability");
    return errors;
  }
  const positive = result === m.states[0];
  check(v, fieldsFor(f, s, id), [
    "worksheet",
    "deadline",
    ...(!positive
      ? [
          "population",
          "sample",
          "exceptions",
          "sampling",
          "through",
          "restore",
          "loss",
          "observed",
        ]
      : []),
  ]);
  if (f === "pci-dss") {
    if (v.approach === "Customised" && s.path === "SAQ")
      errors.push("Customised approach requires a ROC");
    if (v.approach && v.approach !== "Defined")
      need("worksheet", "Approach documentation");
  }
  if (
    f === "iso-27001" &&
    (v.implementation === "Excluded from SoA" ||
      (positive && v.implementation === "Not implemented") ||
      (positive && v.implementation === "Partial"))
  )
    errors.push("Reconcile SoA implementation and finding");
  if (f === "soc-2") {
    if (s.type === "Type 1" && v.from !== s.start)
      errors.push("Evidence must address the as-of date");
    if (
      s.type === "Type 2" &&
      positive &&
      (v.from > s.start || v.through < s.end || s.end > v.reviewed)
    )
      errors.push("Evidence must cover the period before review");
    if (
      v.from > v.reviewed ||
      (s.type === "Type 2" && v.through && v.through > v.reviewed)
    )
      errors.push("Review must follow the evidence");
  }
  if (f === "itgc" || f === "soc-2") {
    if (
      positive &&
      (v.design !== "Suitable" || (f === "itgc" && v.implemented !== "Yes"))
    )
      errors.push("Resolve design or implementation gaps");
    if (f === "itgc" || s.type === "Type 2") {
      if (
        ["sample", "population", "exceptions"].some(
          (k) => filled(v[k]) && !Number.isSafeInteger(+v[k]),
        ) ||
        +v.sample > +v.population ||
        +v.exceptions > +v.sample
      )
        errors.push("Check population, samples and exceptions");
      if (
        positive &&
        (v.operation !== "Effective" || !(+v.sample > 0) || +v.exceptions !== 0)
      )
        errors.push(
          "Positive readiness requires effective testing without unresolved exceptions",
        );
    }
  }
  if (positive && f === "gdpr" && ["Unresolved"].includes(v.basis))
    errors.push("Resolve the lawful basis");
  if (
    positive &&
    f === "eu-ai-act" &&
    (["Prohibited", "Unresolved"].includes(v.class) ||
      v.oversight === "Missing")
  )
    errors.push("Resolve classification and oversight");
  if (
    positive &&
    f === "nist-ai-rmf" &&
    (v.direction === "At most"
      ? +v.observed > +v.limit
      : +v.observed < +v.limit)
  )
    errors.push("Observed measure misses threshold");
  if (
    positive &&
    f === "iso-22301" &&
    (+v.restore > +v.rto || +v.loss > +v.rpo)
  )
    errors.push("Tested recovery exceeds objective");
  if (positive && f === "dora" && v.exercise === "Failed")
    errors.push("Resolve failed tests");
  return errors;
}
export function classify(
  f: Framework,
  s: Values,
  id: string,
  v: Values,
  now: string,
) {
  if (!Object.keys(v).length) return "Unassessed";
  if (v.scope !== "Applicable" && v.scope !== "Excluded") return "Unknown";
  if (v.committed !== "Yes" || issues(f, s, id, v, now).length) return "Draft";
  return v.scope === "Excluded" ? "Excluded" : v.finding;
}
export const inactive = [
  "Draft",
  "Unknown",
  "Unassessed",
  "Not Tested",
  "Excluded",
  "Not Applicable",
];
export function evidenceLevel(v: Values, tested: boolean) {
  if (!tested) return v.finding ? "Claim only" : "Unassessed";
  const documented = [
    "reference",
    "source",
    "custodian",
    "observation",
    "expires",
    "retention",
    "limitations",
    "basisSample",
    "procedure",
    "assessor",
    "test",
    "reviewer",
    "reviewed",
  ].every((k) => filled(v[k]));
  return documented && v.review === "Reviewed"
    ? "Recorded evidence support"
    : "Assessed · metadata incomplete";
}
export function closureReady(v: Values, now: string) {
  return (
    secondReview(v) &&
    v.blocked !== "Yes" &&
    [v.action, v.owner, v.criteria, v.closure, v.approver].every(filled) &&
    v.approver.trim().toLowerCase() !== v.owner.trim().toLowerCase() &&
    v.verifier.trim().toLowerCase() !== v.owner.trim().toLowerCase() &&
    v.result === "Passed" &&
    validDate(v.retested) &&
    v.retested >= v.reviewed &&
    v.retested <= now &&
    (!v.expires || v.expires >= now) &&
    v.review === "Reviewed" &&
    v.committed === "Yes"
  );
}
export function secondReview(v: Values) {
  return (
    v.verification === "Verified" &&
    [v.retest, v.verifier, v.reviewer].every(filled) &&
    v.verifier.trim().toLowerCase() !== v.reviewer.trim().toLowerCase()
  );
}
export function applicableRow(r:{state:string;v:Values}) {
  return r.v.scope==="Applicable" && !["Excluded","Not Applicable"].includes(r.state)
    && !(r.v.finding==="Not Applicable" && r.state==="Draft");
}
export function totals(rows: { state: string; v: Values }[]) {
  const count = (s: string) => rows.filter((r) => r.state === s).length;
  const applicable = rows.filter(applicableRow);
  const assessed = applicable.filter((r) => !inactive.includes(r.state));
  return {
    total: rows.length,
    applicable: applicable.length,
    assessed: assessed.length,
    reviewed: assessed.filter((r) => r.v.review === "Reviewed").length,
    verified: assessed.filter((r) => secondReview(r.v)).length,
    na: count("Not Applicable"),
    excluded: count("Excluded"),
    untested: count("Not Tested"),
    unknown:
      rows.length -
      applicable.length -
      count("Excluded") -
      count("Not Applicable"),
    draft: count("Draft"),
    untouched: count("Unassessed"),
  };
}
