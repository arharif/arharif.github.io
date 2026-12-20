import { z } from "../studio/schema.ts";
import { isoDate, type Task } from "../studio/model.ts";
import { schedule } from "../studio/engines.ts";
import { options, outcome, incidents } from "../../experiences/industry.ts";
import { topology } from "../hybrid/topology.ts";

const note = z.string().trim().min(1).max(3000),
  text = z.string().max(3000);
const proof = z
  .object({
    control: note,
    claim: note,
    source: note,
    author: note,
    extract: note,
    match: note,
    procedure: note,
    observed: note,
    reviewer: note,
    date: isoDate,
    expiry: isoDate,
    result: z.enum(["Pending", "Supported", "Insufficient", "Contradicted"]),
    binding: z.string().max(30000),
  })
  .refine(
    (e) =>
      e.extract.includes(e.match) &&
      e.expiry >= e.date &&
      (e.result !== "Supported" ||
        e.reviewer.toLowerCase() !== e.author.toLowerCase()),
  );
const execution = z.object({
  criteria: text,
  change: text,
  observed: text,
  exception: text,
  pass: z.boolean(),
  proof: text,
  approver: text,
  review: z.union([isoDate, z.literal("")]),
  snapshot: z.string().max(100000),
});
const settings = z.object({
  hours: z.number().int().min(1).max(16),
  budget: z.number().min(0).max(1e10),
  deadline: z.union([isoDate, z.literal("")]),
  priority: z.boolean(),
});
export const professional = z.object({
  version: z.literal(1),
  service: text,
  assets: text,
  dependencies: text,
  owner: text,
  proofs: z.array(proof).max(400),
  records: z.record(z.string(), execution),
  settings,
  baseline: z
    .object({
      signature: z.string().max(1000000),
      by: note,
      date: isoDate,
      finish: isoDate,
      cost: z.number(),
      rows: z
        .array(z.object({ id: text, start: isoDate, end: isoDate }))
        .max(500),
    })
    .optional(),
  training: z
    .array(z.object({ control: note, log: note, date: isoDate }))
    .max(300),
  threshold: z.number().int().min(5).max(25),
});
export type Pro = z.infer<typeof professional>;
export type Proof = z.infer<typeof proof>;
export type RecordOfWork = z.infer<typeof execution>;
export const defaults: Pro = {
  version: 1,
  service: "",
  assets: "",
  dependencies: "",
  owner: "",
  proofs: [],
  records: {},
  training: [],
  threshold: 10,
  settings: { hours: 8, budget: 100000, deadline: "", priority: true },
};
export function assurance(
  proofs: Proof[],
  id: string,
  date: string,
  binding: string,
) {
  const all = proofs.filter((e) => e.control === id);
  const current = all.filter(
    (e, i) =>
      !all
        .slice(i + 1)
        .some((n) => n.source === e.source && n.claim === e.claim),
  );
  if (!current.length) return "Missing";
  const live = current.filter(
    (e) => e.expiry >= date && e.date <= date && e.binding === binding,
  );
  if (live.some((e) => e.result === "Contradicted"))
    return live.some((e) => e.result === "Supported")
      ? "Conflict"
      : "Contradicted";
  if (live.length < current.length)
    return current.some((e) => e.expiry < date) ? "Expired" : "Review due";
  if (live.some((e) => e.result === "Insufficient")) return "Insufficient";
  return live.every((e) => e.result === "Supported") ? "Supported" : "Pending";
}
export function scenario(
  tasks: Task[],
  start: string,
  resources: { id: string; name: string; hoursPerDay: number; rate: number }[],
  s: Pro["settings"],
  issue = "",
) {
  const rank = { High: 0, Medium: 1, Low: 2 };
  const order = s.priority
    ? [...tasks].sort(
        (a, b) => rank[a.priority || "Medium"] - rank[b.priority || "Medium"],
      )
    : tasks;
  const team = resources.map((r) => ({ ...r, hoursPerDay: s.hours }));
  const result = schedule(order, team, start, {
    weekdays: [1, 2, 3, 4, 5],
    holidays: [],
  });
  const blocks = [
    issue,
    !tasks.length ? "No work packages" : "",
    result.cost > s.budget ? "Over budget" : "",
    s.deadline && result.finish > s.deadline ? "Beyond delivery deadline" : "",
    ...tasks
      .filter(
        (t) => !t.owner.trim() || t.owner.trim().toLowerCase() === "unassigned",
      )
      .map((t) => "Assign owner · " + t.title),
    ...result.rows
      .filter((r) => r.late)
      .map((r) => "Missed deadline · " + r.task.title),
  ].filter(Boolean);
  const signature = JSON.stringify([
    start,
    team,
    s,
    order.map((t) => [
      t.id,
      t.title,
      t.sourceIds,
      t.dependencies,
      t.effort,
      t.duration,
      t.owner,
      t.resourceId,
      t.milestone,
      t.priority,
      t.requestedStart,
      t.deadline,
    ]),
  ]);
  if (signature.length > 1000000)
    blocks.push("Split this plan before approval");
  return { ...result, blocks, signature, team };
}
export function gate(
  r: RecordOfWork,
  owner: string,
  supported: boolean,
  today: string,
) {
  if (!r.criteria.trim()) return "Prepare";
  if (!r.change.trim()) return "Implement";
  if (!r.pass || !r.observed.trim() || !supported || r.exception.trim())
    return "Test";
  if (
    !r.review ||
    r.review <= today ||
    !r.approver.trim() ||
    r.approver.trim().toLowerCase() === owner.trim().toLowerCase()
  )
    return "Approve";
  return "Accepted";
}
export function evaluate(employee: boolean, guest: boolean, online: boolean) {
  return [employee, guest].map((rule, i) => {
    const reached = online && rule;
    return {
      client: i ? "Guest" : "Employee",
      expected: i ? "Deny" : "Allow",
      actual: !online ? "Offline" : rule ? "Allow" : "Deny",
      reached,
      pass: online && rule === (i === 0),
    };
  });
}
export function checkpoint(id: number, path: number[]) {
  if (
    !Number.isInteger(id) ||
    !incidents[id] ||
    path.length > 3 ||
    path.some((n) => !Number.isInteger(n) || n < 0 || n > 2)
  )
    throw Error("Invalid checkpoint");
  const [sector, fault, , context, , , event] = incidents[id];
  const result = outcome(id, path),
    restored = path[2] === 0,
    hold = (sector === 2 && !restored) || path[2] === 2;
  const alternate =
    !hold && !restored && ((path.length < 3 && path[0] === 2) || path[2] === 1);
  const flow = hold
    ? 0
    : restored
      ? 100
      : path[2] === 1
        ? 35
        : ([0, 60, 35][path[0]] ?? 0);
  const inject = [
    context,
    path[0] === 0
      ? "Containment is holding. Management asks how long the interruption can last."
      : event,
    (path[1] === 0
      ? "The incident lead requests release criteria. "
      : "The board has no formal decision log yet. ") + result.model.caution,
    restored
      ? "Recovery authorised subject to verification."
      : hold
        ? "Service remains on hold."
        : "Limited service only. Confirm full recovery separately.",
  ][path.length];
  return {
    ...result,
    inject,
    flow,
    graph: topology({ sector, fault, flow, alternate, restored, hold }),
    actions: options(id, path),
    remaining: result.model.limit - result.minutes,
  };
}
