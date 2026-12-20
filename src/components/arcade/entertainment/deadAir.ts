import {
  beacon,
  followRoom,
  roomFloor,
  sign,
  walk,
  type Fixture,
} from "./interiors";
import { clamp, distance, v, type Setup } from "./world";

const frequencies = [88, 94, 103, 108];
const receiverSites = [
  [
    [-7, 3],
    [7, -3],
    [-6, -6],
  ],
  [
    [-7, 3],
    [-7, -5],
    [6, -6],
    [8, 5],
  ],
  [
    [-7, 3],
    [-8, -7],
    [0, -7],
    [8, -6],
    [8, 5],
  ],
];
const obstacles: Fixture[][] = [
  [
    { x: 0, z: -3, w: 3.8, d: 1.2 },
    { x: 3, z: 2, w: 1.2, d: 4 },
  ],
  [
    { x: -2.6, z: -2.8, w: 1.3, d: 5.8 },
    { x: 4.4, z: 0.6, w: 6.3, d: 1.2 },
  ],
  [
    { x: -3.5, z: -1.4, w: 1.4, d: 5.2 },
    { x: 3.5, z: -3.5, w: 1.4, d: 5.2 },
    { x: 3.9, z: 3, w: 4.2, d: 1.4 },
  ],
];

export const setupDeadAir: Setup = (world, _game, level) => {
  const width = 24,
    depth = 21;
  world.light("#161c32", "#423754", "#899fc4", 0.027, 1.1);
  roomFloor(world, width, depth, "#39374b", "#514961");
  world.box(0, 1.65, -10.42, 24, 3.3, 0.3, "#504360");
  for (const side of [-1, 1]) {
    world.box(side * 11.86, 0.96, 0, 0.28, 1.92, 21, "#504360");
    for (let z = -8; z < 10; z += 3.5)
      world.box(side * 11.62, 0.93, z, 0.24, 0.15, 1.6, "#82b6c9", 0.33);
  }
  for (let x = -10; x <= 10; x += 2) {
    world.box(x, 1.81, -10.21, 1.72, 2.4, 0.15, "#201d35");
    world.box(x, 2.22, -10.1, 1.15, 0.67, 0.08, "#7582a4", 0.25);
  }
  sign(world, "NIGHT TRANSMISSIONS", 0, 3.23, -10.12, "#bacbff", 5);
  for (const f of obstacles[level]) {
    world.box(f.x, 0.75, f.z, f.w, 1.5, f.d, "#4e4359");
    world.box(f.x, 1.51, f.z, f.w + 0.12, 0.11, f.d + 0.12, "#65526b");
    world.box(f.x, 0.93, f.z + f.d / 2, f.w * 0.7, 0.11, 0.07, "#8486bd", 0.25);
  }

  const exit = v(-7, 0, 7);
  const safe = [exit, v(0, 0, 4.5), v(0, 0, -5.8)];
  for (const pool of safe) {
    const ring = world.ring(pool.x, 0.03, pool.z, 2.05, "#e5a676");
    ring.rotation.x = -Math.PI / 2;
    world.cylinder(pool.x + 1.48, 0.7, pool.z, 0.12, 1.4, "#794d5b");
    world.ball(pool.x + 1.48, 1.48, pool.z, 0.24, "#ffbc7d", 0.85);
    beacon(world, pool.x, pool.z, "#ffb885", 36);
  }
  sign(world, "STREET EXIT", exit.x, 1.95, exit.z + 0.95, "#ffd3aa", 2.3);
  const runner = walk(
    world,
    exit.x,
    exit.z - 0.7,
    "#bdabd0",
    obstacles[level],
    width,
    depth,
  );
  const lantern = beacon(
    world,
    runner.position.x,
    runner.position.z,
    "#bddbff",
    26,
  );
  const receivers = receiverSites[level].map(([x, z], index) => {
    const stand = world.group(x, 0, z);
    world.box(0, 0.51, 0, 1.05, 1, 0.72, "#665372", 0, stand);
    world.box(0, 0.92, 0.39, 0.89, 0.27, 0.08, "#322c41", 0, stand);
    for (let mark = -3; mark <= 3; mark++)
      world.box(
        mark * 0.09,
        0.96,
        0.444,
        0.022,
        0.08,
        0.02,
        "#a0d8eb",
        0.57,
        stand,
      );
    const signal = world.gem(0, 1.22, 0, 0.24, "#9aaafa", stand);
    world.line(
      v(-0.3, 1.02, 0),
      v(-0.55, 1.66, 0.05),
      0.025,
      "#b8c5df",
      0.19,
      stand,
    );
    sign(world, "RX " + (index + 1), x, 1.87, z - 0.42, "#b3d4fb", 1.18);
    return {
      stand,
      signal,
      frequency: 0,
      goal: 1 + ((index + level) % 3),
      tuned: false,
    };
  });
  let lit = true,
    battery = 1,
    fear = 0,
    clock = 0,
    tuned = 0,
    near = -1;
  const limit = 110 - level * 8;
  followRoom(world, runner.position, 1, 12.9, 8.5);
  return {
    update(dt, input) {
      clock += dt;
      runner.move(dt, input, clock, 4.65);
      const sheltered = safe.some(
        (pool) => distance(pool, runner.position) < 2.1,
      );
      if (input.pressed.has("special")) lit = !lit;
      battery = clamp(
        battery + dt * (sheltered ? 0.27 : lit ? -0.043 - level * 0.009 : 0),
        0,
        1,
      );
      if (battery <= 0) lit = false;
      lantern.position.set(runner.position.x, 1.39, runner.position.z);
      lantern.intensity = lit ? 24 + 12 * battery : 0;
      fear = clamp(
        fear + dt * (sheltered ? -0.35 : lit ? -0.12 : 0.095 + level * 0.022),
        0,
        1,
      );
      near = receivers.findIndex(
        (rx) => distance(rx.stand.position, runner.position) < 1.63,
      );
      const active = receivers[near];
      if (active && !active.tuned && input.pressed.has("action")) {
        active.frequency = (active.frequency + 1) % frequencies.length;
        if (active.frequency === active.goal) {
          active.tuned = true;
          active.signal.material = world.material("#8ffcce", 0.67);
          tuned++;
          world.sound("collect");
        } else world.sound("hit");
      }
      for (const rx of receivers)
        rx.signal.rotation.y += dt * (rx.tuned ? 0.45 : 1.8);
      followRoom(world, runner.position, dt, 12.9, 8.5);
      const won =
        tuned === receivers.length && distance(runner.position, exit) < 1.45;
      if (won || fear >= 1 || clock >= limit)
        world.end({
          won,
          score: won
            ? Math.round(80 + 20 * (1 - clock / limit))
            : Math.round((65 * tuned) / receivers.length),
          detail: won
            ? "The final broadcast is clear. You made it back to the street."
            : "The signal went silent. Rest under the amber lamps between receivers.",
        });
    },
    frame() {
      const active = receivers[near];
      let instruction =
        "Find the receivers. Stop under amber lamps to recharge and steady your nerves.";
      if (tuned === receivers.length)
        instruction = "Broadcast recovered. Return to the street exit.";
      else if (active?.tuned)
        instruction = "Receiver locked. Continue to the next signal.";
      else if (active)
        instruction = `Receiver ${near + 1} · Space cycles the dial. Target ${frequencies[active.goal]} MHz.`;
      return {
        instruction:
          instruction +
          " · " +
          (() => {
            const target =
              receivers
                .filter((r) => !r.tuned)
                .map((r) => r.stand.position)
                .sort(
                  (a, b) =>
                    distance(a, runner.position) - distance(b, runner.position),
                )[0] ?? exit;
            const dx = target.x - runner.position.x,
              dz = target.z - runner.position.z;
            return (
              Math.round(Math.hypot(dx, dz)) +
              " m " +
              (Math.abs(dx) > Math.abs(dz)
                ? dx < 0
                  ? "west"
                  : "east"
                : dz < 0
                  ? "north"
                  : "south")
            );
          })(),
        stats: [
          ["Signal", `${tuned}/${receivers.length}`],
          ["Frequency", active ? frequencies[active.frequency] + " MHz" : "—"],
          ["Lantern", lit ? "On" : "Off"],
          ["Battery", Math.round(battery * 100) + "%"],
          ["Dread", Math.round(fear * 100) + "%"],
          ["Time", Math.max(0, Math.ceil(limit - clock)) + " s"],
        ],
        progress: tuned / receivers.length,
      };
    },
  };
};
