import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createOdyssey,
  validCheckpoint,
  odysseyTitles,
  type Checkpoint,
} from "../src/components/arcade/odyssey.ts";
import { addRound, emptyProgress } from "../src/components/arcade/progress.ts";

for (const [stage, title] of odysseyTitles.entries()) {
  test(title + " is reachable with movement, jump and dash alone", () => {
    const saves: Checkpoint[] = [];
    const game = createOdyssey(stage, { save: (s) => saves.push(s) });
    const { state: s, step } = game;
    const run = (x = 0, z = 0, jump = false, dash = false) => step(1 / 60, { x, z, jump, hold: false, dash });
    // Feedback steering uses the same digital inputs as a keyboard. The test
    // never writes player positions, collision flags or collectible counts.
    function walk(target: { x: number; z: number }, jumpAt = Infinity, dash = false) {
      const dir = (d: number, v: number) => (Math.abs(d - v * 0.067) < 0.15 ? 0 : Math.sign(d - v * 0.067));
      let jumped = false,
        boost = false;
      const start = s.player.z;
      for (let n = 0; n < 320; n++) {
        const x = dir(target.x - s.player.x, s.velocity.x);
        const z = dir(target.z - s.player.z, s.velocity.z);
        const jump = !jumped && start - s.player.z >= jumpAt;
        if (jump) jumped = true;
        const impulse = dash && !boost && s.player.z - target.z < 3.2;
        if (impulse) boost = true;
        run(x, z, jump, impulse);
        if ((!x && !z && !s.airborne && Math.hypot(s.velocity.x, s.velocity.z) < 0.2) || s.won || s.lost)
          break;
      }
    }
    for (const [i, f] of s.fragments.entries()) walk(f, i ? 4 : 7.3, true);
    assert.equal(s.found, s.fragments.length);
    assert.equal(saves.length, s.found);
    assert.ok(saves.every(validCheckpoint));
    const restored = createOdyssey(stage, { resume: saves[0], save: () => {} });
    assert.equal(restored.state.found, 1);
    assert.equal(restored.state.seconds, saves[0].seconds);
    assert.equal(restored.stars(), 0);
    if (stage === 2) {
      assert.equal(s.open, false);
      for (const i of [1, 0, 2]) walk(s.plates[i], i === 2 ? 0 : Infinity);
    }
    assert.equal(s.open, true);
    if (stage === 1) {
      const bank = s.fragments.at(-1)!.z - 5.6;
      walk({ x: 0, z: bank });
      for (let n = 0; n < 420 && s.crossing.z < bank - 3.4; n++) run();
      for (let n = 0; n < 26; n++) run(0, -1);
      for (let n = 0; n < 320 && s.crossing.z > s.gate.z + 9; n++) run();
    }
    walk(s.gate);
    assert.equal(s.won, true);
    assert.equal(game.stars(), 3);
    const progress = addRound(emptyProgress, "x1-super-adventure", 100, "2026-01-01", true, {
      stage,
      stars: game.stars(),
      seconds: s.seconds,
    });
    const replay = addRound(progress, "x1-super-adventure", 70, "2026-01-01", true, {
      stage,
      stars: 1,
      seconds: 100,
    });
    assert.equal(replay.gardens!.records[stage].stars, 3);
    assert.equal(replay.gardens!.records[stage].seconds, s.seconds);
  });
}

test("double jump and glide are bounded, falling costs hearts and ends the run", () => {
  const { state, step, stars } = createOdyssey(0);
  const tick = (jump: boolean) => step(1 / 60, { x: 1, z: 0, jump, hold: true, dash: false });
  tick(true);
  for (let n = 0; n < 25; n++) tick(false);
  tick(true);
  assert.ok(state.velocity.y > 7);
  for (let n = 0; n < 30; n++) tick(false);
  tick(true);
  assert.ok(state.gliding && state.velocity.y < 0 && state.velocity.y >= -3.4);
  for (let n = 0; n < 900; n++) tick(false);
  assert.ok(state.lost);
  assert.equal(stars(), 0);
  for (const invalid of [null, { version: 2 }, { version: 1, stage: 0, found: 5, seconds: 4, hearts: 3 }])
    assert.equal(validCheckpoint(invalid), false);
});
