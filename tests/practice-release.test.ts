import test from "node:test";
import assert from "node:assert/strict";
import { evaluate, checkpoint } from "../src/academic/pro/engine.ts";
import { incidents } from "../src/experiences/industry.ts";
test("every access rule includes availability in the decision", () => {
  for (const staff of [true, false])
    for (const guest of [true, false])
      for (const online of [true, false]) {
        const [a, b] = evaluate(staff, guest, online);
        assert.equal(a.pass, staff && online);
        assert.equal(b.pass, !guest && online);
        assert.equal(b.reached, guest && online);
      }
});
test("all crisis paths are replayable and respect the time accounting identity", () => {
  for (const [i] of incidents.entries())
    for (let n = 0; n < 27; n++) {
      const path = [n % 3, Math.floor(n / 3) % 3, Math.floor(n / 9)];
      const result = checkpoint(i, path);
      assert.deepEqual(result, checkpoint(i, path.slice()));
      assert.equal(result.remaining + result.minutes, result.model.limit);
      assert.ok(result.flow >= 0 && result.flow <= 100);
    }
  for (const path of [[1, 1, 1, 1], [NaN], [3], [-1], [0.5]])
    assert.throws(() => checkpoint(0, path));
});
