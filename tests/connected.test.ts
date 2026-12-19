import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { controls, disruption, industries, incidents, outcome } from "../src/experiences/industry.ts";
import { weekOf, validWeek, mission, assignment } from "../src/experiences/missions.ts";
import { profiles, forecast } from "../src/experiences/budget.ts";
import { experiment, interval } from "../src/experiences/experiment.ts";
import { freshness, records } from "../src/experiences/evidence.ts";
import { cities, cityStatus, initial, powered, network, rotate, flip } from "../src/experiences/puzzles.ts";
import { routes, routeFor } from "../src/experiences/registry.ts";
import { editions } from "../src/academic/console/editions.ts";

test("routes and UTC mission archive stay deterministic across weeks", () => {
  assert.equal(new Set(routes.map((r) => r.path)).size, 10);
  assert.equal(weekOf(Date.UTC(2026, 0, 11, 23, 59)), 0);
  assert.equal(weekOf(Date.UTC(2026, 0, 12)), 1);
  assert.equal(validWeek("99e6"), weekOf());
  for (let i = 0; i < 6; i++) {
    assert.deepEqual(mission(i), mission(i + 6));
    for (const s of ["Think", "Master", "Play"] as const) assert.ok(routeFor(assignment(i, s).path + "/"));
  }
});
test("all 216 crisis paths stay within the rubric and reflect their decisions", () => {
  assert.equal(incidents.length, 8);
  incidents.forEach((_, i) => {
    for (let j = 0; j < 27; j++) {
      const r = outcome(i, [j % 3, Math.floor(j / 3) % 3, Math.floor(j / 9)]);
      assert.equal(r.log.length, 3);
      assert.ok(r.scores.length === 6 && r.scores.every((v) => v >= 0 && v <= 6));
      assert.ok(r.minutes > 0 && r.backlog > 0);
    }
    assert.ok(outcome(i, [1, 0, 0]).log[2].minutes > outcome(i, [0, 0, 0]).log[2].minutes);
  });
});
test("failover conserves demand and cannot override a safety hold", () => {
  industries.forEach((_, i) => {
    for (let node = 0; node < 4; node++) {
      const base = disruption(i, node, 100, 5, false),
        other = disruption(i, node, 100, 5, true);
      assert.ok(other.total <= base.total);
      if (base.safety) assert.deepEqual(base, other);
    }
  });
  assert.equal(disruption(0, 2, 100, 5, false).missed, 7560);
  assert.equal(disruption(0, 2, 100, 5, true).missed, 3600);
  assert.equal(disruption(0, 2, 100, 5, true).total, 130);
  assert.equal(outcome(5, [1, 0, 1]).backlog, 8 * (7 + 10 + 16));
});
test("budget conserves starting exposure and signals overspend", () => {
  profiles.forEach((_, i) => {
    const zero = forecast(i, 70, Array(7).fill(0), 70);
    assert.equal(zero.score, 100);
    assert.equal(zero.level, 0);
    const full = forecast(i, 70, Array(7).fill(50), 70);
    assert.equal(full.left, -280);
    assert.ok(Math.abs(full.score - 65) < 1e-6);
    assert.ok(forecast(i, 70, Array(7).fill(50), 80).score < full.score);
  });
});
test("review status and traceability to current catalogue entries", () => {
  for (const record of records)
    for (const [k, , why] of record.links) {
      assert.match(editions[k].sources[0][1], /^https:/);
      assert.ok(why);
    }
  assert.equal(freshness("", "", "2026-07-08"), "Missing");
  assert.equal(freshness("2026-07-07", "2026-07-08", "2026-07-08"), "Review due");
  assert.equal(freshness("2026-07-07", "2026-07-09", "2026-07-08"), "In date");
  assert.equal(freshness("2026-07-09", "2026-07-10", "2026-07-08"), "Invalid dates");
});
test("seeded model reproduces observations, isolates drift and explains each decision", () => {
  const a = experiment(5, 5, 55, 0, 41);
  assert.deepEqual(a, experiment(5, 5, 55, 0, 41));
  assert.equal(a.test.fp, a.drift.fp);
  assert.ok(a.drift.fn > a.test.fn);
  const { tp, fp, tn, fn, rows } = a.drift;
  assert.equal(tp + fp + tn + fn, 2000);
  assert.equal(rows.filter((r) => r.a + r.b >= 0).length, tp + fp);
  assert.ok(experiment(5, 5, 55, 15, 41).drift.tp <= tp);
  assert.equal(interval(0, 0), "undefined");
  assert.equal(interval(50, 100), "40.4% – 59.6%");
});
test("network, lights, city and memory stages have reachable goals", () => {
  cities.forEach((city, s) => {
    const n = s + 3;
    assert.equal(powered(network(n), n).size, n * n);
    for (let seed = 0; seed < 100; seed++) {
      const grid = initial(0, s, seed);
      assert.ok(powered(grid, n).size < n * n);
      grid.forEach((tile, i) =>
        assert.ok(
          [tile, rotate(tile), rotate(rotate(tile)), rotate(rotate(rotate(tile)))].includes(network(n)[i]),
        ),
      );
      const lights = initial(1, s, seed);
      assert.ok(lights.includes(0));
      assert.deepEqual(flip(flip(lights, s, n), s, n), lights);
      const memory = initial(3, s, seed);
      assert.deepEqual(
        memory.filter(Boolean).sort(),
        Array.from({ length: 4 + s * 2 }, (_, i) => i + 1),
      );
    }
    const solutions = Array.from({ length: 32 }, (_, i) =>
      cityStatus(
        city.cost.map((v, k) => ((i >> k) & 1 ? v : 0)),
        s,
      ),
    ).filter((r) => r.score >= city.goal && r.left >= 0);
    assert.ok(solutions.length > 0);
  });
});
test("control references resolve to the pinned NIST catalogues", () => {
  const csf = JSON.parse(readFileSync("src/academic/data/csf-catalog.json", "utf8"));
  const nist = JSON.parse(readFileSync("src/academic/data/sp80053-index.json", "utf8"));
  const outcomes = new Set<string>(),
    controls53 = new Set<string>();
  for (const f of csf.functions) for (const c of f.categories) for (const o of c.outcomes) outcomes.add(o.id);
  for (const c of nist.controls) controls53.add(c.id.toUpperCase());
  for (const r of records)
    for (const [k, ref] of r.links) {
      if (k === "nist-csf-2") assert.ok(outcomes.has(ref), ref);
      if (k === "nist-800-53") assert.ok(controls53.has(ref), ref);
    }
  for (const incident of incidents) assert.ok(outcomes.has(incident[8]));
  for (const [csfId, , spId] of controls) {
    assert.ok(outcomes.has(csfId), csfId);
    assert.ok(controls53.has(spId), spId);
  }
});
