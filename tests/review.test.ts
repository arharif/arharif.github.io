import { test } from "node:test";
import assert from "node:assert/strict";
import { reviewState, taskValidated, decisionState } from "../src/academic/console/review.ts";
import type { Assessment } from "../src/academic/console/project.ts";
import { newTask } from "../src/academic/studio/model.ts";

const day = "2026-06-01";
const record = {
  applicability: "Applicable",
  evidence: "Tested",
  reviewer: "Assurance",
  note: "R-15",
  outcome: "Passed",
  procedure: "Check 5 samples",
  reviewedOn: "2026-05-01",
  validUntil: day,
} as Assessment;

test("dated evidence requires a procedure, current validity and a recorded pass", () => {
  assert.equal(reviewState(record, day), "Current pass");
  assert.equal(reviewState(record, "2026-06-02"), "Expired");
  assert.equal(reviewState(record, "2026-04-01"), "Check dates");
  assert.equal(reviewState({ ...record, applicability: "Excluded" }, day), "Excluded");
  assert.equal(reviewState({ ...record, evidence: "Reviewed" }, day), "Document review");
  assert.equal(reviewState({ ...record, outcome: "Failed" }, day), "Failed");
  for (const field of ["reviewer", "procedure", "note", "reviewedOn", "validUntil"])
    assert.equal(reviewState({ ...record, [field]: "" }, day), "Incomplete");
  assert.equal(reviewState({ ...record, reviewer: undefined, validUntil: undefined }, day), "Incomplete");
});
test("decisions and validated tasks require supporting records", () => {
  assert.equal(decisionState(record, day), "Pending");
  const decision = {
    ...record,
    decision: "Rejected" as const,
    decisionNote: "Repeat test",
    decisionBy: "Lead",
    decisionDate: day,
  };
  assert.equal(decisionState(decision, day), "Rejected");
  assert.equal(decisionState({ ...decision, decisionDate: "2027-01-01" }, day), "Incomplete");
  const task = {
    ...newTask(),
    status: "Validated" as const,
    progress: 100,
    validation: "Passed" as const,
    reviewer: "Lead",
    evidence: "PR-42",
  };
  assert.ok(taskValidated(task));
  assert.ok(!taskValidated({ ...task, reviewer: " " }));
  assert.ok(!taskValidated({ ...task, progress: 99 }));
});
