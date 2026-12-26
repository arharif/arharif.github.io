import { test } from "node:test";
import assert from "node:assert/strict";
import { frameworkIds } from "../src/academic/console/editions.ts";
import {
  classify,
  emptyLedger,
  ledgerSchema,
  methods,
  totals,
  issues,
} from "../src/academic/pro/methods.ts";
const now = "2026-12-26";
const scope = {
  boundary: "Test merchant",
  path: "ROC",
  eligibility: "Full assessment",
};
const v = {
  scope: "Applicable",
  rationale: "Test boundary",
  finding: "In Place",
  approach: "Defined",
  test: "Observed sample",
  reference: "Test A",
  reviewer: "One",
  reviewed: "2026-12-10",
  review: "Reviewed",
  committed: "Yes",
};
test("All adapters keep missing findings distinct from draft and never upgrade planning ratings", () => {
  assert.deepEqual(new Set(Object.keys(methods)), new Set(frameworkIds));
  for (const f of frameworkIds) {
    const ledger = emptyLedger(f);
    assert.deepEqual(ledgerSchema.parse(ledger), ledger);
    assert.equal(classify(f, {}, "x", {}, now), "Unassessed");
    assert.equal(
      classify(f, {}, "x", { current: "4", target: "4" }, now),
      "Unknown",
    );
    assert.equal(
      classify(f, {}, "x", { ...v, finding: methods[f].states[0] }, now),
      "Draft",
    );
    assert.throws(() => ledgerSchema.parse({ ...ledger, version: 2 }));
  }
  assert.equal(totals([]).applicable, 0);
});
test("PCI distinguishes tested exclusions, incomplete testing and failures", () => {
  const pci = (x: Record<string, string>) =>
    classify("pci-dss", scope, "1.1.1", { ...v, ...x }, now);
  assert.equal(pci({}), "In Place");
  for (const key of [
    "reference",
    "test",
    "reviewed",
    "reviewer",
    "review",
    "approach",
  ])
    assert.equal(pci({ [key]: "" }), "Draft");
  assert.equal(pci({ finding: "Not Applicable" }), "Draft");
  assert.equal(
    pci({ finding: "Not Applicable", validation: "Tested absence" }),
    "Not Applicable",
  );
  assert.equal(
    pci({ finding: "Not Tested", test: "", review: "" }),
    "Not Tested",
  );
  assert.equal(pci({ finding: "Not in Place" }), "Not in Place");
  assert.equal(pci({ scope: "Excluded" }), "Draft");
  assert.equal(pci({ finding: "In Place with Remediation" }), "Draft");
  assert.equal(pci({ approach: "Defined with compensating control" }), "Draft");
  assert.equal(
    classify(
      "pci-dss",
      { ...scope, path: "SAQ" },
      "1.1.1",
      { ...v, approach: "Customised", worksheet: "a" },
      now,
    ),
    "Draft",
  );
  const counts = totals(
    [
      "Unassessed",
      "Not Applicable",
      "Not Tested",
      "In Place",
      "Not in Place",
      "Unknown",
    ].map((state) => ({
      state,
      v: state === "Unassessed" || state === "Unknown" ? {} : v,
    })),
  );
  assert.deepEqual(
    [
      counts.total,
      counts.applicable,
      counts.assessed,
      counts.unknown,
      counts.untested,
      counts.na,
    ],
    [6, 3, 2, 2, 1, 1],
  );
});
test("SOC 2 as-of and period testing use different predicates", () => {
  const s = { boundary: "Service", type: "Type 1", start: "2026-10-01" };
  const finding = {
    ...v,
    finding: "Ready for review",
    design: "Suitable",
    mapping: "Control 1",
    from: s.start,
  };
  assert.deepEqual(issues("soc-2", s, "CC1.1", finding, now), []);
  const period = { ...s, type: "Type 2", end: "2026-11-01" };
  assert.ok(issues("soc-2", period, "CC1.1", finding, now).length);
  const tested = {
    ...finding,
    operation: "Effective",
    sampling: "Census",
    population: "10",
    sample: "10",
    exceptions: "0",
    through: period.end,
  };
  assert.deepEqual(issues("soc-2", period, "CC1.1", tested, now), []);
  for (const invalid of [
    { sample: "11" },
    { exceptions: "1" },
    { through: s.start },
    { design: "Deficient" },
  ])
    assert.ok(
      issues("soc-2", period, "CC1.1", { ...tested, ...invalid }, now).length,
    );
});
test("A second review requires independent names and a recorded retest", () => {
  const row = {
    state: "In Place",
    v: { ...v, verification: "Verified", verifier: " ONE ", retest: "Test B" },
  };
  assert.equal(totals([row]).verified, 0);
  row.v.verifier = "Two";
  assert.equal(totals([row]).verified, 1);
  row.v.retest = "";
  assert.equal(totals([row]).verified, 0);
});
