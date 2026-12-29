import { exposureSnapshot } from "../workspace/risk.ts";
import { demoProject, parseProject } from "../console/project";
import { cases } from "../console/catalogue";
import { frameworkIds, type Framework } from "../console/editions";
import { defaults } from "./engine";
import { template } from "./engagement";
import { exercise, intelligence } from "./intelligence";
export function completedCase(f: Framework) {
  const p = demoProject(f),
    scenario = cases[f];
  if(f==="itgc")p.name="Harbourline Lending";
  p.caseDate = "2026-09-30";
  p.start = "2026-08-24";
  p.tasks = [];
  p.automaticEstimates = {};
  p.planIssue = "";
  p.identity = {
    framework: f,
    demo: true,
    created: p.start + "T08:00:00.000Z",
    id:
      "10000004-0000-4000-8000-" +
      String(frameworkIds.indexOf(f) + 1).padStart(12, "0"),
  };
  if (f === "nist-800-53")
    p.scope = {
      ...p.scope,
      baseline: "NONE",
      added: Object.keys(p.assessments),
      decision:
        "Selected system objectives only. The remaining index is outside this workshop.",
    };
  if (f === "nist-csf-2")
    p.scope = {
      ...p.scope,
      tier: "2",
      targetTier: "3",
      decision:
        "Division-wide risk decisions are informed by incidents. Management seeks repeatable supplier oversight.",
    };
  p.engagement = {
    ...template(f, p.start, true),
    objective: "Decide treatment priorities for " + scenario.scope,
    lead: "Reda RIFNS",
    sponsor: "Operations director",
    constraints:
      "One site, eight records per sampled test. Hours include preparation.",
  };
  const fictionalLead = "Reda RIFNS";
  for (const list of [p.engagement.tasks, p.engagement.baseline]) {
    for (const task of list)
      {
      if (task.owner === "Engagement lead") task.owner = fictionalLead;
      if (task.consult === "Engagement lead") task.consult = fictionalLead;
    }
  }
  p.engagement.capacity[0].owner = fictionalLead;
  p.assets = p.flow.slice(0, 3).map((a, i) => ({
    id: a.id,
    name: a.name,
    service: scenario.scope,
    owner: a.owner,
    criticality: i === 0 ? "High" : "Medium",
    dependency: p.flow.find((x) => x.id === a.next[0])?.name || "Internal",
    location: "Primary region",
    reason: "Operational dependency",
    evidence: "MAP-" + a.id,
    scope: "In scope",
  }));
  p.assets.push({
    id: "training",
    name: "Offline training replica",
    owner: "Education lead",
    service: "Staff induction",
    criticality: "Low",
    location: "Test site",
    scope: "Out of scope",
    reason:
      "Separate environment with synthetic records and no production access",
    dependency: "None",
    evidence: "MAP-T",
  });
  p.scopeReview =
    "Service owner reviewed production dependencies and isolation of training records.";
  p.professional = {
    ...defaults,
    owner: scenario.owner,
    service: scenario.scope,
    assets: p.assets
      .slice(0, 3)
      .map((x) => x.name)
      .join(", "),
    dependencies: [
      ...new Set(p.assets.slice(0, 3).map((x) => x.dependency)),
    ].join(", "),
  };
  p.risks = p.risks.map((r, i) => ({
    ...r,
    status: i === 1 ? "Accepted" : i % 2 ? "Open" : "In progress",
    openedDate: "2026-09-10",
    reviewDate: i === 0 ? "2026-09-29" : "2026-10-30",
    businessImpact:
      r.businessImpact || scenario.scope + " · interrupted by " + r.threat,
    owner: r.owner || scenario.owner,
  }));
  const l = (p.findings = exercise(p, true));
  // Use actual selected references in fresh cases. Existing assignments stay intact.
  const references = Object.keys(l.entries);
  for (const list of [p.engagement.tasks, p.engagement.baseline]) {
    list.forEach((t, i) => {
      if (references.length) t.reference = references[i % references.length];
    });
  }
  const d = intelligence(p),
    t = d.metrics,
    lead = d.actions.find((a) => a.open);
  l.decisions = [
    {
      at: "2026-09-28T12:00:00.000Z",
      ask: "Assign a remediation window for " + lead?.id,
      response: "Approved",
      authority: "Operations director",
      alternative: "Defer until the next review",
      rationale: d.m.correction,
      conditions: "Return with retest evidence and review accepted exposure.",
      due: "2026-10-19",
      review: "2026-10-30",
      control: lead?.id || "",
      risk: lead?.v.risk || "",
    },
  ];
  l.history = [
    {
      at: "2026-09-15T16:00:00.000Z",
      baseline: 0,
      total: t.total,
      applicable: t.applicable,
      unknown: t.unknown,
      assessed: 0,
      open: 0,
      exposure: exposureSnapshot(
        p.risks.map((r) => ({ ...r, status: "Open" })),
        defaults.threshold,
      ),
      observations: ["Scope agreed. No tests recorded."],
    },
    {
      at: d.at,
      baseline: 0,
      total: t.total,
      applicable: t.applicable,
      unknown: t.unknown,
      assessed: t.assessed,
      open: d.open,
      exposure: exposureSnapshot(p.risks, defaults.threshold),
      observations: ["Review completed. Open exceptions remain."],
    },
  ];
  if (
    !lead ||
    !t.assessed ||
    t.unknown ||
    t.assessed !== t.applicable ||
    !d.actions.some((a) => !a.open)
  )
    throw Error(
      "Case failed reconciliation: " +
        f +
        " " +
        JSON.stringify(t) +
        " " +
        d.rows
          .filter((r) => r.state === "Draft")
          .slice(0, 2)
          .map((r) => r.id),
    );
  return parseProject(JSON.stringify(p));
}

// Build the baseline afresh. Neither a saved practice edit nor an imported
// backup can change it. The editable project has a separate identity.
export function newPractice(f: Framework) {
  const baseline = completedCase(f);
  return {
    ...baseline,
    caseDate: undefined,
    identity: { ...baseline.identity!, id: crypto.randomUUID() },
  };
}
