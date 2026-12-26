import test from "node:test";
import assert from "node:assert/strict";
import { seed, graph, inspect, evaluate } from "../src/astra/model.ts";
for (let i = 0; i < 5; i++) {
  test("A" + (i + 1) + " boundary checks and strict graph round trip", () => {
    const g = seed(i),
      reason =
        "Block any unsupported permission and refer it to the service owner for review.";
    assert.equal(inspect(g, i, reason, 0).passed, false);
    for (const n of g.nodes) {
      n.policy = true;
      n.logged = true;
      n.scope = i === 0 ? "Read" : "Scoped";
    }
    for (const e of g.edges) {
      e.identity = true;
      e.approval = true;
      e.classification = "Public";
    }
    assert.equal(inspect(g, i, reason, 2).passed, true);
    assert.deepEqual(graph.parse(JSON.parse(JSON.stringify(g))), g);
    assert.equal(graph.safeParse({ ...g, extra: 1 }).success, false);
    assert.equal(
      graph.safeParse({ ...g, edges: [...g.edges, g.edges[0]] }).success,
      false,
    );
    for (const e of g.edges) {
      e.identity = false;
      assert.equal(inspect(g, i, reason, 0).passed, false);
      e.identity = true;
    }
    g.edges.pop();
    assert.equal(inspect(g, i, reason, 0).passed, false);
  });
  test("G" + (i + 1) + " safety overrides and uncertainty", () => {
    const c = {
      checks: Array(10).fill(true),
      mode: "Paused" as const,
      decision: "Defer" as const,
      reason:
        "Review simulated evidence before any release and escalate to the responsible lead.",
      coverage: 95,
    };
    assert.ok(evaluate(c, i, 2).passed);
    assert.equal(
      evaluate({ ...c, decision: "Full release" }, i, 2).passed,
      false,
    );
    assert.equal(evaluate({ ...c, coverage: 85 }, i, 2).passed, false);
    c.checks[4] = false;
    assert.equal(evaluate(c, i, 2).passed, false);
  });
}
import {
  act,
  checkpoint,
  initial,
  score,
  stories,
} from "../src/astra/campaign.ts";
test("20 campaign receipts, no unsafe win or double reward", () => {
  let g = initial;
  assert.equal(stories.length, 20);
  stories.forEach((row, index) => {
    assert.equal(row.length, 12);
    g = checkpoint.parse({ ...g, index, clues: [0, 1, 2], stage: 0 });
    g = act(g, false, row[8]);
    assert.equal(score(g), index * 100);
    for (const j of [7, 9, 11]) g = checkpoint.parse(act(g, true, row[j]));
    assert.equal(score(g), (index + 1) * 100);
    assert.equal(score(act(g, true, row[11])), score(g));
  });
  assert.equal(checkpoint.safeParse({ ...g, version: 2 }).success, false);
});
