import { z } from "../studio/schema.ts";
import type { Framework } from "../console/editions.ts";
const text = z.string().max(240);
const dates = { start: z.iso.date(), end: z.iso.date() };
const task = z.strictObject({
  id: text.min(1),
  title: text.min(1),
  packageId: text.min(1).optional(),
  priority: z.enum(["Routine", "High", "Critical"]).optional(),
  acceptance: text.optional(),
  reference: text.optional(),
  category: z.enum(["Task", "Decision", "Test", "Review"]).optional(),
  owner: text,
  consult: text,
  deliverable: text,
  notes: text,
  ...dates,
  estimate: z.number().min(0).max(10000),
  actual: z.number().min(0).max(10000),
  percent: z.number().int().min(0).max(100),
  blocked: z.boolean(),
  milestone: z.boolean(),
  after: text,
  finished: z.union([z.literal(""), z.iso.date()]),
});
export type Package = z.infer<typeof task>;
export const day = (s: string) => Date.parse(s) / 86400000;
export const shift = (s: string, n: number) =>
  new Date((day(s) + n) * 86400000).toISOString().slice(0, 10);
export function scheduleError(rows: Package[]) {
  const byId = new Map(rows.map((t) => [t.id, t]));
  if (rows.length !== byId.size) return "Repeated task identifier.";
  for (const t of rows) {
    if (
      !task.safeParse(t).success ||
      !t.title.trim() ||
      t.start < "1900-01-01" ||
      t.end > "2200-12-31" ||
      t.start > t.end ||
      day(t.end) - day(t.start) > 730
    )
      return "Check task, dates (up to two years), effort and progress.";
    if (t.milestone && (t.start !== t.end || t.estimate || t.actual))
      return "A milestone has one date and zero hours.";
    if (
      (t.percent === 100) !== !!t.finished ||
      (t.finished && (t.blocked || t.finished < t.start))
    )
      return "Completion requires an actual finish and no blocker.";
    if (t.packageId) {
      const parent = byId.get(t.packageId);
      if (!parent || parent.packageId || parent.id === t.id)
        return "Reassign child tickets to an active, top-level work package first.";
    }
    const seen = new Set([t.id]);
    let cursor = t;
    while (cursor.after) {
      if (seen.has(cursor.after)) return "Circular dependency.";
      const prev = byId.get(cursor.after);
      if (!prev) return "Remove dependent links first.";
      if (
        prev.end >= cursor.start ||
        (cursor.percent > 0 &&
          (!prev.finished || prev.finished >= cursor.start))
      )
        return "Finish the predecessor before the successor starts.";
      seen.add(cursor.after);
      cursor = prev;
    }
  }
  return "";
}
export const engagement = z
  .strictObject({
    version: z.literal(1),
    objective: text,
    sponsor: text,
    lead: text,
    constraints: text,
    capacity: z
      .array(z.strictObject({ owner: text, hours: z.number().min(0).max(168) }))
      .max(100),
    tasks: z.array(task).max(150),
    archived: z.array(task).max(150).optional(),
    changes: z
      .array(
        z.strictObject({
          at: z.iso.datetime(),
          prior: task,
          kind: z.enum(["Archive", "Edit", "Restore", "Create", "Move"]),
        }),
      )
      .max(1500)
      .optional(),
    baseline: z.array(task).max(150),
    revision: z.number().int().nonnegative(),
  })
  .refine(
    (p) =>
      !scheduleError(p.tasks) &&
      new Set([...p.tasks, ...(p.archived || [])].map((t) => t.id)).size ===
        p.tasks.length + (p.archived?.length || 0) &&
      !scheduleError(p.baseline) &&
      new Set(p.capacity.map((c) => c.owner)).size === p.capacity.length,
  );
