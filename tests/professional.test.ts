import { test } from "node:test";
import assert from "node:assert/strict";
import {
  checkpoint,
  assurance,
  professional,
  scenario,
  defaults,
  evaluate,
  gate,
  type Proof,
} from "../src/academic/pro/engine.ts";
import { incidents, outcome } from "../src/experiences/industry.ts";
import { newTask } from "../src/academic/studio/model.ts";
const date = "2026-12-21";
test("Every crisis prefix replays without mutating previous decisions", () => {
  let count = 0;
  function visit(i: number, path: number[]) {
    const original = [...path],
      x = checkpoint(i, path);
    assert.equal(x.backlog, outcome(i, path).backlog);
    assert.equal(x.remaining + x.minutes, x.model.limit);
    assert.deepEqual(x, checkpoint(i, original));
    assert.equal(x.graph.nodes.length, 6);
    if (path.length === 3) {
      count++;
      assert.equal(x.actions.length, 0);
    } else for (let n = 0; n < 3; n++) visit(i, [...path, n]);
    assert.deepEqual(path, original);
  }
  incidents.forEach((_, i) => visit(i, []));
  assert.equal(count, 216);
  assert.throws(() => checkpoint(-1, []));
  assert.throws(() => checkpoint(0, [1, 2, 3]));
  assert.throws(() => checkpoint(0, [1, 1, 1, 1]));
});
test("Cutoff projections use source rates and do not advance time", () => {
  const x = checkpoint(0, []);
  assert.deepEqual([x.remaining, x.backlog, x.model.rate], [45, 0, 120]);
  assert.deepEqual(
    [0, 1, 2].map((i) => checkpoint(0, [i]).backlog),
    [2040, 336, 936],
  );
  assert.equal(checkpoint(0, [0]).remaining, 28);
  assert.equal(x.minutes, 0);
});
test("Only an online gateway with both correct rules succeeds", () => {
  for (const a of [true, false])
    for (const b of [true, false])
      for (const on of [true, false]) {
        const results = evaluate(a, b, on);
        assert.equal(
          results.every((r) => r.pass),
          a && !b && on,
        );
        for (const r of results)
          if (r.actual !== "Allow") assert.equal(r.reached, false);
      }
});
const record: Proof = {
  control: "GV.OC-01",
  claim: "Scope",
  author: "Owner",
  reviewer: "Reviewer",
  result: "Supported",
  source: "Minutes",
  extract: "Signed scope",
  match: "Signed",
  procedure: "Read",
  observed: "Accepted",
  date,
  expiry: "2027-02-01",
  binding: "scope",
};
test("Unverified, conflicting, stale and changed-scope records fail closed", () => {
  const check = (rows: Proof[], d = date, b = "scope") =>
    assurance(rows, record.control, d, b);
  assert.equal(check([]), "Missing");
  assert.equal(check([record]), "Supported");
  assert.equal(check([record], "2027-02-02"), "Expired");
  assert.equal(check([record], date, "other"), "Review due");
  assert.equal(check([record, { ...record, result: "Pending" }]), "Pending");
  assert.equal(
    check([record, { ...record, result: "Contradicted", source: "Memo" }]),
    "Conflict",
  );
  for (const v of [
    { reviewer: "owner" },
    { match: "unrelated" },
    { expiry: "2024-02-31" },
  ])
    assert(
      !professional.safeParse({ ...defaults, proofs: [{ ...record, ...v }] })
        .success,
    );
});
test("Human approval requires test, independent reviewer, supported proof and future retest", () => {
  const r = {
    proof: "GV.OC-01",
    snapshot: "scope",
    change: "Applied",
    criteria: "Observed",
    observed: "Met",
    exception: "",
    pass: true,
    review: "2027-01-01",
    approver: "Reviewer",
  };
  assert.equal(gate(r, "Owner", true, date), "Accepted");
  for (const v of [
    { pass: false },
    { observed: "" },
    { exception: "Disputed" },
    { review: date },
    { approver: "owner" },
    { change: "" },
    { criteria: "" },
  ])
    assert.notEqual(gate({ ...r, ...v }, "Owner", true, date), "Accepted");
  assert.equal(gate(r, "Owner", false, date), "Test");
});
test("Resource levelling, budget, missing owners, critical dependencies and deadlines", () => {
  const a = { ...newTask(), owner: "A", resourceId: "one" },
    b = { ...a, id: "B" },
    c = { ...a, id: "C", resourceId: "two" };
  const team = ["one", "two"].map((id) => ({
    id,
    name: id,
    rate: 10,
    hoursPerDay: 8,
  }));
  const run = (tasks = [a, b, c], s = defaults.settings) =>
    scenario(tasks, date, team, s);
  const x = run();
  assert.equal(x.finish, "2026-12-22");
  assert.equal(x.cost, 240);
  assert.equal(x.rows[1].resourceDelay, 1);
  assert.equal(x.rows[2].start, date);
  assert(!x.blocks.length);
  assert.equal(
    run(undefined, { ...defaults.settings, hours: 4 }).finish,
    "2026-12-24",
  );
  for (const v of [{ deadline: date }, { budget: 239 }])
    assert(run(undefined, { ...defaults.settings, ...v }).blocks.length);
  assert(run([{ ...a, owner: "Unassigned" }]).blocks.length);
  assert.throws(() => run([{ ...a, dependencies: [a.id] }]));
  assert.throws(() => run([{ ...a, dependencies: ["missing"] }]));
  assert.equal(run([a, { ...c, dependencies: [a.id] }]).criticalPath.length, 2);
});

