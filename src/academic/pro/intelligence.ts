import {referenceDay} from "./referenceDay.ts";
import { stats, type Project } from "../console/project";
import { catalogue, cases } from "../console/catalogue";
import { editions } from "../console/editions";
import { today } from "../studio/model";
import {
  methods,
  fieldsFor,
  classify,
  emptyLedger,
  totals,
  filled,
  closureReady,
  evidenceLevel,
  inactive,
  type Values,
  type Ledger,
} from "./methods";
export const limitNotice =
  "Internal review of indexed references only. Evidence metadata and second reviews are self-reported or simulated. Independent verification is unavailable. No compliance determination, certification, validation document or audit opinion.";
export function ledger(p: Project) {
  return p.findings ?? emptyLedger(p.framework);
}
export function invalidate(l: Ledger): Ledger {
  return {
    ...l,
    baseline: (l.baseline ?? 0) + 1,
    revisions: [
      ...(l.revisions ?? []),
      ...Object.entries(l.entries)
        .filter(([, v]) => v.committed === "Yes")
        .map(([id, record]) => ({
          id,
          record,
          scope: l.scope,
          at: new Date().toISOString(),
        })),
    ],
    entries: Object.fromEntries(
      Object.entries(l.entries).map(([id, v]) => [
        id,
        {
          ...v,
          ...(v.progress === "Closed" ? { progress: "Retest" } : {}),
          committed: "No",
          verification: "Pending",
          review: "Pending",
        },
      ]),
    ),
  };
}
export function exercise(p: Project, full = false) {
  const f = p.framework,
    l = emptyLedger(f),
    m = methods[f];
  const scope: Values = {
    boundary: cases[f].scope,
    path: "ROC",
    eligibility: "Illustrative full merchant review",
    rts: "2024/1774 and 2025/301",
    date: "2026-09-20",
    retention: "Service metadata, purge after 90 days",
    transfer: "Domestic hosting only",
    exception: "No exception assumed in this exercise",
    type: "Type 2",
    start: "2026-04-01",
    end: "2026-06-30",
  };
  for (const [k] of m.scope) l.scope[k] = scope[k];
  if (full && f === "eu-ai-act")
    l.scope.boundary =
      "Recruitment ranking tool supplied under the organisation’s name, also used internally. Separate review of provider and deployer obligations is required.";
  if (full && f === "gdpr")
    l.scope.boundary =
      "Controller · EU member support tickets. Secondary analytics purpose remains under review.";
  if (full && f === "pci-dss") {
    l.scope.path = "Internal readiness";
    l.scope.eligibility =
      "Online merchant only. No formal validation pathway assumed.";
  }
  const groups = catalogue(f).groups;
  const rows = scoped(p);
  const examples = full
    ? rows
    : groups.flatMap((g) =>
        rows
          .filter((x) => x.group === g.id)
          .slice(0, f === "nist-csf-2" ? 3 : 1),
      );
  examples.forEach(({ id, title, evidence }, i) => {
    const finding = !full
      ? m.states[i % m.states.length]
      : m.states[
          i % 5 === 1
            ? 1
            : i % 5 === 3 && !["pci-dss", "itgc", "soc-2"].includes(f)
              ? Math.min(2, m.states.length - 1)
              : 0
        ];
    const v: Values = {
      scope: "Applicable",
      finding,
      rationale: cases[f].scope + " · " + title,
      reference: "EV-" + f.toUpperCase() + "-" + String(i + 1).padStart(3, "0"),
      source: "Simulated register · " + title,
      custodian: cases[f].owner,
      assessor: "Exercise analyst",
      observation: "2026-09-19",
      expires: "2027-09-19",
      retention: "Delete at the end of the exercise",
      limitations: "Fictional sample only. No original documents inspected.",
      procedure: "Walkthrough and inspection of " + evidence,
      basisSample: "Eight entries selected from 60 simulated records",
      reviewer: "Case reviewer",
      reviewed: "2026-09-21",
      review: "Reviewed",
      committed: "Yes",
      owner: cases[f].owner,
      test:
        "Exercise sample · " +
        evidence +
        " " +
        (i % m.states.length
          ? "Test identified a documentation exception."
          : "Sample matched the documented procedure."),
    };
    const fields: Values = {
      target: "Achieved",
      priority: ["Critical", "High", "Routine"][i % 3],
      treatment: "Reduce exposure and review residual access risk",
      implementation: i % 4 ? "Partial" : "Implemented",
      approach: "Defined",
      objective: id + " · selected objective, see case file",
      objects: "Policy and sampled records",
      method: ["Examine", "Interview", "Test"][i % 3],
      service: "Settlement",
      supplier: i % 2 ? "Atlas Cloud" : "Mercury Network",
      contract: "Exit plan F-02",
      exercise: i % 3 ? "Pending" : "Passed",
      incident: f === "gdpr" ? "No breach" : "No incident",
      basis: "Contract",
      dpia: "Screening",
      rights: "No request",
      role: "Deployer",
      class: "Annex III",
      oversight: "Tested",
      deadline: f === "eu-ai-act" ? "2027-12-02" : "2026-08-15",
      metric: "False positives per 100 orders",
      observed: String(i + 1),
      limit: "4",
      direction: "At most",
      uncertainty: "Small sample, single region",
      bia: "Clearing cut-off depends on reconciliation",
      rto: "60",
      restore: i % 4 ? "73" : "47",
      rpo: "10",
      loss: "6",
      assertion: "Posting accuracy in ledger",
      design: "Suitable",
      implemented: "Yes",
      operation: i % 3 ? "Exception" : "Effective",
      population: "60",
      sample: "8",
      exceptions: i % 3 ? "1" : "0",
      sampling: "Every seventh transaction",
      mapping: "Service description §3 · " + id,
      from: l.scope.start,
      through: l.scope.end,
    };
    for (const [k] of fieldsFor(f, l.scope, id))
      if (fields[k]) v[k] = fields[k];
    if (f === "eu-ai-act") {
      v.basis =
        "Recruitment screening by an employer, review the specific article";
      v.deadline = id.includes("26") ? "2027-12-02" : "";
    }
    if (full) {
      v.sourceVersion = "2026.09";
      const gap = finding !== m.states[0];
      v.test = gap
        ? "Sample exception · missing trace for " + title
        : "Eight sampled records matched the documented test for " + title;
      v.rationale = "Included for " + cases[f].scope + " · " + title;
      if (v.implementation) v.implementation = gap ? "Partial" : "Implemented";
      if (v.observed) v.observed = gap ? "6" : "2";
      if (v.restore) v.restore = gap ? "73" : "47";
      if (v.operation) {
        v.operation = gap ? "Exception" : "Effective";
        v.exceptions = gap ? "1" : "0";
      }
      if (f === "eu-ai-act" || f === "gdpr") delete v.deadline;
      if (f === "dora") {
        v.exercise = gap ? "Failed" : "Passed";
        v.restore = gap ? "92" : "52";
        v.rto = "60";
        v.deadline = "2026-10-12";
        v.incident = "No incident";
      }
      if (f === "nist-ai-rmf")
        v.treatment =
          "Escalate flagged transactions to human triage. Recheck merchant cohorts weekly.";
      if (f === "iso-22301") v.deadline = "2026-09-16";
      if (
        (f === "eu-ai-act" && rows[i].group === "V") ||
        (f === "dora" && id === "Art. 26")
      ) {
        l.entries[id] = {
          scope: "Excluded",
          review: "Reviewed",
          reviewed: v.reviewed,
          reviewer: v.reviewer,
          committed: "Yes",
          rationale:
            p.assessments[id]?.exclusion || "Outside the simulated entity role",
        };
        return;
      }
    }
    if (full && f === "pci-dss" && /^9\.5\./.test(id)) {
      v.finding = "Not Applicable";
      v.rationale =
        "Online checkout only. The merchant does not operate payment interaction devices.";
      v.test = v.validation =
        "Compared the fictional payment channel register to the terminal inventory and observed the online checkout. No physical terminals were present.";
      l.entries[id] = v;
      return;
    }
    if (finding === "Not Applicable") {
      v.validation =
        "Case inventory and walkthrough confirmed that this data flow is absent.";
      v.test = v.validation;
    }
    if (finding === "Not Tested") {
      v.test = "";
      for (const key of [
        "reference",
        "source",
        "custodian",
        "assessor",
        "observation",
        "expires",
        "retention",
        "limitations",
        "procedure",
        "basisSample",
        "reviewer",
        "reviewed",
      ])
        delete v[key];
      v.review = "Pending";
    }
    if (finding !== m.states[0] && finding !== "Not Applicable") {
      v.action = m.correction;
      v.progress = "Open";
      v.priority = i % 2 ? "High" : "Critical";
      v.due = "2027-0" + ((i % 3) + 1) + "-15";
      v.criteria = "Repeat the documented procedure and resolve the exception.";
    }
    if (full) {
      if (f === "eu-ai-act") {
        v.role = "Provider";
        v.basis =
          "Review " +
          id +
          " for recruitment ranking supplied under the company’s name. Confirm actor-specific duties with counsel.";
      }
      if (f === "gdpr") {
        v.basis = id === "Arts. 5–6" ? "Unresolved" : "Contract";
        v.dpia = "Screening";
      }
      const related = p.risks.find((r) => r.controls === id);
      if (related) v.risk = related.id;
      if (v.action || i === 0) {
        const programmes = {
          "nist-csf-2": [
            "Profile convergence",
            "Identity governance",
            "Monitoring coverage",
            "Governance and accountability", "Asset visibility", "Recovery readiness",
          ],
          "iso-27001": [
            "ISMS improvement",
            "Statement of Applicability",
            "Corrective audit",
            "Risk treatment", "Management review",
          ],
          "pci-dss": [
            "Payment protection",
            "Segmentation assurance",
            "Access and logging",
            "Payment-system controls", "Monitoring", "Retesting and readiness",
          ],
          "nist-800-53": [
            "Assurance plan",
            "Baseline tailoring",
            "Objective retest",
            "System authorisation", "Configuration assurance",
          ],
          dora: [
            "Operational resilience",
            "Settlement fallback",
            "Provider exit exercise",
            "Dependency improvements", "Recovery exercises",
          ],
          gdpr: [
            "Privacy accountability",
            "Rights workflow",
            "Impact assessment",
            "Purpose limitation", "Retention and deletion",
          ],
          "eu-ai-act": [
            "AI governance",
            "Human oversight",
            "Technical documentation",
            "Role classification", "Post-deployment monitoring",
          ],
          "nist-ai-rmf": [
            "Model reliability",
            "Cohort evaluation",
            "Drift monitoring",
            "Risk escalation", "Human fallback",
          ],
          "iso-22301": [
            "Continuity capability",
            "Recovery capacity",
            "Exercise programme",
            "Supplier recovery", "Data restoration",
          ],
          itgc: [
            "Reporting integrity",
            "Change control",
            "Access recertification",
            "Job reconciliation", "Financial close",
          ],
          "soc-2": [
            "Service readiness",
            "Evidence period",
            "Exception follow-up",
            "Service commitments", "Subservice reliance",
          ],
        }[f];
        const lane = Object.values(l.entries).filter(entry => entry.programme).length % (programmes.length-1);
        v.programme = programmes[0];
        v.initiative = programmes[1 + lane];
        v.deliveryProject = v.initiative + " · " + id;
        Object.assign(v, {
          benefit: m.correction,
          milestone: programmes[1 + lane] + " · owner retest",
          action: title + " · " + m.correction,
          criteria: "Repeat the sample and resolve each missing trace.",
          priority: v.priority || "High",
          effort: String(8 + 4 * (i % 4)),
          start: "2026-09-22",
          due: "2026-11-" + (10 + (i % 18)),
          blocked: i === 1 ? "Yes" : "No",
          dependency: i === 1 ? "Waiting for supplier attestation" : "",
          progress: i % 3 ? "In progress" : "Open",
        });
        if (i === 0) {
          l.revisions = [
            {
              id,
              at: "2026-09-22T12:00:00.000Z",
              scope: l.scope,
              record: {
                ...v,
                committed: "No",
                review: "Pending",
                finding: m.states[1],
                test: "Initial sample lacked an owner trace",
                progress: "Open",
              },
            },
          ];
          Object.assign(v, {
            progress: "Closed",
            verification: "Verified",
            verifier: "Quality reviewer",
            retest: "All eight records traced to an owner.",
            result: "Passed",
            retested: "2026-09-24",
            closure: v.reference + "-R",
            approver: "Review chair",
            due: "2026-09-25",
          });
        }
      }
    }
    l.entries[id] = v;
  });
  return l;
}
export function scoped(p: Project) {
  return stats(p).rows.filter(
    (r) => p.framework !== "pci-dss" || !r.id.startsWith("PCI-"),
  );
}
export function completed(v: Values, now = today()) {
  return v.progress === "Closed" && closureReady(v, now);
}
export function intelligence(p: Project) {
  const f = p.framework,
    m = methods[f],
    l = ledger(p),
    now = referenceDay(p);
  const groups = catalogue(f).groups;
  const rows = scoped(p).map(({ id, group, title }) => {
    const v: Values = { ...l.entries[id] };
    if (f === "soc-2" && l.scope.type !== "Type 2") {
      // Preserve Type 2 workpapers in storage, never project them into a Type 1 report.
      for (const key of [
        "through",
        "operation",
        "population",
        "sample",
        "sampling",
        "exceptions",
      ])
        delete v[key];
    }
    const state = classify(f, l.scope, id, v, now);
    const tested = !inactive.includes(state);
    const gap =
      tested &&
      (f === "nist-csf-2"
        ? m.states.indexOf(state) > m.states.indexOf(v.target)
        : state !== m.states[0]);
    const open =
      gap ||
      state === "Not Tested" ||
      (filled(v.action) && (!tested || !completed(v, now)));
    const support = evidenceLevel(v, tested);
    return { id, group, title, v, state, tested, open, gap, support };
  });
  const indexed = catalogue(f).items.filter(
    (r) => !r.withdrawn && (f !== "pci-dss" || !r.id.startsWith("PCI-")),
  ).length;
  const metrics = totals(rows);
  const actions = rows
    .filter((r) => r.open || r.v.action)
    .sort(
      (a, b) =>
        Number(b.open) - Number(a.open) ||
        ["Critical", "High", "Routine", ""].indexOf(a.v.priority || "") -
          ["Critical", "High", "Routine", ""].indexOf(b.v.priority || "") ||
        (a.v.due || "~").localeCompare(b.v.due || "~"),
    );
  const open = actions.filter((x) => x.open).length;
  const distribution = Object.fromEntries(
    [...new Set([...m.states, ...inactive])].map((state) => [
      state,
      rows.filter((x) => x.state === state).length,
    ]),
  );
  const recommendation = open
    ? m.correction
    : metrics.assessed < metrics.total - metrics.excluded - metrics.na
      ? "Resolve scope, missing tests and evidence review before drawing conclusions."
      : "Recheck the scope and evidence with an independent reviewer.";
  const scope = m.scope
    .filter(([k]) => k !== "end" || l.scope.type === "Type 2")
    .map(([key, label]) => label + " · " + (l.scope[key] || "Unspecified"));
  if (f === "nist-800-53")
    scope.push(
      "Baseline · " +
        p.scope.baseline +
        " · " +
        p.scope.added.length +
        " additions" +
        (p.scope.privacy ? " + privacy" : ""),
    );
  if (f === "soc-2")
    scope.push("Common criteria " + p.trustCategories.join(" · "));
  const heading =
    (p.caseDate
      ? "Fictional case · simulated review as of " + p.caseDate + " · "
      : p.demo
        ? "Fictional case · "
        : "Personal workspace · ") + editions[f].edition;
  const summary = [
    heading,
    m.title,
    !metrics.applicable
      ? "Testing coverage unavailable · " + metrics.total + " in scope"
      : metrics.assessed +
        " assessed / " +
        metrics.applicable +
        " applicable of " +
        metrics.total +
        " in scope",
    metrics.reviewed +
      " reviewed · " +
      metrics.verified +
      " second reviews · " +
      open +
      " open actions",
    recommendation,
  ];
  return {
    f,
    m,
    l,
    groups,
    rows,
    metrics,
    open,
    actions,
    distribution,
    indexed,
    evidence: rows.filter((r) => filled(r.v.reference)),
    supported: rows.filter((r) => r.support === "Recorded evidence support")
      .length,
    mappings: p.mappings ?? [],
    staleMapping: (m: NonNullable<Project["mappings"]>[number]) => {
      const source = rows.find((r) => r.id === m.origin);
      return (
        !source?.tested ||
        source.support !== "Recorded evidence support" ||
        m.evidence !== source.v.reference ||
        m.sourceEdition !== editions[f].edition ||
        m.targetEdition !== editions[m.target].edition ||
        m.date < source.v.reviewed ||
        m.date > now ||
        m.sourceBaseline !== (l.baseline ?? 0) ||
        m.sourceRevision !==
          (l.revisions ?? []).filter((r) => r.id === m.origin).length
      );
    },
    identity: p.identity,
    recommendation,
    scope,
    heading,
    summary,
    at: p.caseDate ? p.caseDate + "T16:00:00.000Z" : new Date().toISOString(),
  };
}
export type Report = ReturnType<typeof intelligence>;
export function management(p: Project) {
  const d = intelligence(p);
  return {
    date: d.at,
    project: p.name,
    framework: d.heading,
    method: d.m.instruction,
    scope: d.scope,
    counts: d.metrics,
    indexed: d.indexed,
    distribution: d.distribution,
    limitations: limitNotice,
    recommendation: d.recommendation,
    risks: p.risks.map(
      ({ id, owner, status, residualImpact, residualLikelihood }) => ({
        id,
        owner,
        status,
        residualImpact,
        residualLikelihood,
      }),
    ),
    findings: d.rows.map(({ id, state, v }) => ({
      id,
      state,
      review:
        !inactive.includes(state) || state === "Not Applicable"
          ? v.review
          : "Unconfirmed",
      action: v.action,
      owner: v.owner,
      due: v.due,
    })),
    decisions: p.governance?.decisions ?? [],
  };
}

export function pairedProfiles(data: Report) {
  const { groups, m, rows } = data;
  return groups.map((g) => {
    const a = rows.filter((r) => r.group === g.id && r.tested);
    return {
      ...g,
      n: a.length,
      current: a.filter((x) => x.state === m.states[0]).length,
      target: a.filter((x) => x.v.target === m.states[0]).length,
      gaps: a.length ? a.filter((x) => x.gap).length : null,
    };
  });
}
