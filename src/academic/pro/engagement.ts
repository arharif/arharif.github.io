import { implementation } from "./implementation.ts";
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
  const phases = implementation[f];
  const tasks: Package[] = phases.map(([title, deliverable, acceptance, estimate], i) => {
    const milestone = estimate === 0;
    const offset = i < 2 ? i * 7 : 14 + (i-2)*4;
    const date = shift(start, offset);
    const end = shift(date, milestone ? 0 : Math.min(3,Math.ceil(estimate/8)-1));
    const implementer = i === 0 || milestone ? 0 : i === phases.length-2 ? 3 : i%2 ? 1 : 2;
    return {
      id: "P"+(i+1), title, deliverable, acceptance, estimate, start:date, end,
      owner: capacity[implementer].owner,
      consult: i===0 || milestone ? "Programme sponsor" : "Engagement lead",
      priority: i === phases.length-2 ? "Critical" : i === 1 ? "Routine" : "High",
      category: i===0 || milestone ? "Decision" : i===phases.length-2 ? "Test" : "Task",
      notes:"", actual:0, percent:0, after:i ? "P"+i : "", blocked:false, milestone, finished:""
    };
  });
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
          actual: t.milestone ? 0 : t.estimate + (i % 3) - 1,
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
      known: !!owner && p.capacity.some((c) => c.owner === owner),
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
