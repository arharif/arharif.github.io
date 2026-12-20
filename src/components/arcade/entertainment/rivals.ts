import {
  axis,
  clamp,
  distance,
  figure,
  v,
  type Game,
  type World,
} from "./world";

// One shared pitch, two independent input sources. Both modes resolve the
// crossing of the trailing edge of the ball, even on the final frame.
export function rivals(w: World, level: number, robots = false): Game {
  const half = robots ? 12 : 22.5,
    width = robots ? 9 : 15.5,
    goal = robots ? 3.1 : 2.55,
    r = robots ? 0.55 : 0.29;
  const colors = ["#ff5263", "#32eeff"];
  if (robots) {
    w.light("#19123c", "#31174e", "#afbbff", 0.014);
    w.stars(240, 100, 2);
    w.box(0, -0.2, 0, 2 * width, 0.4, 2 * half, "#30295d");
    for (let i = -width; i <= width; i += 1.5)
      w.box(i, 0.01, 0, 0.02, 0.02, half * 2, "#634998", 0.4);
    for (let i = -half; i <= half; i += 1.5)
      w.box(0, 0.01, i, width * 2, 0.02, 0.02, "#634998", 0.4);
    for (const side of [-1, 1]) {
      w.box(side * width, 0.24, 0, 0.2, 0.48, 2 * half, "#a694ff", 0.5);
      w.box(
        0,
        0.015,
        side * half,
        goal * 2,
        0.06,
        0.3,
        side > 0 ? colors[0] : colors[1],
        1,
      );
    }
  }
  const contestants = colors.map((color, i) => {
    const actor = w.group(0, 0, i ? -3 : 3);
    const athlete = robots ? null : figure(w, 0, 0, color);
    if (robots) {
      w.ball(0, 0.85, 0, 0.74, color, 0.16, actor);
      w.box(0, 1, 0.52, 1, 0.48, 0.44, "#151434", 0, actor);
      for (const side of [-1, 1])
        w.ball(side * 0.24, 1, 0.75, 0.095, "#ffffff", 1, actor);
    } else actor.add(athlete!.actor);
    w.ring(0, 0.08, 0, 0.86, color, actor).rotation.x = Math.PI / 2;
    return { athlete, actor, p: actor.position, charge: 0, cool: 0, score: 0 };
  });
  const ball = w.ball(0, r + 0.04, 0, r, robots ? "#ffe185" : "#fffdea", 0.3);
  w.ring(0, 0, 0, 1, robots ? "#ffffff" : "#172143", ball);
  const pos = ball.position,
    vel = v(0, 0, 0);
  const duration = (!robots && w.footballSeconds) || 60 + 30 * level;
  let clock = duration,
    lock = 0,
    penalty = false,
    kicker = 0,
    tries = 0;
  let note = robots
    ? "Get close and pulse the orb into the opposite gate."
    : "P1 attacks up. P2 attacks down. Hold and release to shoot.";
  function reset() {
    contestants.forEach((a, i) => {
      a.p.set(
        0,
        0,
        (i ? -1 : 1) * (penalty ? (i === kicker ? -half + 6 : half - 1) : 3),
      );
      a.charge = 0;
    });
    pos.set(0, r + 0.04, penalty ? (kicker ? 1 : -1) * (half - 7) : 0);
    vel.set(0, 0, 0);
    lock = 0.3;
  }
  function end() {
    const [a, b] = contestants.map((c) => c.score);
    w.end({
      won: a > b,
      score: Math.min(100, Math.max(0, 50 + 20 * (a - b))),
      detail:
        (a > b ? "P1" : "P2") +
        " wins " +
        a +
        " – " +
        b +
        (penalty ? " after penalties." : "."),
    });
  }
  const view = () => w.view(v(0, half * 2.44, half * 0.69), v(0, 0, 1.8));
  view();
  return {
    update(dt, input) {
      ball.rotation.x += (vel.z * dt) / r;
      ball.rotation.z -= (vel.x * dt) / r;
      const inputs = [input, w.second];
      lock = Math.max(0, lock - dt);
      clock = Math.max(0, clock - dt);
      if (penalty) {
        const k = inputs[kicker],
          keeper = contestants[1 - kicker].p;
        keeper.x = clamp(
          keeper.x + axis(inputs[1 - kicker], "right", "left") * dt * 5,
          -goal,
          goal,
        );
        const aim = axis(k, "right", "left") * 1.8;
        pos.x = aim * 0.45;
        note =
          "P" +
          (kicker + 1) +
          " takes the penalty. Aim left, centre or right and shoot. Keeper moves to block.";
        if (k.pressed.has("action") || clock <= 0) {
          if (clock > 0 && Math.abs(keeper.x - aim) > 0.78)
            contestants[kicker].score++;
          tries++;
          kicker = 1 - kicker;
          if (
            tries % 2 === 0 &&
            contestants[0].score !== contestants[1].score
          ) {
            end();
            return;
          }
          clock = 8;
          reset();
        }
        return;
      }
      contestants.forEach((a, i) => {
        const k = inputs[i],
          x = axis(k, "right", "left"),
          z = axis(k, "down", "up"),
          sign = i ? 1 : -1;
        a.athlete?.animate(clock, x || z ? 5 : 0);
        a.cool = Math.max(0, a.cool - dt);
        if (k.pressed.has("special") && !a.cool) a.cool = 1.6;
        const dir = v(x, 0, z).normalize();
        if (x || z) a.actor.rotation.y = Math.atan2(x, z);
        a.p.addScaledVector(dir, dt * (a.cool > 1.33 ? 14 : 7));
        a.p.x = clamp(a.p.x, -width + 0.6, width - 0.6);
        a.p.z = clamp(a.p.z, -half + 0.65, half - 0.65);
        if (k.held.has("action")) a.charge = Math.min(1, a.charge + dt * 1.7);
        const near = distance(a.p, pos) < (robots ? 3 : 1.48);
        if (!lock && near) {
          if (robots ? k.pressed.has("action") : k.released.has("action")) {
            vel
              .set(x * 0.55, 0, sign)
              .normalize()
              .multiplyScalar(robots ? 19 : 17 + a.charge * 15);
            lock = 0.25;
            w.sound("hit");
          } else if (!robots && dir.lengthSq() && vel.length() < 10)
            vel.copy(dir).multiplyScalar(7.6);
        }
        if (k.released.has("action")) a.charge = 0;
      });
      const delta = contestants[1].p.clone().sub(contestants[0].p);
      if (delta.length() < 1.35) {
        const d = delta.length();
        if (!d) delta.x = 1;
        delta.setLength((1.35 - d) / 2);
        contestants[0].p.sub(delta);
        contestants[1].p.add(delta);
      }
      pos.addScaledVector(vel, dt);
      vel.multiplyScalar(Math.exp(-dt * (robots ? 0.25 : 0.46)));
      if (Math.abs(pos.x) > width - r) {
        pos.x = Math.sign(pos.x) * (width - r);
        vel.x *= -0.84;
      }
      if (Math.abs(pos.z) > half - r && Math.abs(pos.x) > goal - r) {
        pos.z = Math.sign(pos.z) * (half - r);
        vel.z *= -0.72;
      }
      if (Math.abs(pos.z) > half + r) {
        const winner = pos.z < 0 ? 0 : 1;
        contestants[winner].score++;
        note = "P" + (winner + 1) + " scores!";
        w.sound("collect");
        reset();
      }
      if (!clock) {
        if (contestants[0].score !== contestants[1].score) {
          end();
          return;
        }
        if (!robots) {
          penalty = true;
          clock = 8;
          reset();
        } else note = "Next goal wins.";
      }
    },
    frame: () => ({
      instruction: note,
      stats: [
        ["P1", contestants[0].score],
        ["P2", contestants[1].score],
        [penalty ? "Penalty" : "Clock", Math.ceil(clock) + " s"],
        [
          robots ? "Dash" : "Shot power",
          contestants
            .map((a) =>
              robots ? a.cool.toFixed(1) : Math.round(a.charge * 100) + "%",
            )
            .join(" / "),
        ],
      ],
      progress: penalty ? 1 : 1 - clock / duration,
    }),
  };
}
