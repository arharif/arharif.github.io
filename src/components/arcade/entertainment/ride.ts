import * as T from "three";
import { axis, clamp, approach, random, tree, v, type Setup } from "./world";

export const setupRide: Setup = (world, game, level) => {
  world.light(
    ["#8fb9cb", "#caa891", "#879cb2"][level],
    "#4a645b",
    "#f2e9d5",
    0.012,
    3.1,
  );
  let retries = 2,
    checkpoint = 0;
  const finish = 150 + level * 25;
  const path = (s: number) =>
    Math.sin(s / (18 - level * 3)) * 6 + Math.sin(s / 35) * 4;
  const height = (s: number) =>
    28 - s * 0.12 + Math.sin(s * 0.13) * 1.25 + Math.sin(s * 0.34) * 0.33;
  const rng = random(97);
  const trail: number[] = [],
    indices: number[] = [];
  for (let s = -8; s <= finish + 10; s += 2) {
    const idx = trail.length / 3;
    for (const offset of [-45, -15, -3.5, 3.5, 15, 45]) {
      const side = Math.abs(offset) > 4 ? Math.sin(s * 0.13 + offset) * 2.4 : 0;
      trail.push(path(s) + offset, height(s) + side, -s);
    }
    if (idx >= 6)
      for (let i = 0; i < 5; i++)
        indices.push(
          idx + i,
          idx + i - 6,
          idx + i + 1,
          idx + i + 1,
          idx + i - 6,
          idx + i - 5,
        );
    if (s % 4 === 0)
      for (const side of [-1, 1]) {
        const treeOffset = side * (5 + rng() * 28);
        if (rng() > 0.19)
          tree(
            world,
            path(s) + treeOffset,
            -s,
            height(s),
            0.9 + rng() * 1.8,
            ["#235853", "#39836c", "#386957"][Math.floor(rng() * 3)],
          );
      }
  }
  const full = new T.BufferGeometry().setAttribute(
    "position",
    new T.Float32BufferAttribute(trail, 3),
  );
  const palette = ["#427459", "#96623e"];
  full.setIndex(indices);
  full.computeVertexNormals();
  const terrainIndices: [number[], number[]] = [[], []];
  for (let i = 0; i < indices.length; i += 30)
    for (let j = 0; j < 5; j++)
      terrainIndices[j === 2 ? 1 : 0].push(
        ...indices.slice(i + j * 6, i + j * 6 + 6),
      );
  terrainIndices.forEach((list, i) => {
    const geo = full.clone();
    geo.setIndex(list);
    world.mesh("terrain" + i, () => geo, palette[i]).material.side =
      T.DoubleSide;
  });
  full.dispose();
  for (let x = -145; x <= 135; x += 20) {
    const peak = world.mesh(
      "mountain",
      () => new T.ConeGeometry(1, 1, 5),
      "#697b87",
    );
    peak.position.set(x, 8, -finish * 0.83 + rng() * 145);
    peak.scale.set(13 + rng() * 24, 33 + rng() * 54, 21 + rng() * 16);
  }
  const obstacles = Array.from({ length: 10 + level * 4 }, (_, i) => {
    const s = 15 + (i * (finish - 26)) / (10 + level * 4);
    const offset = (rng() - 0.5) * 4.9;
    const log = i % 3 === 0;
    if (log)
      world.cylinder(
        path(s) + offset,
        height(s) + 0.16,
        -s,
        0.19,
        2.1,
        "#573c34",
      ).rotation.z = Math.PI / 2;
    else
      world.gem(
        path(s) + offset,
        height(s) + 0.28,
        -s,
        0.52,
        "#776a64",
      ).rotation.x = 0.5;
    return { s, offset, log, past: false };
  });
  for (const x of [-3.3, 3.3])
    world.box(
      path(finish) + x,
      height(finish) + 1.6,
      -finish,
      0.22,
      3.2,
      0.28,
      "#ffeab2",
    );
  world.box(
    path(finish),
    height(finish) + 3,
    -finish,
    6.8,
    0.4,
    0.28,
    "#eb824a",
    0.24,
  );
  const bike = world.group(0, 0, 0),
    wheels = [-0.92, 0.94].map((z) => world.group(0, 0.38, z, bike));
  wheels.forEach((wheel) => {
    world.cylinder(0, 0, 0, 0.4, 0.12, "#1d2636", 0, wheel).rotation.z =
      Math.PI / 2;
    const rim = world.ring(0, 0, 0, 0.3, "#c3d4ce", wheel);
    rim.rotation.y = Math.PI / 2;
    for (let i = 0; i < 5; i++)
      world.line(
        v(0, 0, 0),
        v(0, Math.sin(i * 1.256) * 0.3, Math.cos(i * 1.256) * 0.3),
        0.013,
        "#b5c1ba",
        0,
        wheel,
      );
  });
  const links = [
    [v(0, 0.39, 0.94), v(0, 0.92, 0.19)],
    [v(0, 0.39, 0.94), v(0, 0.52, -0.2)],
    [v(0, 0.92, 0.19), v(0, 0.52, -0.2)],
    [v(0, 0.52, -0.2), v(0, 1.08, -0.66)],
    [v(0, 1.08, -0.66), v(0, 0.39, -0.92)],
  ];
  links.forEach(([a, b]) => world.line(a, b, 0.06, "#fa9c46", 0, bike));
  world.box(0, 1.01, 0.21, 0.25, 0.09, 0.34, "#302943", 0, bike);
  world.box(0, 1.14, -0.69, 0.68, 0.07, 0.08, "#2c3c46", 0, bike);
  world.line(v(0, 1.18, 0.25), v(0, 1.59, -0.36), 0.17, "#fac06f", 0, bike);
  world.ball(0, 1.78, -0.43, 0.22, "#edf9e2", 0, bike);
  for (const x of [-0.31, 0.31])
    world.line(
      v(x * 0.47, 1.54, -0.27),
      v(x, 1.13, -0.69),
      0.08,
      "#e49161",
      0,
      bike,
    );
  let course = 0,
    speed = 6,
    offset = 0,
    balance = 1,
    time = 0,
    lift = 0,
    cooldown = 0,
    pitch = 0;
  function camera(dt: number) {
    world.view(
      v(path(course) + offset * 0.5, height(course) + 4.8, -course + 6.8),
      v(path(course + 9), height(course + 8) + 0.3, -course - 8),
      dt,
    );
  }
  bike.position.set(path(0), height(0), 0);
  camera(1);
  return {
    update(dt, input) {
      const lead = axis(input, "up", "down");
      time += dt;
      const pedal = input.held.has("up"),
        brake = input.held.has("special");
      const steer = axis(input, "right", "left");
      if (input.pressed.has("action") && cooldown <= 0) {
        lift = 0.49;
        cooldown = 0.84;
      }
      cooldown -= dt;
      lift = Math.max(0, lift - dt);
      pitch = approach(pitch, lead * 0.24 + (lift ? -0.55 : 0), dt * 2.8);
      speed = clamp(
        speed + (brake ? -22 : 2.9 + Number(pedal) * 3.5) * dt,
        3,
        19 + level * 2,
      );
      course += speed * dt;
      offset += steer * dt * (2.25 + speed * 0.14);
      if (Math.abs(offset) > 3.4) {
        speed *= Math.exp(-dt * 1.6);
        balance -= dt * 0.32;
      }
      offset = clamp(offset, -5.6, 5.6);
      for (const hazard of obstacles)
        if (!hazard.past && course > hazard.s - 0.42) {
          hazard.past = true;
          if (
            Math.abs(offset - hazard.offset) < (hazard.log ? 1.15 : 0.66) &&
            !lift
          ) {
            balance -= 0.22;
            speed *= 0.62;
            world.sound("hit");
          }
        }
      if (Math.abs(offset) < 2.6 && speed < 13)
        balance = Math.min(1, balance + dt * 0.07);
      bike.position.set(
        path(course) + offset,
        height(course) + (lift ? Math.sin((lift / 0.49) * Math.PI) * 0.44 : 0),
        -course,
      );
      bike.rotation.set(
        pitch,
        Math.atan2(path(course) - path(course + 1), 1),
        -steer * 0.27,
      );
      wheels.forEach((wheel) => {
        wheel.rotation.x -= speed * dt * 2.8;
      });
      if (balance > 0 && course < finish)
        checkpoint = Math.floor(course / 50) * 50;
      if (balance <= 0 && retries > 0 && time < 105) {
        retries--;
        time += 5;
        balance = 1;
        course = checkpoint;
        offset = 0;
        speed = 4;
        lift = 0;
        for (const hazard of obstacles) hazard.past = hazard.s <= checkpoint;
        bike.position.set(path(course), height(course), -course);
      }
      camera(dt);
      if (course >= finish || balance <= 0 || time >= 110)
        world.end({
          won: course >= finish,
          score: Math.round(
            clamp(course / finish, 0, 1) * (70 + 30 * clamp(balance, 0, 1)),
          ),
          detail:
            course >= finish
              ? `Descent finished in ${time.toFixed(1)} seconds.`
              : "The descent ended before the ridge gate.",
        });
    },
    frame: () => ({
      instruction:
        "Brake for rough terrain and lift the front wheel over logs.",
      stats: [
        ["Speed", Math.round(speed * 3.6) + " km/h"],
        ["Recoveries", retries + " · " + checkpoint + " m"],
        ["Balance", Math.round(clamp(balance, 0, 1) * 100) + "%"],
        ["To finish", Math.max(0, Math.ceil(finish - course)) + " m"],
      ],
      progress: clamp(course / finish, 0, 1),
    }),
  };
};
