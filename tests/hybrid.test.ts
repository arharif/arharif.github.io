import { test } from "node:test";
import assert from "node:assert/strict";
import { inventory, legacy, migrate, empty, state } from "../src/experiences/passportModel.ts";
import { topology } from "../src/academic/hybrid/topology.ts";
import { disruption, industries } from "../src/experiences/industry.ts";
test("old Passport records keep their dates and references without granting assurance", () => {
  const row = {
    reference: "EX-12",
    scope: "Region",
    owner: "Sample",
    review: "2020-01-01",
    due: "2020-02-01",
  };
  const old = legacy.parse([row, null, null, null]);
  const data = migrate(old);
  assert.equal(data.items[0].reference, row.reference);
  assert.equal(data.items[0].finding, "Unreviewed");
  assert.equal(state(data.items[0]), "Review due");
  assert.deepEqual(inventory.parse(data), data);
  assert.equal(state(empty(0)), "Missing");
  assert.equal(state({ ...data.items[0], finding: "Conflicting" }), "Conflicting");
  for (const edits of [
    { mapped: [-1] },
    { mapped: [0, 0] },
    { mapped: [3] },
    { review: "2035-01-01" },
    { category: 9 },
    { notes: "a".repeat(1501) },
  ]) {
    assert.equal(inventory.safeParse({ ...data, items: [{ ...data.items[0], ...edits }] }).success, false);
  }
  assert.equal(inventory.safeParse({ ...data, items: [...data.items, ...data.items] }).success, false);
});
test("six service networks keep the serial model, distinct branches and failover constraints", () => {
  const signatures = new Set<string>();
  for (const sector of industries.keys()) {
    for (let fault = 0; fault < 4; fault++) {
      const r = disruption(sector, fault, 105, 10, true);
      const graph = topology({
        sector,
        fault,
        flow: r.available,
        alternate: !r.safety,
        restored: false,
        hold: r.safety,
      });
      assert.equal(graph.nodes.length, 6);
      assert.equal(graph.nodes[fault].load, r.available);
      assert.equal(graph.nodes[4].status, r.safety ? "Standby" : "Online");
      assert.equal(graph.nodes[fault].status, r.safety ? "On hold" : "Restricted");
      for (const [from, to] of graph.links)
        assert.ok(graph.nodes[to].inputs.includes(graph.nodes[from].label));
      assert.deepEqual(graph.links.slice(0, 3), [
        [0, 1],
        [1, 2],
        [2, 3],
      ]);
      signatures.add(JSON.stringify(graph.links));
    }
  }
  assert.equal(signatures.size, 6);
});
