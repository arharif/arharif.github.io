import test from "node:test";
import assert from "node:assert/strict";
import {
  searchItems,
  chooseSelection,
  coverageSummary,
} from "../src/academic/campus/academic-helpers.mjs";
const items = [
  {
    id: "GV.OC-01",
    title: "Organisational mission",
    group: "Govern",
    summary: "Risk strategy",
  },
  {
    id: "PR.AA-01",
    title: "Access management",
    group: "Protect",
    keywords: ["identity"],
  },
];
test("multi-token search includes actual IDs, groups and keywords", () => {
  assert.deepEqual(
    searchItems(items, "gv.oc mission").map((x) => x.id),
    ["GV.OC-01"],
  );
  assert.deepEqual(
    searchItems(items, "identity", "Protect").map((x) => x.id),
    ["PR.AA-01"],
  );
});
test("group and empty search are explicit", () => {
  assert.deepEqual(searchItems(items, "", "Govern"), [items[0]]);
  assert.deepEqual(searchItems(items, "missing"), []);
});
test("selected requirement remains selected if visible; falls back safely", () => {
  assert.equal(chooseSelection(items, "PR.AA-01"), "PR.AA-01");
  assert.equal(chooseSelection(items, "missing"), "GV.OC-01");
  assert.equal(chooseSelection([], null), null);
});
test("zero is a numeric score and not unassessed; excluded not counted", () => {
  assert.deepEqual(
    coverageSummary([
      { current: 0, target: 3 },
      { current: null, target: 3 },
      { current: 4, target: 4, evidenceReviewed: true },
      { applicable: false, current: 4, target: 4 },
    ]),
    {
      total: 4,
      applicable: 3,
      excluded: 1,
      rated: 2,
      unrated: 1,
      atTarget: 1,
      belowTarget: 1,
      noTarget: 0,
      evidenceReviewed: 1,
    },
  );
});
test("missing target and invalid/unrated values cannot be counted at target", () => {
  let s = coverageSummary([
    { current: 2, target: null },
    { current: NaN, target: 0 },
    { current: 1, target: NaN },
    { current: 3, target: 2 },
  ]);
  assert.equal(s.noTarget, 2);
  assert.equal(s.unrated, 1);
  assert.equal(s.atTarget, 1);
  assert.equal(s.belowTarget, 0);
});
