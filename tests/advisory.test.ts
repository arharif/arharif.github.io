import test from "node:test";
import assert from "node:assert/strict";
import { allocation } from "../src/academic/pro/investment.ts";
import { oralCases } from "../src/academic/pro/oralCases.ts";
import { frameworkIds } from "../src/academic/console/editions.ts";

test("Every framework and level has a distinct scenario, response and explanation", () => {
  const scenarios = frameworkIds.flatMap((f) => oralCases[f]);
  assert.equal(scenarios.length, 44);
  assert.equal(new Set(scenarios.map((q) => q[0])).size, 44);
  for (const [question, yes, no, why] of scenarios) {
    assert.ok(question.endsWith("?"));
    assert.notEqual(yes, no);
    assert.ok(why.length > 32);
  }
});

test("Both funding priorities enforce capacity and cap credit at the useful investment", () => {
  for (const urgent of [true, false]) {
    const minimum = urgent ? 60 : 40;
    for (let c = 0; c <= 100; c += 5)
      for (let a = 0; a <= 100; a += 5) {
        const p = allocation(c, a, urgent);
        assert.equal(p.remaining, 100 - c - a);
        if (c + a > 100) assert.equal(p.score, 0);
        assert.equal(p.score === 100, c === minimum && a === 100 - minimum);
        assert.ok(p.score >= 0 && p.score <= 100);
      }
  }
  assert.equal(allocation(20, 60, true).score, 60);
  assert.throws(() => allocation(-1, 100, true));
  assert.throws(() => allocation(10, NaN, false));
});

import { relay, adjacent, checkRoute } from "../src/astra/relay.ts";
import { initial, checkpoint } from "../src/astra/campaign.ts";
test("Each world has four distinct routes solvable within the Expert limit", () => {
  const boards = new Set();
  for (let i = 0; i < 20; i++) {
    const m = relay(i);
    boards.add(JSON.stringify(m));
    const queue = [[m.start]];
    let found = false;
    while (queue.length) {
      const p = queue.shift()!;
      const last = p[p.length - 1];
      if (last === m.end) {
        found = true;
        break;
      }
      if (p.length > 8) continue;
      for (let n = 0; n < 16; n++)
        if (adjacent(last, n) && !checkRoute(i, [...p, n]))
          queue.push([...p, n]);
    }
    assert.equal(found, true);
    assert.ok(checkRoute(i, [m.start, m.start]));
    assert.ok(checkRoute(i, [m.start, m.blocked[0]]));
  }
  assert.equal(boards.size, 20);
  assert.deepEqual(checkpoint.parse(initial), initial);
  assert.equal(
    checkpoint.safeParse({ ...initial, trails: Array(20).fill([7, 7]) })
      .success,
    false,
  );
});