test("A new version supersedes only the same claim and source within an outcome", () => {
  const adverse: Proof = { ...record, result: "Contradicted" };
  const assess = (...rows: Proof[]) => assurance(rows, record.control, date, "scope");
  assert.equal(assess(adverse, record), "Supported");
  assert.equal(assess(record, adverse), "Contradicted");
  assert.equal(assess(adverse, { ...record, claim: "Personnel" }), "Conflict");
  assert.equal(assess(record, { ...adverse, control: "GV.OC-02" }), "Supported");
  assert.equal(assess(record, { ...record, date: "2027-01-01" }), "Review due");
  assert.equal(assess(record, { ...record, result: "Insufficient" }), "Insufficient");
});

test("Versioned project rejects out-of-range inputs and training cannot confer support", () => {
  const local = professional.parse({
    ...defaults,
    training: [{ control: record.control, log: "Simulated pass", date }],
  });
  assert.equal(assurance(local.proofs, record.control, date, "scope"), "Missing");
  for (const change of [
    { version: 2 },
    { threshold: 26 },
    { records: { task: { pass: true } } },
    { settings: { ...local.settings, hours: 0 } },
    { settings: { ...local.settings, budget: -1 } },
    { settings: { ...local.settings, deadline: "2027-02-29" } },
  ]) assert.equal(professional.safeParse({ ...local, ...change }).success, false);
});

test("Capacity, ownership, date, dependencies and budget change the approval signature", () => {
  const a = { ...newTask(), id: "first", owner: "A", resourceId: "team" };
  const b = { ...a, id: "second" };
  const teams = [{ id: "team", name: "Analysts", hoursPerDay: 8, rate: 10 }];
  const run = (tasks = [a, b], setting = defaults.settings, start = date) =>
    scenario(tasks, start, teams, setting);
  const original = run();
  for (const edited of [
    run([a, { ...b, owner: "B" }]),
    run([a, { ...b, dependencies: [a.id] }]),
    run(undefined, { ...defaults.settings, hours: 6 }),
    run(undefined, { ...defaults.settings, budget: 180 }),
    run(undefined, undefined, "2026-12-22"),
  ]) assert.notEqual(edited.signature, original.signature);
  assert.equal(run().signature, original.signature);
  assert.throws(() => run([{ ...a, dependencies: [b.id] }, { ...b, dependencies: [a.id] }]));
});
