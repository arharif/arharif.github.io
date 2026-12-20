import { PointLight, type Group } from "three";
import {
  beacon,
  clearance,
  followRoom,
  roomFloor,
  sign,
  walk,
  type Fixture,
} from "./interiors";
import { clamp, distance, v, type Setup } from "./world";

const layouts = [
  [
    "...R....E",
    ".##...##.",
    ".....#..G",
    ".#.#.#.#.",
    ".#...#...",
    ".###...#.",
    "S...R...R",
  ],
  [
    "R.......E",
    ".##.#.##.",
    "G...#..R.",
    ".#.##.##.",
    ".....G...",
    ".###....#",
    "SR......R",
  ],
  [
    "R...G...E",
    ".##...##.",
    "...R#...R",
    ".#.##.#..",
    ".......G.",
    "##.##.###",
    "S.......R",
  ],
];

export const setupLockdown: Setup = (world, _game, level) => {
  const layout = layouts[level];
  const width = layout[0].length,
    depth = layout.length,
    size = 3.55;
  const center = (index: number) =>
    v(
      ((index % width) - (width - 1) / 2) * size,
      0,
      (Math.floor(index / width) - (depth - 1) / 2) * size,
    );
  const doors = layout.join("").split("");
  const fixtures: Fixture[] = [];
  const relays: {
    index: number;
    lit: boolean;
    lamp: ReturnType<typeof world.gem>;
  }[] = [];
  const sentinels: {
    robot: Group;
    home: number;
    target: number;
    route: number;
  }[] = [];
  world.light("#182222", "#303033", "#94c5d0", 0.028, 1.65);
  roomFloor(world, width * size, depth * size, "#343c40", "#586269");
  world.box((-width * size) / 2, 1.2, 0, 0.38, 2.4, depth * size, "#384b50");
  world.box(0, 1.2, (-depth * size) / 2, width * size, 2.4, 0.38, "#384b50");
  sign(
    world,
    "LOCKDOWN RELAY",
    (-width * size) / 2 + 4.2,
    2.74,
    (-depth * size) / 2 + 0.2,
    "#92d9d1",
    5,
  );
  for (let index = 0; index < doors.length; index++) {
    const tile = doors[index];
    const { x, z } = center(index);
    if (tile === "#") {
      fixtures.push({ x, z, w: size, d: size });
      world.box(x, 1.12, z, size - 0.018, 2.24, size - 0.018, "#45535a");
      world.box(x, 2.27, z, size - 0.16, 0.11, size - 0.16, "#65737a");
      world.box(
        x,
        0.82,
        z + size / 2,
        size - 0.38,
        0.12,
        0.06,
        "#d38b62",
        0.32,
      );
      for (const offset of [-0.94, 0.94]) {
        world.box(x + offset, 1.4, z + size / 2, 0.23, 0.65, 0.09, "#1f2c33");
        world.box(
          x + offset,
          1.4,
          z + size / 2 + 0.04,
          0.08,
          0.43,
          0.06,
          "#9ad5e4",
          0.53,
        );
      }
    } else if (tile === "R") {
      world.box(x, 0.34, z, 1.05, 0.67, 1.05, "#587d80");
      const lamp = world.gem(x, 0.97, z, 0.4, "#ff9a70");
      const band = world.ring(x, 0.02, z, 0.96, "#ffc188");
      band.rotation.x = -Math.PI / 2;
      relays.push({ index, lit: false, lamp });
    } else if (tile === "G") {
      const robot = world.group(x, 0, z);
      world.cylinder(0, 0.51, 0, 0.56, 0.91, "#94736b", 0, robot);
      world.box(0, 0.92, 0.4, 0.8, 0.2, 0.46, "#ff7a6f", 0.65, robot);
      const lamp = new PointLight("#ec665b", 12, 5, 2);
      robot.add(lamp);
      lamp.position.set(0, 1.08, 0.65);
      sentinels.push({ robot, home: index, target: index, route: index });
    }
  }
  const start = center(doors.indexOf("S"));
  const exit = center(doors.indexOf("E"));
  world.box(exit.x - 1.02, 1.45, exit.z - 0.5, 0.22, 2.9, 0.48, "#53777c");
  world.box(exit.x + 1.02, 1.45, exit.z - 0.5, 0.22, 2.9, 0.48, "#53777c");
  sign(world, "LIFT", exit.x, 2.94, exit.z - 0.47, "#95d9df", 2.1);
  beacon(world, exit.x, exit.z, "#7ce5e9", 27);
  for (const p of [
    start,
    center(relays[0].index),
    center(relays[relays.length - 1].index),
  ])
    beacon(world, p.x, p.z, "#85d0d0");
  const operative = walk(
    world,
    start.x,
    start.z,
    "#85c9d0",
    fixtures,
    width * size,
    depth * size,
  );
  const device = world.gem(0, 0.23, 0, 0.24, "#f8cd79");
  device.visible = false;
  let clock = 0,
    activated = 0,
    detection = 0,
    scans = 0,
    decoys = 4 - level,
    lure = 0,
    repath = 0;
  let message = "";
  const cell = (p: { x: number; z: number }) => {
    const col = clamp(Math.round(p.x / size + (width - 1) / 2), 0, width - 1);
    const row = clamp(Math.round(p.z / size + (depth - 1) / 2), 0, depth - 1);
    return row * width + col;
  };
  const nextCell = (from: number, to: number) => {
    const seen = new Set([from]),
      queue = [{ index: from, first: from }];
    for (let cursor = 0; cursor < queue.length; cursor++) {
      const { index, first } = queue[cursor];
      if (index === to) return first;
      const adjacent = [index + width, index - width];
      if (index % width > 0) adjacent.push(index - 1);
      if (index % width < width - 1) adjacent.push(index + 1);
      for (const next of adjacent) {
        if (!doors[next] || doors[next] === "#" || seen.has(next)) continue;
        seen.add(next);
        queue.push({ index: next, first: index === from ? next : first });
      }
    }
    return from;
  };
  function visible(from: typeof start, to: typeof start) {
    if (distance(from, to) > 6.15 + 0.65 * level) return false;
    for (let step = 1; step <= 7; step++) {
      const fraction = step / 8;
      if (
        !clearance(
          from.x + (to.x - from.x) * fraction,
          from.z + (to.z - from.z) * fraction,
          fixtures,
          0,
        )
      )
        return false;
    }
    return true;
  }
  followRoom(world, operative.position, 1, 12, 7.3);
  return {
    update(dt, input) {
      clock += dt;
      operative.move(dt, input, clock, 5.1);
      lure = Math.max(0, lure - dt);
      repath -= dt;
      if (input.pressed.has("special") && decoys > 0 && lure <= 0) {
        decoys--;
        lure = 5;
        device.position.set(operative.position.x, 0.25, operative.position.z);
        repath = 0;
        world.sound("collect");
      }
      device.visible = lure > 0;
      let seen = false;
      for (const sentry of sentinels) {
        const eyes = sentry.robot.position;
        const spotted = !lure && visible(eyes, operative.position);
        seen ||= spotted;
        if (repath <= 0) {
          if (lure > 0 && distance(eyes, device.position) < 14)
            sentry.target = cell(device.position);
          else if (spotted) sentry.target = cell(operative.position);
          else if (distance(eyes, center(sentry.target)) <= 0.06) {
            const patrol =
              relays[Math.floor(clock / 3 + sentry.home) % relays.length].index;
            sentry.target =
              sentry.target === sentry.home ? patrol : sentry.home;
          }
        }
        if (distance(eyes, center(sentry.route)) <= 0.06)
          sentry.route = nextCell(sentry.route, sentry.target);
        const target = center(sentry.route);
        const turn = target.sub(eyes);
        const remaining = turn.length();
        if (remaining > 0.06) {
          const pace = (spotted ? 2.75 : 1.75) + level * 0.27;
          eyes.addScaledVector(turn, Math.min(1, (pace * dt) / remaining));
          sentry.robot.rotation.y = Math.atan2(turn.x, turn.z);
        }
      }
      if (repath <= 0) repath = 0.28;
      detection = clamp(
        detection + dt * (seen ? 0.67 + level * 0.13 : -0.62),
        0,
        1,
      );
      if (detection >= 1) {
        scans++;
        detection = 0;
        operative.position.copy(start);
        message = "Scan triggered. Returned to intake.";
        world.sound("hit");
      }
      let won = false;
      if (input.pressed.has("action")) {
        const station = relays.find(
          (r) => !r.lit && distance(center(r.index), operative.position) < 1.35,
        );
        if (station) {
          station.lit = true;
          station.lamp.material = world.material("#94ffe5", 0.68);
          activated++;
          message = "Relay online.";
          world.sound("collect");
        } else if (distance(exit, operative.position) < 1.5) {
          won = activated === relays.length;
          if (!won) message = "The lift needs every relay online.";
        } else message = "Use Space at an unpowered relay or the lift.";
      }
      for (const relay of relays) relay.lamp.rotation.y += dt;
      followRoom(world, operative.position, dt, 12, 7.3);
      if (won || scans >= 3 || clock >= 120 - level * 10)
        world.end({
          won,
          score: won
            ? 100 - scans * 12
            : Math.round((75 * activated) / relays.length),
          detail: won
            ? "Power restored. The lift is clear."
            : "The lockdown held. Use decoys to keep the corridors clear.",
        });
    },
    frame: () => ({
      instruction:
        (message || "Power the marked relays and reach the lift.") +
        " · " +
        (() => {
          const from = cell(operative.position),
            target = relays.find((r) => !r.lit)?.index ?? cell(exit);
          const direction = nextCell(from, target) - from;
          return direction === 0
            ? "Use switch here"
            : "Route to " +
                (activated === relays.length ? "lift" : "relay") +
                " · " +
                (direction === 1
                  ? "right"
                  : direction === -1
                    ? "left"
                    : direction > 0
                      ? "down"
                      : "up");
        })(),
      stats: [
        ["Relays", `${activated}/${relays.length}`],
        ["Detection", Math.round(detection * 100) + "%"],
        ["Decoys", decoys],
        ["Scans", `${scans}/3`],
        ["Time", Math.max(0, Math.ceil(120 - level * 10 - clock)) + " s"],
      ],
      progress: activated / relays.length,
    }),
  };
};