export type Engagement = z.infer<typeof engagement>;
export const asset = z.strictObject({
  id: text,
  name: text,
  service: text,
  owner: text,
  location: text,
  dependency: text,
  reason: text,
  evidence: text,
  scope: z.enum(["In scope", "Out of scope", "To confirm"]),
  criticality: z.enum(["High", "Medium", "Low", "Unrated"]),
});
export type Asset = z.infer<typeof asset>;
export const templates: Record<Framework, string[]> = {
  "nist-csf-2": [
    "Set Profile boundaries",
    "Sample outcomes",
    "Compare Profiles and Tiers",
    "Prioritise capability gaps",
  ],
  "iso-27001": [
    "Define ISMS boundary",
    "Inspect risk treatment",
    "Reconcile SoA",
    "Review audit findings",
  ],
  "pci-dss": [
    "Trace card data",
    "Confirm CDE applicability",
    "Test payment requirements",
    "Review exceptions",
  ],
  "nist-800-53": [
    "Map system boundary",
    "Tailor the baseline",
    "Test selected objectives",
    "Review POA&M",
  ],
  dora: [
    "Map critical functions",
    "Trace ICT providers",
    "Review incidents and exercises",
    "Challenge fallback arrangements",
  ],
  gdpr: [
    "Inventory processing",
    "Determine controller roles",
    "Review rights and safeguards",
    "Evaluate privacy risks",
  ],
  "eu-ai-act": [
    "Inventory intended uses",
    "Examine roles and classification",
    "Review oversight",
    "Check applicable obligations",
  ],
  "nist-ai-rmf": [
    "Govern accountability",
    "Map AI harms",
    "Measure against thresholds",
    "Manage residual risk",
  ],
  "iso-22301": [
    "Scope critical activities",
    "Review business impacts",
    "Observe recovery exercise",
    "Compare RTO and RPO",
  ],
  itgc: [
    "Map reporting systems",
    "Inspect control design",
    "Sample operating evidence",
    "Evaluate exceptions",
  ],
  "soc-2": [
    "Describe the service",
    "Select applicable criteria",
    "Inspect period evidence",
    "Review readiness exceptions",
  ],
};
export function template(
  f: Framework,
  start: string,
  done = false,
): Engagement {
  const capacity = [
    "Engagement lead",
    "Assessor",
    "Service owner",
    "Reviewer",
  ].map((owner, i) => ({ owner, hours: [40, 40, 24, 16][i] }));
  const tasks = ["Approve charter", ...templates[f], "Executive briefing"].map(
    (title, i) => {
      const date = shift(start, i * 7),
        milestone = i === 5,
        estimate = [12, 24, 20, 32, 16, 0][i],
        end = shift(date, milestone ? 0 : 4);
      return {
        id: "P" + (i + 1),
        title,
        start: date,
        end,
        owner: capacity[[0, 1, 2, 1, 3, 0][i]].owner,
        consult: "Programme sponsor",
        deliverable: [
          "Signed engagement charter",
          templates[f][0] + " · inventory",
          templates[f][1] + " · workpaper",
          templates[f][2] + " · evidence register",
          templates[f][3] + " · exception log",
          "Management decision record",
        ][i],
        priority: i === 3 ? ("Critical" as const) : ("High" as const),
        category:
          i === 0 || milestone
            ? ("Decision" as const)
            : i === 3
              ? ("Test" as const)
              : ("Review" as const),
        reference: f + " / " + (i + 1),
        acceptance: [
          "Sponsor approves scope, exclusions and capacity.",
          "Owner signs off the documented boundary.",
          "Trace selected records to sources and explain omissions.",
          "Reviewer reproduces the test from the recorded procedure.",
          "Assign each unresolved issue an owner and review date.",
          "Record the decision, authority and next review.",
        ][i],
        notes: "",
        estimate,
        actual: 0,
        percent: 0,
        after: i ? "P" + i : "",
        blocked: false,
        milestone,
        finished: "",
      };
    },
  );
  return {
    version: 1,
    objective: "",
    lead: "",
    sponsor: "",
    constraints: "",
    capacity,
    tasks: done
      ? tasks.map((t, i) => ({
          ...t,
          actual: [11, 25, 18, 34, 16, 0][i],
          percent: 100,
          finished: t.end,
        }))
      : tasks,
    baseline: tasks,
    revision: 1,
  };
}
export function workload(p: Engagement, start: string) {
  const owners = new Set([
    ...p.capacity.map((c) => c.owner),
    ...p.tasks.map((t) => t.owner),
  ]);
  return [...owners].map((owner) => {
    const tasks = p.tasks.filter((t) => t.owner === owner);
    const allocate = (field: "estimate" | "actual") =>
      tasks.reduce(
        (n, t) =>
          n +
          (t[field] *
            Math.max(
              0,
              Math.min(day(start) + 6, day(t.end)) -
                Math.max(day(start), day(t.start)) +
                1,
            )) /
            (day(t.end) - day(t.start) + 1),
        0,
      );
    return {
      owner,
      planned: allocate("estimate"),
      actual: allocate("actual"),
      hours: p.capacity.find((c) => c.owner === owner)?.hours ?? 0,
    };
  });
}
export function csv(rows: (string | number)[][]) {
  return rows
    .map((r) =>
      r
        .map(
          (v) =>
            '"' +
            (/^[\s\u0000-\u001f]*[=+@-]/.test(String(v)) ? "'" : "") +
            String(v).replace(/"/g, '""') +
            '"',
        )
        .join(","),
    )
    .join("\r\n");
}
