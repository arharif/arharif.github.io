import * as T from "three";
import {
  approach,
  axis,
  clamp,
  distance,
  random,
  smooth,
  tree,
  v,
  type Setup,
  type World,
} from "./world";

export function vehicle(world: World, color: string, kart = false) {
  const car = world.group();
  world.box(0, 0.4, 0, kart ? 1.35 : 1.65, 0.42, 2.8, color, 0, car);
  world.box(0, 0.53, -0.87, 1.51, 0.3, 0.92, color, 0, car);
  world.box(
    0,
    0.82,
    0.26,
    kart ? 0.66 : 1.22,
    kart ? 0.66 : 0.48,
    kart ? 0.63 : 1.24,
    kart ? "#3a2753" : "#193343",
    0.07,
    car,
  );
  world.box(0, 0.58, 1.25, 1.59, 0.18, 0.38, "#0a111d", 0, car);
  if (kart) {
    world.ball(0, 1.14, 0.2, 0.24, "#ffe79d", 0, car);
    world.box(0, 0.91, 1.07, 1.65, 0.13, 0.44, color, 0, car);
  }
  const tires: T.Object3D[] = [];
  for (const side of [-1, 1]) {
    world.box(side * 0.52, 0.53, -1.43, 0.32, 0.11, 0.05, "#cffcff", 1.3, car);
    world.box(side * 0.52, 0.55, 1.46, 0.33, 0.1, 0.06, "#fd427b", 1, car);
    for (const depth of [-0.91, 0.93]) {
      const wheel = world.group(side * 0.86, 0.31, depth, car);
      world.cylinder(0, 0, 0, 0.34, 0.27, "#121726", 0, wheel).rotation.z =
        Math.PI / 2;
      world.cylinder(
        side * 0.14,
        0,
        0,
        0.18,
        0.05,
        "#a6bccc",
        0,
        wheel,
      ).rotation.z = Math.PI / 2;
      tires.push(wheel);
    }
  }
  return { car, tires };
}
const circuits = [
  [
    [-27, 35],
    [-44, 3],
    [-31, -32],
    [5, -46],
    [44, -24],
    [42, 9],
    [14, 27],
  ],
  [
    [-35, 30],
    [-51, 0],
    [-35, -37],
    [-9, -37],
    [0, -12],
    [30, -20],
    [51, 7],
    [21, 39],
  ],
  [
    [-27, 39],
    [-53, 14],
    [-50, -22],
    [-17, -46],
    [18, -22],
    [39, -41],
    [54, -6],
    [40, 30],
    [4, 27],
  ],
];
const sideOf = (tangent: T.Vector3) => v(-tangent.z, 0, tangent.x);
const heading = (direction: T.Vector3) => Math.atan2(direction.x, -direction.z);
const facing = (angle: number) => v(Math.sin(angle), 0, -Math.cos(angle));

