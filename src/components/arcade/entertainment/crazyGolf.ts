import * as T from "three";
import { axis, clamp, v, type Setup } from "./world";
import { panel } from "./tableArt";
import { bounceDiscs, disc, rail } from "./tabletopPhysics";

const base = [
  {
    from: [0, 6.6],
    cup: [-2.2, -6.6],
    obstacles: [
      [2.6, 0.3, 2.75, 0.4],
      [-3.7, -2.65, 2.5, 0.45],
      [-1.6, 2.9, 1.52, 0.36],
    ],
  },
  {
    from: [-3.15, 6.1],
    cup: [2.55, -6.65],
    obstacles: [
      [-2.8, 2.48, 3.35, 0.42],
      [3.3, -2.8, 2.96, 0.46],
      [0.7, -0.44, 1.82, 0.48],
    ],
  },
  {
    from: [2.8, 6.64],
    cup: [-3.15, -6.78],
    obstacles: [
      [-2.75, 1.65, 3.13, 0.42],
      [2.65, -3.35, 3.3, 0.42],
      [-1.1, -0.65, 0.48, 2.46],
    ],
  },
];
const layout = [
  ...base,
  ...[1, -1].flatMap((sign) =>
    base.map(({ from, cup, obstacles }, i) => ({
      from: [-from[0] * sign + sign * 0.65, from[1]],
      cup: [-cup[0] * sign + sign * 0.42, cup[1]],
      obstacles: obstacles.map(([x, z, w, d]) => [
        -x * sign,
        z + (i - 1) * 0.5 + sign * 0.5,
        w,
        d,
      ]),
    })),
  ),
];
export const setupCrazyGolf: Setup = (world, game, level) => {
  const tints = ["#315e4e", "#49633f", "#345961"];
  const rim = ["#e1bf89", "#e8a978", "#abd9d6"][level];
  const width = 5.25,
    length = 8.63,
    y = 0.96,
    radius = 0.167;
  world.light(
    ["#183c47", "#363050", "#24334d"][level],
    "#426050",
    "#f1e8c5",
    0.015,
    2.2,
  );
  world.box(0, -0.16, 0, 64, 0.3, 51, "#2f4948");
  world.box(0, 0.43, 0, 11.58, 0.87, 18.43, "#59635c");
  world.box(0, 0.91, 0, 10.66, 0.127, 17.41, tints[level]);
  for (let stripe = 0; stripe < 8; stripe++) {
    world.box(
      0,
      0.978,
      stripe * 2.12 - 7.4,
      10.47,
      0.012,
      0.94,
      ["#356552", "#536e49", "#3d6371"][level],
    );
  }
  for (const side of [-1, 1]) {
    world.box(5.43 * side, 1.05, 0, 0.31, 0.32, 17.97, rim);
    world.box(0, 1.05, 8.82 * side, 10.86, 0.32, 0.31, rim);
    for (let z = -6; z <= 6; z += 4.4) {
      world.cylinder(6.88 * side, 1.1, z, 0.12, 2.2, "#335b62");
      world.ball(6.88 * side, 2.29, z, 0.25, "#f5eab7", 1.25);
      world.cylinder(7.76 * side, 0.5, z + 1.08, 0.56, 1.0, "#5c6971");
      world.gem(
        7.76 * side,
        1.46,
        z + 1.08,
        0.5,
        level === 1 ? "#f8b788" : "#afeaf3",
      );
    }
  }
  const sign = panel(
    world,
    game.levels[level].toUpperCase(),
    7.1,
    1.15,
    rim,
    "#254051",
  );
  sign.position.set(0, 2.5, -10.46);
  const marker = world.group();
  world.cylinder(0, 0.99, 0, 0.37, 0.037, "#192b34", 0, marker);
  world.cylinder(0, 1.455, 0, 0.026, 0.94, "#fff4d1", 0, marker);
  world.box(0.22, 1.817, 0, 0.44, 0.23, 0.045, "#fd8ba9", 0.49, marker);
  const ball = disc(0, 0);
  const marble = world.ball(0, y + radius, 0, radius, "#fff9e6");
  const pointer = world.cylinder(0, y + 0.065, 0, 0.027, 1, "#ffe0a2", 0.55);
  const floorAngle = new T.Vector3(0, 1, 0);
  const hazard = disc(0, 0);
  const obstacleSets = layout.map((hole, i) => {
    const set = world.group();
    const rails = hole.obstacles.map(([x, z, w, d]) => {
      const shifted = x * (i === 1 && level === 2 ? -1 : 1);
      world.box(shifted, 1.15, z, w, 0.41, d, rim, 0, set);
      return { x: shifted, z, w, d };
    });
    const prop = world.group(
      i === 1 ? 0.98 : i === 0 ? -1.55 : 2.27,
      0,
      i === 1 ? -1.57 : i === 0 ? -3.34 : 2.98,
      set,
    );
    world.cylinder(0, 1.47, 0, 0.27, 1, "#b0a192", 0, prop);
    if (i !== 0 || level) {
      world.box(0, 1.32, 0, 2.8, 0.18, 0.16, "#edc295", 0.2, prop);
      world.box(0, 1.32, 0, 0.16, 0.18, 2.8, "#edc295", 0.2, prop);
    }
    set.visible = false;
    return { set, rails, prop };
  });
  let hole = 0,
    strokes = 0,
    total = 0,
    power = 0,
    angle = 0,
    spin = 0,
    complete = false;
  let wait = 0,
    message = "";
  const par = 33 + level * 3;
  let seat = 0;
  const scores = [0, 0];
  function start() {
    const { from, cup } = layout[hole];
    obstacleSets.forEach(({ set }, i) => {
      set.visible = i === hole;
    });
    marker.position.set(cup[0], 0, cup[1]);
    ball.position.set(from[0], 0, from[1]);
    ball.velocity.set(0, 0, 0);
    marble.position.set(from[0], y + radius, from[1]);
    angle = Math.atan2(cup[0] - from[0], from[1] - cup[1]);
    strokes = 0;
    wait = 0;
    message = "Read the bank angles and play toward the flag.";
  }
  function next() {
    if (world.local) {
      scores[seat] = total;
      seat = 1 - seat;
      total = scores[seat];
      if (seat) {
        start();
        return;
      }
      if (hole === layout.length - 1) {
        const [a, b] = scores;
        complete = true;
        world.end({
          won: a < b,
          score: Math.round(clamp(88 + (par - a) * 6, 0, 100)),
          detail: `P1 ${a} strokes · P2 ${b}. ${a === b ? "Draw" : a < b ? "P1 wins" : "P2 wins"}.`,
        });
        return;
      }
    }
    if (hole === layout.length - 1) {
      complete = true;
      world.end({
        won: total <= par,
        score: Math.round(clamp(88 + (par - total) * 6, 0, 100)),
        detail: `You finished nine holes in ${total} strokes. Course par is ${par}.`,
      });
    } else {
      hole++;
      start();
    }
  }
  function rails() {
    for (const block of obstacleSets[hole].rails) {
      const dx = ball.position.x - block.x,
        dz = ball.position.z - block.z;
      const tx = block.w / 2 + radius - Math.abs(dx),
        tz = block.d / 2 + radius - Math.abs(dz);
      if (tx <= 0 || tz <= 0) continue;
      if (tx < tz) {
        ball.position.x += Math.sign(dx || 1) * tx;
        ball.velocity.x = Math.sign(dx || 1) * Math.abs(ball.velocity.x) * 0.83;
      } else {
        ball.position.z += Math.sign(dz || 1) * tz;
        ball.velocity.z = Math.sign(dz || 1) * Math.abs(ball.velocity.z) * 0.83;
      }
    }
  }
  world.view(v(0, 16.8, 16.5), v(0, 0.87, 0));
  start();
  return {
    update(dt, input) {
      if (complete) return;
      if (wait) {
        wait -= dt;
        if (wait <= 0) next();
        return;
      }
      spin += dt;
      const rotating = hole > 0 || level > 0;
      const prop = obstacleSets[hole].prop;
      const rate = 1 + (hole % 3) * 0.37 + level * 0.22;
      prop.rotation.y = spin * rate;
      const moving = ball.velocity.lengthSq() > 0.02;
      if (moving) {
        const step = dt / 4;
        for (let tick = 0; tick < 4; tick++) {
          ball.position.addScaledVector(ball.velocity, step);
          ball.velocity.multiplyScalar(Math.exp(-1.02 * step));
          if (level > 0 && Math.abs(ball.position.x) > 3.45)
            ball.velocity.x += -Math.sign(ball.position.x) * step * 0.47;
          rail(ball, width - radius, length - radius, 0.81);
          rails();
          if (rotating) {
            for (let arm = 0; arm < 4; arm++)
              for (const d of [0.51, 1.02, 1.34]) {
                const phase = spin * rate + (arm * Math.PI) / 2;
                hazard.position.set(
                  prop.position.x + Math.cos(phase) * d,
                  0,
                  prop.position.z - Math.sin(phase) * d,
                );
                hazard.velocity.set(
                  -Math.sin(phase) * rate * d,
                  0,
                  -Math.cos(phase) * rate * d,
                );
                bounceDiscs(ball, hazard, 0.29, 0.77, true);
              }
          }
          const close = ball.position.distanceTo(
            v(marker.position.x, 0, marker.position.z),
          );
          if (close < 0.39 && ball.velocity.lengthSq() < 9) {
            ball.velocity.set(0, 0, 0);
            world.sound("collect");
            message = `Hole ${hole + 1} finished in ${strokes} strokes.`;
            wait = 0.73;
            break;
          }
        }
      } else {
        ball.velocity.set(0, 0, 0);
        if (strokes >= 12) {
          message = "Stroke limit reached. Moving to the next hole.";
          total++;
          wait = 0.73;
          return;
        }
        angle += axis(input, "right", "left") * dt * 1.6;
        if (input.clicked || input.pressed.has("special")) {
          const at = input.pressed.has("special")
            ? marker.position
            : world.aim(input, y);
          if (at)
            angle = Math.atan2(at.x - ball.position.x, ball.position.z - at.z);
        }
        if (input.held.has("action")) power = Math.min(1, power + dt * 1.04);
        if (
          input.released.has("action") ||
          (input.pressed.has("action") && !input.held.has("action"))
        ) {
          ball.velocity
            .set(Math.sin(angle), 0, -Math.cos(angle))
            .multiplyScalar(3.2 + 14.8 * power);
          strokes++;
          total++;
          power = 0;
          world.sound("hit");
        }
      }
      marble.position.set(ball.position.x, y + radius, ball.position.z);
      const dir = v(Math.sin(angle), 0, -Math.cos(angle));
      pointer.visible = !moving;
      pointer.position.set(
        ball.position.x + dir.x * 0.97,
        y + 0.07,
        ball.position.z + dir.z * 0.97,
      );
      pointer.scale.y = 1.4;
      pointer.quaternion.setFromUnitVectors(floorAngle, dir);
    },
    frame: () => ({
      instruction: message,
      stats: [
        ["Hole", `${hole + 1} / 9`],
        [
          world.local ? "P" + (seat + 1) + " putting" : "Strokes",
          world.local
            ? scores.map((n, i) => (i === seat ? total : n)).join(" – ")
            : total,
        ],
        ["Course par", par],
        ["Power", Math.round(power * 100) + "%"],
        ["Aim", Math.round(((angle * 180) / Math.PI) % 360) + "°"],
      ],
      progress: hole / 9,
    }),
  };
};
