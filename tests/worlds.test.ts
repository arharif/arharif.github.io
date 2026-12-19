import { test } from "node:test";
import assert from "node:assert/strict";
import { run, valid, glyphs, titles } from "../src/experiences/cyber/engine.ts";
for (const [g, title] of titles.entries())
  for (let l = 0; l < 3; l++)
    test(title + " stage " + (l + 1), () => {
      const paths = [
        [1, 1, 3, 3, ...(l ? [0, 0] : []), ...(l === 2 ? [2, 2] : [])],
        Array.from({ length: 9 }, (_, i) =>
          Array(i === 4 ? 1 : (4 - ((i * 3 + 1 + l) % 4)) % 4).fill(i),
        ).flat(),
        [
          [2, 0, 1, 0],
          [0, 2, 1, 0, 2, 0],
          [2, 0, 1, 0, 1, 0, 2, 0],
        ][l],
        [
          [2, 3, 0, 3],
          [0, 3, 1, 2, 3, 0, 3],
          [1, 2, 3, 1, 2, 3, 0, 3, 1, 2, 3],
        ][l],
        [
          [0, 3, 4, 1, 6, 1, 2, 3, 4, 6, 5, 4, 3, 1, 6],
          [0, 3, 4, 6, 1, 2, 3, 4, 6, 5, 4, 3, 6, 0, 1, 3, 6],
          [0, 3, 4, 6, 1, 2, 3, 6, 5, 4, 3, 6, 0, 1, 6, 2, 5, 6],
        ][l],
        [],
      ];
      const m = paths[g];
      if (g === 5) {
        const pattern = run(5, l, [])
          .info.split(" · ")[1]
          .split(" → ")
          .map((s) => glyphs.indexOf(s));
        if (l === 1) pattern.reverse();
        if (l === 2) pattern.push(pattern.shift()!);
        m.push(6, ...pattern);
      }
      assert.ok(valid(g, l, m, 0));
      assert.equal(run(g, l, m).status, "won");
      assert.deepEqual(run(g, l, JSON.parse(JSON.stringify(m))), run(g, l, m));
      assert.ok(!valid(g, l, [...m, 0], 0));
      assert.ok(!valid(g, l, [-1], 0));
      const loss: number[] = [];
      while (run(g, l, loss).status === "playing")
        loss.push([0, 4, 2, 3, 6, loss.length ? 0 : 6][g]);
      assert.equal(run(g, l, loss).status, "lost");
    });
