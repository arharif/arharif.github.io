import { sign } from "./interiors";
import { approach, axis, clamp, figure, random, v, type Setup } from "./world";

const courses = [
  [
    [0, 0, 8],
    [7, 0.45, 4, 1],
    [13.4, 0.9, 6],
    [20.4, 0.45, 4, 2],
    [27, 1.25, 7],
    [34.3, 1.55, 4, 1],
    [41, 2, 7],
  ],
  [
    [0, 0, 8],
    [7.5, 0.65, 4, 1],
    [14, 1.35, 6],
    [21, 2.1, 4, 2],
    [27.2, 1.35, 5],
    [34, 2.15, 4, 1],
    [40.2, 2.9, 4, 2],
    [47, 2.3, 7],
  ],
  [
    [0, 0, 8],
    [7.5, 0.85, 4, 1],
    [14.5, 1.75, 6],
    [21, 2.55, 4, 2],
    [27, 1.9, 4, 1],
    [33.5, 2.7, 5],
    [39.9, 3.6, 4, 2],
    [46.1, 4.4, 4, 1],
    [53.5, 4.9, 7],
  ],
];
const phases = ["#e5ac62", "#5ce5d7"];

export const setupClockwork: Setup = (world, _game, level) => {
  const skyline = ["#343353", "#50394b", "#242c50"][level];
  world.light(skyline, "#6a4845", "#eae3f8", 0.012, 2.8);
  world.stars(425, 145, 113 + level, "#e6c4a5");
  const rng = random(1218 + level);
  const course = courses[level];
  const endX = course[course.length - 1][0];
  for (let x = -14; x < endX + 18; x += 3.3) {
    const z = -10.5 - rng() * 16,
      h = 5 + rng() * 16;
    world.box(
      x,
      h / 2 - 10,
      z,
      2 + rng() * 1.5,
      h,
      3.4,
      rng() > 0.5 ? "#685169" : "#87647a",
    );
    world.box(x, h - 10, z, 1.7, 1.45, 1.95, "#6e545d");
    for (let y = -6; y < h - 11.4; y += 1.3)
      world.box(x, y, z + 1.71, 1.12, 0.42, 0.05, "#e2a479", 0.38);
  }
  const gears = [2.5, 18, 32, 44].map((x, index) => {
    const r = 2.05 + (index % 2) * 0.6;
    const clock = world.group(x, 2.5 + (index % 2) * 1.5, -4.9);
    const face = world.cylinder(0, 0, -0.11, r, 0.29, "#645163", 0, clock);
    face.rotation.x = Math.PI / 2;
    world.ring(0, 0, 0.095, r * 0.93, "#d99a66", clock);
    for (let i = 0; i < 12; i++) {
      const angle = (i * Math.PI) / 6;
      const spoke = world.box(
        Math.sin(angle) * r * 0.77,
        Math.cos(angle) * r * 0.77,
        0.12,
        0.06,
        0.23,
        0.04,
        "#ffd4a2",
        0.33,
        clock,
      );
      spoke.rotation.z = -angle;
    }
    const hands = world.group(0, 0, 0.16, clock);
    world.box(0, r * 0.31, 0.02, 0.095, r * 0.66, 0.045, "#eaa975", 0.5, hands);
    world.box(
      r * -0.21,
      0,
      0.015,
      r * 0.48,
      0.105,
      0.045,
      "#fed5a6",
      0.44,
      hands,
    );
    world.ball(0, 0, 0.065, 0.12, "#ffe6bb", 0.49, hands);
    return hands;
  });
  const roofs = course.map(([x, y, w, phase = 0], index, route) => {
    const color = phases[phase - 1] || "#c69674";
    const solid = world.group(x, y, 0);
    const outline = world.group(x, y, 0);
    world.box(0, -0.26, 0, w, 0.52, 3, color, phase ? 0.14 : 0, solid);
    world.box(
      0,
      -0.13,
      1.48,
      w - 0.15,
      0.12,
      0.05,
      phase ? color : "#ffd29f",
      0.44,
      solid,
    );
    if (phase) {
      for (const offset of [-1.4, 1.4])
        world.line(
          v(-w / 2, -0.24, offset),
          v(w / 2, -0.24, offset),
          0.022,
          color,
          0.3,
          outline,
        );
    } else {
      world.box(x, y - 5, -0.25, w - 0.55, 9, 2.3, "#775768");
      for (let p = -w / 2 + 0.62; p < w / 2 - 0.4; p += 1.1)
        world.box(x + p, y - 1.45, 0.94, 0.43, 0.76, 0.05, "#eab082", 0.38);
    }
    const seal =
      !phase && index > 0 && index !== route.length - 1
        ? world.gem(x, y + 0.86, 0, 0.42, "#fed886")
        : null;
    return { x, base: x, y, w, phase, solid, outline, seal };
  });
  const last = roofs[roofs.length - 1];
  for (const side of [-1, 1])
    world.box(
      last.x + side * 0.93,
      last.y + 1.09,
      -0.48,
      0.18,
      2.18,
      0.66,
      "#78cabe",
      0.16,
    );
  sign(world, "DISPATCH", last.x, last.y + 2.26, -0.42, "#bdf8d6", 2.4);
  const courier = figure(world, 0, 0, "#77dbd1");
  world.box(0, 0.89, -0.36, 0.51, 0.55, 0.33, "#d99162", 0.05, courier.actor);
  const position = courier.actor.position;
  const seals = roofs.filter((roof) => roof.seal).length;
  let solidPhase = 1,
    grounded = true,
    speed = 0,
    fall = 0,
    elapsed = 0,
    hearts = 3,
    collected = 0;
  let checkpoint = roofs[0];
  let message = "";
  const limit = 94 - level * 5;
  function setBridges() {
    for (const roof of roofs) {
      roof.solid.visible = roof.phase === 0 || roof.phase === solidPhase;
      roof.outline.visible = !roof.solid.visible;
    }
  }
  setBridges();
  const camera = (dt: number) =>
    world.view(
      v(position.x + 2, 5.4 + Math.max(0, position.y) * 0.65, 10.8),
      v(position.x + 2.6, 1.15 + Math.max(0, position.y) * 0.75, -0.68),
      dt,
      5,
    );
  camera(1);
  return {
    update(dt, input) {
      elapsed += dt;
      for (const roof of roofs)
        if (roof.phase) {
          const prior = roof.x;
          roof.x =
            roof.base +
            Math.sin(elapsed * (1.1 + level * 0.18) + roof.base) *
              (0.2 + level * 0.06);
          roof.solid.position.x = roof.outline.position.x = roof.x;
          if (
            grounded &&
            roof.solid.visible &&
            position.y === roof.y &&
            Math.abs(position.x - prior) < roof.w / 2 + 0.17
          )
            position.x += roof.x - prior;
        }
      if (input.pressed.has("special")) {
        solidPhase = 3 - solidPhase;
        setBridges();
        world.sound("collect");
      }
      const direction = axis(input, "right", "left");
      speed = approach(speed, direction * 7.5, dt * (grounded ? 45 : 28));
      if (direction) courier.actor.rotation.y = (direction * Math.PI) / 2;
      const previous = position.y;
      if (grounded && input.pressed.has("action")) {
        fall = 9.6;
        grounded = false;
        world.sound("collect");
      }
      position.x = clamp(position.x + speed * dt, -4.2, endX + 3.9);
      fall -= dt * (fall > 0 && input.held.has("action") ? 19 : 29);
      position.y += fall * dt;
      grounded = false;
      for (const roof of roofs) {
        if (
          roof.solid.visible &&
          Math.abs(roof.x - position.x) < roof.w / 2 + 0.17 &&
          fall <= 0 &&
          previous >= roof.y - 0.025 &&
          position.y <= roof.y
        ) {
          position.y = roof.y;
          fall = 0;
          grounded = true;
          if (!roof.phase && roof.x > checkpoint.x && roof !== last)
            checkpoint = roof;
        }
        if (roof.seal?.visible) {
          roof.seal.rotation.y += dt * 1.65;
          if (
            Math.abs(position.x - roof.x) < 0.65 &&
            Math.abs(position.y - roof.y) < 0.92
          ) {
            roof.seal.visible = false;
            collected++;
            world.sound("collect");
          }
        }
      }
      if (position.y < -6) {
        hearts--;
        speed = fall = 0;
        grounded = true;
        position.set(checkpoint.x, checkpoint.y, 0);
        message = "Returned to the last solid rooftop.";
        world.sound("hit");
      }
      courier.animate(elapsed, grounded ? Math.abs(speed) : 0);
      if (!world.reducedMotion)
        gears.forEach((hands, index) => {
          hands.rotation.z = -elapsed * (0.11 + index * 0.028);
        });
      camera(dt);
      const atGate = grounded && Math.abs(position.x - endX) < 0.95;
      const won = atGate && collected === seals;
      if (atGate && !won) message = "Dispatch needs every rooftop seal.";
      if (won || hearts <= 0 || elapsed >= limit)
        world.end({
          won,
          score: won ? 76 + hearts * 8 : Math.round((70 * collected) / seals),
          detail: won
            ? "Dispatch delivered with every seal intact."
            : "Dispatch missed. Use the solid rooftops as checkpoints.",
        });
    },
    frame: () => ({
      instruction:
        message ||
        "Collect the rooftop seals. Shift swaps amber and teal bridges.",
      stats: [
        ["Bridge", solidPhase === 1 ? "Amber" : "Teal"],
        ["Seals", `${collected}/${seals}`],
        ["Hearts", hearts],
        ["Time", Math.max(0, Math.ceil(limit - elapsed)) + " s"],
      ],
      progress: clamp(position.x / endX, 0, 1),
    }),
  };
};