function circuit(world: World, index: number, kart: boolean) {
  const curve = new T.CatmullRomCurve3(
    circuits[index].map(([x, z]) => v(x, 0, z)),
    true,
    "catmullrom",
    0.45,
  );
  const count = 220;
  const nodes = curve.getSpacedPoints(count).slice(0, -1);
  const width = kart ? 5.6 : 6.7;
  const vertices: number[] = [],
    triangles: number[] = [];
  nodes.forEach((point, i) => {
    const tangent = nodes[(i + 1) % count].clone().sub(point).normalize();
    const side = sideOf(tangent).multiplyScalar(width);
    for (const sign of [-1, 1])
      vertices.push(point.x + sign * side.x, 0.04, point.z + sign * side.z);
    const a = i * 2,
      b = ((i + 1) % count) * 2;
    triangles.push(a, b, a + 1, a + 1, b, b + 1);
    if (i % 3 === 0) {
      for (const sign of [-1, 1]) {
        const edge = point.clone().addScaledVector(side, sign);
        const curb = world.box(
          edge.x,
          0.13,
          edge.z,
          0.34,
          0.18,
          2.3,
          i % 6 === 0 ? "#eef7f6" : kart ? "#e87354" : "#d7399f",
          0.09,
        );
        curb.rotation.y = -heading(tangent);
        if (i % 15 === 0) {
          world.cylinder(edge.x, 0.65, edge.z, 0.09, 1.2, "#283551");
          world.ball(
            edge.x,
            1.27,
            edge.z,
            0.15,
            sign === 1 ? "#68f9fa" : "#ff6db2",
            0.9,
          );
        }
      }
    }
    if (i % 5 === 0)
      world.box(
        point.x,
        0.07,
        point.z,
        0.12,
        0.035,
        1.5,
        kart ? "#fffad2" : "#d6d7f1",
      ).rotation.y = -heading(tangent);
  });
  const geometry = new T.BufferGeometry().setAttribute(
    "position",
    new T.Float32BufferAttribute(vertices, 3),
  );
  geometry.setIndex(triangles);
  geometry.computeVertexNormals();
  const road = world.mesh(
    "circuit",
    () => geometry,
    kart ? "#546774" : "#30334a",
  );
  road.material.side = T.DoubleSide;
  road.castShadow = false;
  const tangent = curve.getTangentAt(0);
  const side = sideOf(tangent);
  for (let i = -5; i <= 5; i++) {
    for (const row of [0, 1]) {
      const pos = nodes[0]
        .clone()
        .addScaledVector(side, (i * width) / 5.6)
        .addScaledVector(tangent, row * 0.65);
      world.box(
        pos.x,
        0.08,
        pos.z,
        1.08,
        0.04,
        0.65,
        (i + row) % 2 ? "#232446" : "#fff5ea",
        0.08,
      ).rotation.y = -heading(tangent);
    }
  }
  const gantry = world.group(nodes[0].x, 0, nodes[0].z);
  gantry.rotation.y = -heading(tangent);
  for (const x of [-width - 0.3, width + 0.3])
    world.box(x, 2, 0, 0.3, 4, 0.37, "#606a94", 0.06, gantry);
  world.box(
    0,
    3.8,
    0,
    width * 2.12,
    0.38,
    0.44,
    kart ? "#ffc858" : "#6deafa",
    0.7,
    gantry,
  );
  return { curve, nodes, width };
}

