import { test } from "node:test";
import assert from "node:assert/strict";
import {baseline, readScenario, recovery} from "../src/lib/recovery.ts";
test("Queue clearance includes arriving work and rounds up", () => {
  assert.equal(recovery(baseline).total, 66);
  assert.equal(recovery({...baseline, capacity: 320}).margin, 0);
  assert.equal(recovery({...baseline, capacity: 330}).total, 58);
  assert.equal(recovery({...baseline, validation: 60}).action.includes("Shorten"), true);
});
test("Insufficient capacity and empty queues", () => {
  assert.equal(recovery({...baseline, capacity: 200}).total, null);
  assert.equal(recovery({...baseline, capacity: 200, backlog: 0}).total, 30);
  assert.equal(recovery({...baseline, capacity: 190, backlog: 0}).total, null);
});
test("Scenario links ignore off-grid, unsafe and malformed inputs", () => {
  assert.deepEqual(readScenario(new URLSearchParams("capacity=320&arriving=1&validation=-2&failover=NaN&tolerance=9900&backlog=")), {...baseline, capacity: 320});
});
