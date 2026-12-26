import assert from "node:assert/strict";
import test from "node:test";
import {
  component,
  port,
  portsIn,
  routedEdge,
  inspect,
  evaluate,
  seed,
  graph,
  kinds,
} from "../src/astra/model.ts";
test("Input contracts protect action, release, and terminal ports", () => {
  for (const k of kinds) {
    const from = component(k, 0);
    assert.equal(port(from, from), undefined);
    assert.equal(port(from, component("Person", 1)), undefined);
    assert.equal(
      port(from, component("Tool gateway", 1)),
      k === "Approval" ? "Action" : undefined,
    );
    assert.equal(
      port(from, component("External API", 1)),
      k === "Policy" ? "Release" : undefined,
    );
    assert.equal(port(component("Monitoring", 1), from), undefined);
    assert.equal(
      port(from, component("Monitoring", 1)),
      k === "Monitoring" ? undefined : "Event",
    );
  }
  const agent = component("Agent", 1),
    tool = component("Tool gateway", 2);
  assert.throws(() => routedEdge(agent, tool));
  assert.equal(routedEdge(component("Approval", 3), tool).authority, "Write");
  assert.equal(routedEdge(agent, component("Agent", 3)).authority, "Delegate");
  for (let i = 0; i < 5; i++)
    assert.ok(portsIn(seed(i)).every((v) => v.port !== "Incompatible"));
});
test("A legacy route remains readable and requires repair before passing", () => {
  const g = seed(0);
  g.edges.push({ ...g.edges[0], from: g.nodes[0].id, to: g.nodes[3].id });
  const old = graph.parse(g);
  const report = inspect(
    old,
    0,
    "Review the synthetic service with the operator",
    0,
  );
  assert.equal(report.passed, false);
  assert.equal(report.flowRegister.at(-1)?.port, "Incompatible");
  assert.ok(report.risks.some((r) => r.treatment.includes("Incompatible")));
});
test("Evidence and unresolved uncertainty travel with a simulated decision", () => {
  const c = {
    checks: Array(10).fill(true),
    coverage: 95,
    decision: "Defer" as const,
    mode: "Restricted" as const,
    reason:
      "Withhold until the committee independently reviews all missing observations.",
  };
  const r = evaluate(c, 4, 2);
  assert.ok(r.passed);
  assert.equal(r.evidenceCatalogue.length, 4);
  assert.ok(r.openRisks.some((v) => v.record === "Untested conditions"));
  assert.match(r.trace[1], /held/);
  assert.equal(
    r.alternatives.find((a) => a.decision === "Defer")?.outcome,
    "Preserve the hold and retest.",
  );
  const incident = evaluate({ ...c, mode: "Paused" }, 3, 2);
  assert.ok(incident.passed);
  assert.ok(incident.openRisks.some((v) => v.record === "Drift alert"));
  const pilot = evaluate(
    { ...c, coverage: 100, decision: "Limited pilot" },
    4,
    2,
  );
  assert.ok(pilot.passed);
  assert.equal(pilot.openRisks.length, 0);
  assert.match(pilot.trace[1], /eligible/);
  c.checks[5] = false;
  const noReviewer = evaluate({ ...c, decision: "Limited pilot" }, 4, 2);
  assert.equal(noReviewer.passed, false);
  assert.equal(noReviewer.evidenceCatalogue[2].met, false);
  assert.match(noReviewer.alternatives[0].outcome, /missing checks/);
});