const race: Setup = (world, game, difficulty) => {
  const kart = game.key === "speed-kart";
  const rng = random(41 + difficulty);
  const track = circuit(world, difficulty, kart);
  world.light(
    kart ? "#509eb8" : "#1c163b",
    kart ? "#3f6157" : "#293251",
    kart ? "#eafee8" : "#bcb7ff",
    0.008,
    kart ? 3.7 : 1.3,
  );
  world.box(0, -0.25, 0, 290, 0.5, 290, kart ? "#39786c" : "#191f3d");
  if (!kart) world.backdrop(difficulty === 1 ? "cloudbank" : "stardust");
  if (!kart) world.stars(480, 240, 4, "#f2bdff");
  for (let i = 0; i < 95; i++) {
    const x = (rng() - 0.5) * 174,
      z = (rng() - 0.5) * 174;
    if (
      track.nodes.some((pt) => Math.hypot(pt.x - x, pt.z - z) < track.width + 4)
    )
      continue;
    const h = 2 + rng() * 13;
    if (kart)
      tree(
        world,
        x,
        z,
        0,
        1 + rng() * 1.8,
        ["#459e74", "#68b878", "#296777"][i % 3],
      );
    else {
      const tone = ["#282b4b", "#3c365b", "#353b60"][i % 3];
      world.box(x, h / 2, z, 4.4, h, 4.4, tone);
      for (let y = 2; y < h - 0.5; y += 2.2)
        world.box(
          x,
          y,
          z + 2.21,
          2.8,
          0.24,
          0.05,
          i % 2 ? "#f070b9" : "#7ae7eb",
          0.51,
        );
    }
  }
  // Aim only on release. Never counter-steer against a player's input.
  function steering(
    input: import("./world").Input,
    pos: T.Vector3,
    angle: number,
    last: number,
    speed: number,
  ) {
    const manual = axis(input, "right", "left");
    if (manual || !world.steeringAssist || speed < 1) return manual;
    const ahead =
      track.nodes[(last + Math.round(4 + speed * 0.15)) % track.nodes.length];
    const error = heading(ahead.clone().sub(pos)) - angle;
    return clamp(Math.atan2(Math.sin(error), Math.cos(error)) * 4, -1, 1);
  }
  if (world.local) {
    const makeDriver = (second: boolean) => {
      const racer = vehicle(
        world,
        second ? "#ff4263" : kart ? "#fdc645" : "#67dbf2",
        kart,
      );
      const pos = racer.car.position;
      const velocity = new T.Vector3();
      const startDirection = track.curve.getTangentAt(0);
      pos
        .copy(track.nodes[0])
        .addScaledVector(sideOf(startDirection), second ? 1.8 : -1.8);
      let angle = heading(startDirection),
        speed = 0,
        effort = kart ? 0 : 0.65,
        damage = 0,
        time = 0,
        elapsed = 0,
        boost = 0;
      let last = 0,
        progress = 0;

      const camera = second ? world.camera.clone() : world.camera;
      if (second) world.views.push(camera);
      function aim() {
        const front = facing(angle);
        camera.position
          .copy(pos)
          .addScaledVector(front, -8)
          .add(v(0, 5.8, 0));
        camera.lookAt(pos.clone().addScaledVector(front, 10));
      }
      aim();
      return {
        step(dt: number, input: import("./world").Input) {
          time += dt;
          const steer = steering(input, pos, angle, last, speed);
          const throttle = axis(input, "up", "down");
          const handbrake = input.held.has("special");
          if (input.pressed.has("action") && effort >= 0.21) {
            boost = 1.5;
            effort -= 0.21;
            world.sound("collect");
          }
          if (kart && handbrake && Math.abs(steer) && speed > 9)
            effort = clamp(effort + dt * 0.38, 0, 1);
          if (!kart) effort = clamp(effort + dt * 0.067, 0, 1);
          boost = Math.max(0, boost - dt);
          speed = approach(
            speed,
            throttle > 0 || boost
              ? (kart ? 24 : 29) + (boost ? 9 : 0)
              : throttle < 0
                ? -5
                : 0,
            (throttle < 0 ? 19 : throttle || boost ? 10 : 5.2) * dt,
          );
          if (handbrake) speed *= Math.exp(-dt * (kart ? 0.34 : 0.9));
          angle +=
            steer *
            dt *
            clamp(Math.abs(speed) / 8, 0.26, 1) *
            (handbrake ? 2.4 : 1.62) *
            Math.sign(speed || 1);
          const grip = handbrake ? (kart ? 3.7 : 4.4) : kart ? 13 : 10;
          velocity.lerp(facing(angle).multiplyScalar(speed), smooth(dt, grip));
          pos.addScaledVector(velocity, dt);
          let index = last,
            dist = Infinity;
          for (let sample = -9; sample <= 9; sample++) {
            const i = (last + sample + track.nodes.length) % track.nodes.length;
            const next = distance(pos, track.nodes[i]);
            if (next < dist) {
              index = i;
              dist = next;
            }
          }
          if (dist > track.width - 1.1) {
            const collision = pos.clone().sub(track.nodes[index]).normalize();
            pos
              .copy(track.nodes[index])
              .addScaledVector(collision, track.width - 1.14);
            const outward = velocity.dot(collision);
            if (outward > 0)
              velocity.addScaledVector(collision, -outward * 1.23);
            if (Math.abs(speed) > 8 && time - elapsed > 0.55) {
              elapsed = time;
              speed *= 0.64;
              damage += 6;
              world.sound("hit");
            }
          }
          const change =
            ((index - last + track.nodes.length * 1.5) % track.nodes.length) -
            track.nodes.length * 0.5;
          progress += change;
          last = index;
          racer.car.rotation.set(
            0,
            -angle,
            -steer * clamp(speed / 32, 0, 1) * 0.13,
          );
          racer.tires.forEach((wheel) => {
            wheel.rotation.x -= speed * dt * 2.7;
          });

          aim();
        },
        read: () => ({ progress, speed, effort, damage }),
      };
    };
    const laps = difficulty === 2 ? 2 : 1,
      finish = track.nodes.length * laps;
    const p1 = makeDriver(false),
      p2 = makeDriver(true);
    let clock = 0;
    const meter = (p: ReturnType<typeof makeDriver>) =>
      Math.round(clamp(p.read().progress / finish, 0, 1) * 100) +
      "% · " +
      Math.round(p.read().speed * 3.6) +
      " km/h · " +
      Math.round(p.read().effort * 100) +
      "% boost";
    return {
      update(dt, input) {
        clock += dt;
        p1.step(dt, input);
        p2.step(dt, world.second);
        const a = p1.read(),
          b = p2.read();
        if (
          Math.max(a.progress, b.progress) >= finish ||
          clock >= 135 ||
          Math.max(a.damage, b.damage) >= 100
        ) {
          const difference =
            a.damage >= 100 || b.damage >= 100
              ? b.damage - a.damage
              : a.progress - b.progress;
          world.end({
            won: difference > 0,
            score: Math.round(clamp(a.progress / finish, 0, 1) * 100),
            detail:
              (difference === 0
                ? "Draw"
                : difference > 0
                  ? "P1 wins"
                  : "P2 wins") +
              " · " +
              clock.toFixed(1) +
              " s · " +
              (Math.max(a.damage, b.damage) >= 100
                ? "Crash limit reached"
                : clock >= 135
                  ? "Time limit"
                  : "Finish line"),
          });
        }
      },
      frame: () => ({
        stats: [
          ["P1", meter(p1)],
          ["P2", meter(p2)],
        ],
        progress: clamp(
          Math.max(p1.read().progress, p2.read().progress) / finish,
          0,
          1,
        ),
        instruction:
          "P1 left · P2 right. " +
          laps +
          " lap(s) · " +
          Math.ceil(135 - clock) +
          " s left.",
      }),
    };
  }
  const racer = vehicle(world, kart ? "#fdc645" : "#67dbf2", kart);
  const pos = racer.car.position;
  const velocity = new T.Vector3();
  const startDirection = track.curve.getTangentAt(0);
  pos.copy(track.nodes[0]).addScaledVector(sideOf(startDirection), -1.8);
  let angle = heading(startDirection),
    speed = 0,
    effort = kart ? 0 : 0.65,
    damage = 0,
    time = 0,
    elapsed = 0,
    boost = 0;
  let last = 0,
    progress = 0;
  const length = track.curve.getLength();
  const laps = difficulty === 2 ? 2 : 1;
  const rivals = Array.from(
    { length: world.timeTrial ? 0 : kart ? 3 : 2 },
    (_, i) => ({
      ...vehicle(world, ["#ff627d", "#b498f3", "#34d6a1"][i], kart),
      distance: -5 - i * 4,
      lane: 2.1 - i * 2.3,
      speed: 0,
      pace: (kart ? 15.1 : 18.2) + difficulty * 1.5 - i * 0.68,
    }),
  );
  const place = () =>
    1 +
    rivals.filter(
      (bot) => bot.distance > (progress / track.nodes.length) * length,
    ).length;
  function aimCamera(dt: number) {
    const front = facing(angle);
    world.view(
      pos
        .clone()
        .addScaledVector(front, -8.4)
        .add(v(0, 5.4, 0)),
      pos
        .clone()
        .addScaledVector(front, 10)
        .add(v(0, 1.2, 0)),
      dt,
      6,
    );
  }
  aimCamera(1);
  return {
    update(dt, input) {
      time += dt;
      const steer = steering(input, pos, angle, last, speed);
      const throttle = axis(input, "up", "down");
      const handbrake = input.held.has("special");
      if (input.pressed.has("action") && effort >= 0.21) {
        boost = 1.5;
        effort -= 0.21;
        world.sound("collect");
      }
      if (kart && handbrake && Math.abs(steer) && speed > 9)
        effort = clamp(effort + dt * 0.38, 0, 1);
      if (!kart) effort = clamp(effort + dt * 0.067, 0, 1);
      boost = Math.max(0, boost - dt);
      speed = approach(
        speed,
        throttle > 0 || boost
          ? (kart ? 24 : 29) + (boost ? 9 : 0)
          : throttle < 0
            ? -5
            : 0,
        (throttle < 0 ? 19 : throttle || boost ? 10 : 5.2) * dt,
      );
      if (handbrake) speed *= Math.exp(-dt * (kart ? 0.34 : 0.9));
      angle +=
        steer *
        dt *
        clamp(Math.abs(speed) / 8, 0.26, 1) *
        (handbrake ? 2.4 : 1.62) *
        Math.sign(speed || 1);
      const grip = handbrake ? (kart ? 3.7 : 4.4) : kart ? 13 : 10;
      velocity.lerp(facing(angle).multiplyScalar(speed), smooth(dt, grip));
      pos.addScaledVector(velocity, dt);
      let index = last,
        dist = Infinity;
      for (let sample = -9; sample <= 9; sample++) {
        const i = (last + sample + track.nodes.length) % track.nodes.length;
        const next = distance(pos, track.nodes[i]);
        if (next < dist) {
          index = i;
          dist = next;
        }
      }
      if (dist > track.width - 1.1) {
        const collision = pos.clone().sub(track.nodes[index]).normalize();
        pos
          .copy(track.nodes[index])
          .addScaledVector(collision, track.width - 1.14);
        const outward = velocity.dot(collision);
        if (outward > 0) velocity.addScaledVector(collision, -outward * 1.23);
        if (Math.abs(speed) > 8 && time - elapsed > 0.55) {
          elapsed = time;
          speed *= 0.64;
          damage += 6;
          world.sound("hit");
        }
      }
      const change =
        ((index - last + track.nodes.length * 1.5) % track.nodes.length) -
        track.nodes.length * 0.5;
      progress += change;
      last = index;
      racer.car.rotation.set(
        0,
        -angle,
        -steer * clamp(speed / 32, 0, 1) * 0.13,
      );
      racer.tires.forEach((wheel) => {
        wheel.rotation.x -= speed * dt * 2.7;
      });
      for (const bot of rivals) {
        const position = (((bot.distance / length) % 1) + 1) % 1;
        const tangent = track.curve.getTangentAt(position);
        const ahead = track.curve.getTangentAt((position + 0.027) % 1);
        const turn = 1 - clamp(tangent.dot(ahead), -1, 1);
        const pace = bot.pace * (1 - clamp(turn * 1.4, 0, 0.27));
        bot.speed = approach(
          bot.speed,
          pace,
          dt * (bot.speed < pace ? 10 : 15),
        );
        bot.distance += bot.speed * dt;
        const next = (((bot.distance / length) % 1) + 1) % 1;
        const direction = track.curve.getTangentAt(next);
        bot.car.position
          .copy(track.curve.getPointAt(next))
          .addScaledVector(
            sideOf(direction),
            bot.lane + Math.sin(time * 0.7 + bot.lane) * 0.65,
          );
        bot.car.rotation.y = -heading(direction);
        bot.tires.forEach((wheel) => {
          wheel.rotation.x -= bot.speed * dt * 2.7;
        });
        if (distance(pos, bot.car.position) < 1.55 && time - elapsed > 0.65) {
          velocity.multiplyScalar(0.76);
          speed *= 0.76;
          damage += 3;
          elapsed = time;
          world.sound("hit");
        }
      }
      aimCamera(dt);
      if (progress >= track.nodes.length * laps) {
        const rank = place();
        world.end({
          won: rank === 1,
          score: Math.max(25, 104 - rank * 9 - Math.floor(damage * 0.2)),
          detail: `Finished ${["", "first", "second", "third", "fourth"][rank]} in ${time.toFixed(1)} seconds.`,
        });
      } else if (damage >= 100 || time > 135)
        world.end({
          won: false,
          score: Math.round(
            clamp(progress / (track.nodes.length * laps), 0, 1) * 70,
          ),
          detail:
            damage >= 100
              ? "Your vehicle took too much damage."
              : "The race clock ran out.",
        });
    },
    frame: () => ({
      instruction: world.timeTrial
        ? "Cross the line before 135 seconds. Avoid barrier damage."
        : kart
          ? "Drift through turns and spend boost on the straight."
          : "Stay inside the curbs and beat the rival pack.",
      stats: [
        ["Speed", Math.round(velocity.length() * 3.6) + " km/h"],
        [
          "Lap",
          Math.min(
            laps,
            Math.floor(Math.max(0, progress) / track.nodes.length) + 1,
          ) +
            "/" +
            laps,
        ],
        [
          world.timeTrial ? "Time" : "Position",
          world.timeTrial
            ? time.toFixed(1) + " s"
            : place() + "/" + (rivals.length + 1),
        ],
        ["Boost", Math.round(effort * 100) + "%"],
      ],
      progress: clamp(progress / (track.nodes.length * laps), 0, 1),
    }),
  };
};

