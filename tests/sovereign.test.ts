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

import { closureReady, evidenceLevel } from "../src/academic/pro/methods.ts";
import { decisions, sectors, fraction } from "../src/academic/pro/advisory.ts";

test("Harbour Payments fixture separates indexed, applicable and assessed populations", () => {
  const rows = Array.from({ length: 250 }, (_, i) => ({
    state:
      ["In Place", "Not in Place", "Not Tested", "Not Applicable"][
        Math.floor(i / 3)
      ] ?? "Unassessed",
    v: i < 12 ? v : {},
  }));
  const t = totals(rows);
  assert.equal(t.applicable + t.na + t.unknown + t.excluded, t.total);
  assert.deepEqual(
    [
      t.total,
      t.applicable,
      t.assessed,
      t.untested,
      t.na,
      t.reviewed,
      t.verified,
    ],
    [250, 9, 6, 3, 3, 6, 0],
  );
  assert.equal(fraction(t.assessed, t.applicable), "6 / 9 (66.7%)");
  assert.equal(fraction(t.unknown, t.total), "238 / 250 (95.2%)");
  assert.equal(fraction(t.assessed, t.total), "6 / 250 (2.4%)");
  assert.equal(fraction(0, 0), "Unavailable");
  assert.equal(
    totals([{ state: "Draft", v: { ...v, finding: "Not Applicable" } }])
      .unknown,
    1,
  );
});
test("Every framework gets one advisory route and a distinct decision", () => {
  const ids = sectors.flatMap((s) => s[4]);
  assert.deepEqual(ids.sort(), [...frameworkIds].sort());
  assert.equal(new Set(Object.values(decisions).map((d) => d[0])).size, 11);
});
test("Expired records revert to draft and closure requires current approval and retest", () => {
  const r = {
    ...v,
    action: "Review configuration",
    criteria: "Reconcile settings",
    owner: "A",
    verifier: "B",
    verification: "Verified",
    approver: "C",
    closure: "EV-05",
    retest: "Reperformed",
    result: "Passed",
    retested: "2026-12-24",
    expires: "2026-12-27",
  };
  assert.equal(closureReady(r, now), true);
  for (const change of [
    { expires: "2026-12-20" },
    { result: "Failed" },
    { approver: " A " },
    { closure: "" },
    { retested: "2026-12-09" },
    { verifier: "One" },
    { committed: "No" },
  ])
    assert.equal(closureReady({ ...r, ...change }, now), false);
  assert.equal(classify("pci-dss", scope, "1.1.1", r, "2026-12-28"), "Draft");
  assert.equal(evidenceLevel(r, true), "Assessed · metadata incomplete");
  assert.equal(evidenceLevel(r, false), "Claim only");
});
test("Reject impossible snapshot counts", () => {
  const l = emptyLedger("pci-dss");
  l.history.push({
    at: "2026-12-20T10:00:00.000Z",
    total: 5,
    applicable: 2,
    assessed: 3,
    open: 0,
    observations: [],
  });
  assert.equal(ledgerSchema.safeParse(l).success, false);
});
