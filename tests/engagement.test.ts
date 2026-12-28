import test from "node:test";
import assert from "node:assert/strict";
import {
  csv,
  engagement,
  template,
  workload,
} from "../src/academic/pro/engagement.ts";
import { frameworkIds } from "../src/academic/console/editions.ts";
test("Eleven distinct, ordered assessment templates with reproducible baselines", () => {
  const plans = frameworkIds.map((f) => template(f, "2026-08-24", true));
  assert.equal(new Set(plans.map((p) => p.tasks[2].title)).size, 11);
  for (const p of plans) {
    assert.deepEqual(engagement.parse(JSON.parse(JSON.stringify(p))), p);
    for (const patch of [
      { after: "P2" },
      { start: "2026-02-30" },
      { percent: 55 },
      { blocked: true },
      { end: "2026-09-30" },
      { after: "missing" },
      { milestone: true },
    ])
      assert.equal(
        engagement.safeParse({
          ...p,
          tasks: [{ ...p.tasks[0], ...patch }, ...p.tasks.slice(1)],
        }).success,
        false,
      );
  }
});
test("Weekly capacity uses hours per role and apportions across periods", () => {
  const p = template("itgc", "2026-09-01");
  p.tasks = p.tasks.slice(0, 4).map((t, i) => ({
    ...t,
    start: p.tasks[0].start,
    end: "2026-09-07",
    owner: p.capacity[i].owner,
    estimate: [24, 32, 20, 12][i],
    after: "",
  }));
  const w = workload(p, "2026-09-01");
  assert.equal(
    w.reduce((n, r) => n + r.planned, 0),
    88,
  );
  assert.equal(
    w.reduce((n, r) => n + r.hours, 0),
    120,
  );
  assert.equal(workload(p, "2026-09-08")[1].planned, 0);
  assert.equal(workload(p, "2026-09-07")[0].planned, 24 / 7);
});
test("Quoted CSV treats all spreadsheet formula prefixes as text", () => {
  for (const prefix of ["=", "-", "+", "@", "\t=", "\n +"])
    assert.ok(csv([[prefix + 'cmd"']]).startsWith("\"'"));
});

import { blankRisk, exposureSnapshot } from "../src/academic/workspace/risk.ts";
test("Snapshots preserve residual thresholds and exclude accepted and closed items from open exposure", () => {
  const rows = ["Accepted", "Closed", "Open", "In progress"].map((status) => ({
    ...blankRisk(),
    status,
    residualLikelihood: 3,
    residualImpact: 4,
  }));
  const before = exposureSnapshot(rows, 12);
  rows[2].status = "Closed";
  assert.deepEqual(before, {
    open: 2,
    escalated: 2,
    accepted: 1,
    closed: 1,
    threshold: 12,
  });
  assert.deepEqual(exposureSnapshot(rows, 13), {
    open: 1,
    escalated: 0,
    accepted: 1,
    closed: 2,
    threshold: 13,
  });
});

test("Package membership cannot dangle, form cycles, or double-count hours", () => {
  const plan = template("dora", "2026-08-24");
  const [parent, child] = plan.tasks;
  child.packageId = parent.id;
  assert.ok(engagement.safeParse(plan).success);
  const sum = () =>
    workload(plan, "2026-08-31").reduce((n, w) => n + w.planned, 0);
  assert.equal(sum(), child.estimate);
  parent.packageId = child.id;
  assert.equal(engagement.safeParse(plan).success, false);
  delete parent.packageId;
  child.packageId = child.id;
  assert.equal(engagement.safeParse(plan).success, false);
  child.packageId = "missing";
  assert.equal(engagement.safeParse(plan).success, false);
});