const city: Setup = (world, game, difficulty) => {
  const flavor = ["#e49f8b", "#556bc1", "#283668"][difficulty];
  world.light(flavor, "#374962", "#dce9fc", 0.01, difficulty ? 1.9 : 3);
  world.box(0, -0.18, 0, 160, 0.34, 160, "#232f45");
  const rng = random(210);
  const blocks: { x: number; z: number; half: number }[] = [];
  const streets = [-60, -30, 0, 30, 60];
  for (const x of streets) {
    for (let z = -71; z < 72; z += 4) {
      world.box(x, 0.009, z, 0.11, 0.016, 1.55, "#e9bd80", 0.1);
      world.box(z, 0.01, x, 1.55, 0.016, 0.11, "#e9bd80", 0.1);
    }
  }
  for (let x = -45; x <= 45; x += 30)
    for (let z = -45; z <= 45; z += 30) {
      world.box(x, 0.03, z, 22, 0.1, 22, "#707684");
      if ((x + z) % 60 === 0 && (x === -15 || x === 15)) {
        world.box(x, 0.13, z, 18, 0.2, 18, "#41776d");
        for (let i = 0; i < 5; i++)
          tree(
            world,
            x + (rng() - 0.5) * 14,
            z + (rng() - 0.5) * 14,
            0.24,
            1.62,
            "#449579",
          );
        continue;
      }
      const half = 9.4,
        h = 5 + rng() * 22;
      blocks.push({ x, z, half });
      const building = ["#56677d", "#745975", "#414c68", "#637390"][
        Math.floor(rng() * 4)
      ];
      world.box(x, h / 2, z, half * 2, h, half * 2, building);
      world.box(x, h + 0.3, z, half * 2.05, 0.55, half * 2.05, "#8996b1");
      for (let y = 2; y < h - 1; y += 2.65)
        for (const side of [-1, 1]) {
          for (let dx = -6; dx <= 6; dx += 4) {
            const lamp = rng() > 0.22 ? "#ffd99f" : "#456880";
            world.box(
              x + dx,
              y,
              z + side * (half + 0.015),
              1.7,
              0.68,
              0.07,
              lamp,
              0.38,
            );
            world.box(
              x + side * (half + 0.015),
              y,
              z + dx,
              0.07,
              0.68,
              1.7,
              "#91d8ef",
              0.38,
            );
          }
        }
    }
  for (const x of streets)
    for (const z of streets)
      if (Math.abs(x) + Math.abs(z) < 100) {
        world.cylinder(x + 4.8, 1.6, z - 4.8, 0.08, 3.2, "#465478");
        world.ball(x + 4.8, 3.24, z - 4.8, 0.22, "#f9cd9b", 0.85);
      }
  const routes = [
    [
      [-30, -30],
      [30, -30],
      [30, 30],
    ],
    [
      [30, -30],
      [0, 60],
      [-60, 30],
    ],
    [
      [-60, -30],
      [60, 30],
      [0, -60],
    ],
  ];
  const jobs = [
    "Collect parcel",
    "Deliver parcel",
    "Park facing north or south",
  ];
  const [bayX, bayZ] = routes[difficulty][2];
  for (const d of [-1, 1])
    world.box(bayX + d * 1.65, 0.07, bayZ, 0.09, 0.05, 5, "#ffe694", 0.3);
  const stops = routes[difficulty].map(([x, z], i) => {
    const group = world.group(x, 0, z);
    world.ring(
      0,
      0.09,
      0,
      3.1,
      i === 0 ? "#ffd470" : "#74a3de",
      group,
    ).rotation.x = Math.PI / 2;
    return { group, marker: world.gem(0, 2.4, 0, 0.62, "#ffdc7a", group) };
  });
  const { car, tires } = vehicle(world, "#ffab70");
  car.position.set(0, 0, 5);
  let angle = 0,
    speed = 0,
    stop = 0,
    time = 0,
    wear = 0,
    lastCollision = -1;
  const limit = [165, 150, 135][difficulty];
  function updateCamera(dt: number) {
    const forward = facing(angle);
    world.view(
      car.position
        .clone()
        .addScaledVector(forward, -8)
        .add(v(0, 5.2, 0)),
      car.position
        .clone()
        .addScaledVector(forward, 10)
        .add(v(0, 0.5, 0)),
      dt,
      6,
    );
  }
  updateCamera(1);
  return {
    update(dt, input) {
      time += dt;
      const throttle = axis(input, "up", "down");
      const steer = axis(input, "right", "left");
      speed = approach(
        speed,
        throttle > 0 ? 22 : throttle < 0 ? -9 : 0,
        (throttle < 0 ? 17 : 8) * dt,
      );
      if (input.held.has("special")) speed *= Math.exp(-dt * 5);
      angle +=
        steer * 1.75 * dt * clamp(Math.abs(speed) / 6, 0, 1) * Math.sign(speed);
      const next = car.position
        .clone()
        .addScaledVector(facing(angle), speed * dt);
      const crashed =
        Math.abs(next.x) > 71 ||
        Math.abs(next.z) > 71 ||
        blocks.some(
          (block) =>
            Math.abs(block.x - next.x) < block.half + 1 &&
            Math.abs(block.z - next.z) < block.half + 1,
        );
      if (crashed) {
        if (Math.abs(speed) > 5 && time - lastCollision > 0.5) {
          wear += 9;
          lastCollision = time;
          world.sound("hit");
        }
        speed *= -0.25;
      } else car.position.copy(next);
      car.rotation.y = -angle;
      tires.forEach((wheel) => {
        wheel.rotation.x -= speed * dt * 2;
      });
      const active = stops[stop];
      if (active) {
        active.marker.rotation.y += dt * 1.8;
        active.marker.position.y = 2.3 + 0.26 * Math.sin(time * 4);
        if (
          input.pressed.has("action") &&
          distance(car.position, active.group.position) < 4 &&
          Math.abs(speed) < (stop === 2 ? 0.6 : 3) &&
          (stop !== 2 ||
            (Math.abs(Math.sin(angle)) < 0.3 &&
              Math.abs(car.position.x - bayX) < 0.75 &&
              Math.abs(car.position.z - bayZ) < 1.35))
        ) {
          active.group.visible = false;
          stop++;
          world.sound("collect");
        }
      }
      stops.forEach((item, index) => {
        item.marker.visible = index === stop;
      });
      updateCamera(dt);
      if (stop === stops.length || time >= limit || wear >= 100) {
        world.end({
          won: stop === stops.length,
          score:
            stop === stops.length ? Math.round(100 - wear * 0.3) : stop * 25,
          detail: `${stop} of ${stops.length} route tasks completed in ${time.toFixed(1)} seconds.`,
        });
      }
    },
    frame() {
      const active = stops[stop]?.group.position;
      const compass = active
        ? heading(active.clone().sub(car.position)) - angle
        : 0;
      const signed = Math.atan2(Math.sin(compass), Math.cos(compass));
      const instruction = !active
        ? "Route complete."
        : distance(car.position, active) < 4
          ? stop === 2
            ? "Center the car between the lines, align north or south and brake. Press Interact."
            : jobs[stop] + " · brake, then press Interact."
          : `${jobs[stop]} · ${signed < -0.4 ? "turn left" : signed > 0.4 ? "turn right" : "straight ahead"}`;
      return {
        instruction,
        stats: [
          ["Speed", Math.round(Math.abs(speed) * 3.6) + " km/h"],
          ["Stops", stop + "/3"],
          [
            "Distance",
            active ? Math.round(distance(car.position, active)) + " m" : "0 m",
          ],
          ["Time", Math.max(0, Math.ceil(limit - time)) + " s"],
        ],
        progress: stop / 3,
      };
    },
  };
};

export const setupDrive: Setup = (world, game, difficulty) =>
  game.key === "city-driver"
    ? city(world, game, difficulty)
    : race(world, game, difficulty);
