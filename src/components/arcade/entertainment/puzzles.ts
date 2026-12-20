import * as T from "three";
import { makeMaze } from "../maze";
import {
  axis,
  clamp,
  distance,
  random,
  smooth,
  v,
  type Direction,
  type Setup,
} from "./world";

const directions = ["up", "right", "down", "left"] as const;
const neonMaze: Setup = (world, game, level) => {
  const maze = makeMaze(level + 1, random(15 + level * 39));
  const { size, grid, crystal, exit, start } = maze;
  const tile = 3,
    lateral = ((size - 1) * tile) / 2;
  const center = (i: number) =>
    v((i % size) * tile - lateral, 0, Math.floor(i / size) * tile - lateral);
  const toIndex = (p: T.Vector3) =>
    Math.round((p.z + lateral) / tile) * size +
    Math.round((p.x + lateral) / tile);
  const shifts = { up: -size, down: size, left: -1, right: 1 };
  world.light(
    ["#202246", "#302044", "#2b204c"][level],
    "#322757",
    "#bdb6fe",
    0.01,
    1.9,
  );
  world.stars(700, 178, 56, "#b7e4ff");
  world.box(0, -0.17, 0, tilesize(), 0.34, tilesize(), "#2d2e56");
  function tilesize() {
    return size * tile + 2;
  }
  grid.forEach((wall, i) => {
    const p = center(i);
    if (wall) {
      world.box(
        p.x,
        1.1,
        p.z,
        tile - 0.062,
        2.16,
        tile - 0.062,
        ["#3a3b6e", "#484477", "#34416e"][(i + Math.floor(i / size)) % 3],
      );
      world.box(
        p.x,
        2.2,
        p.z,
        tile - 0.15,
        0.065,
        tile - 0.15,
        i % 2 ? "#8a6cb0" : "#6473a0",
        0.17,
      );
      if (i % 4 === 0)
        world.box(p.x, 1.25, p.z + 1.48, 1.9, 0.1, 0.055, "#6ce7f6", 0.61);
    } else {
      world.box(
        p.x,
        0.016,
        p.z,
        2.85,
        0.032,
        2.85,
        i % 2 ? "#33375f" : "#343a62",
      );
      world.cylinder(p.x, 0.1, p.z, 0.1, 0.15, "#b7d4ed", 0.8);
    }
  });
  const keyPos = center(crystal),
    exitPos = center(exit);
  const key = world.gem(keyPos.x, 0.89, keyPos.z, 0.56, "#ffc590");
  const gate = world.ring(exitPos.x, 1.14, exitPos.z, 0.9, "#c87daa");
  world.box(exitPos.x, 0.047, exitPos.z, 2.15, 0.05, 2.15, "#725990", 0.3);
  const bead = world.ball(0, 0.41, 0, 0.42, "#7ee1fa", 0.56);
  const cursor = world.ring(0, 0.043, 0, 0.72, "#ffd88a").rotateX(Math.PI / 2);
  cursor.visible = false;
  let hintDirection = "";
  let cell = start,
    collected = false,
    time = 0,
    cooldown = 0,
    hints = 0,
    hintTime = 0,
    overhead = false;
  const limit = 130 + level * 32;
  bead.position.copy(center(cell)).y = 0.44;
  const advance = (next: number) => {
    if (grid[next] === 0) {
      hintTime = 0;
      cell = next;
      cooldown = 0.165;
    }
  };
  function hint() {
    const goal = collected ? exit : crystal;
    const trail = new Map<number, number>();
    const frontier = [cell];
    const visited = new Set(frontier);
    for (let i = 0; i < frontier.length; i++) {
      const p = frontier[i];
      if (p === goal) break;
      for (const step of directions.map((direction) => shifts[direction])) {
        const n = p + step;
        if (grid[n] === 0 && !visited.has(n)) {
          visited.add(n);
          trail.set(n, p);
          frontier.push(n);
        }
      }
    }
    let next = goal;
    while (trail.has(next) && trail.get(next) !== cell) next = trail.get(next)!;
    if (trail.has(next)) {
      cursor.position.copy(center(next)).y = 0.06;
      cursor.visible = true;
      hintTime = 2;
      hintDirection = directions.find((d) => cell + shifts[d] === next) ?? "";
      hints++;
    }
  }
  const camera = (dt: number) => {
    const p = bead.position;
    const limit = size * 1.52;
    if (overhead)
      world.view(v(0.01, 27 + level * 10, 10 + level * 3), v(0, 0, 0), dt, 5);
    else
      world.view(
        v(clamp(p.x, -limit, limit) + 2.6, 8.5, p.z + 8),
        v(p.x, 0, p.z - 1),
        dt,
        7,
      );
  };
  camera(1);
  return {
    update(dt, input) {
      time += dt;
      cooldown = Math.max(0, cooldown - dt);
      hintTime = Math.max(0, hintTime - dt);
      if (input.pressed.has("special")) overhead = !overhead;
      if (input.pressed.has("action")) hint();
      if (!cooldown) {
        const dir = directions.find(
          (key) => input.pressed.has(key) || input.held.has(key),
        );
        if (dir) advance(cell + shifts[dir]);
        else if (input.clicked) {
          const point = world.aim(input);
          if (point) {
            const next = toIndex(point);
            if (directions.some((d) => cell + shifts[d] === next))
              advance(next);
          }
        }
      }
      const target = center(cell);
      bead.position.x += (target.x - bead.position.x) * smooth(dt, 21);
      bead.position.z += (target.z - bead.position.z) * smooth(dt, 21);
      bead.position.y = 0.44 + Math.sin(time * 8) * 0.06;
      key.rotation.y += dt * 2;
      key.position.y = 0.88 + Math.sin(time * 4) * 0.21;
      cursor.visible = hintTime > 0;
      if (!collected && cell === crystal) {
        collected = true;
        key.visible = false;
        world.sound("collect");
        gate.material = world.material("#80f2ca", 1.15);
      }
      camera(dt);
      const won = cell === exit && collected;
      if (won || time >= limit)
        world.end({
          won,
          score: won
            ? Math.max(65, 100 - hints * 3 - Math.floor(time / 15))
            : collected
              ? 58
              : 20,
          detail: won
            ? `Maze cleared in ${time.toFixed(1)} seconds with ${hints} hint pulses.`
            : "Time expired before you could reach the exit with the prism.",
        });
    },
    frame: () => ({
      instruction:
        hintTime > 0
          ? "Suggested step · " + hintDirection
          : collected
            ? "Prism recovered. Find the glowing green exit."
            : "Find the amber prism before approaching the exit.",
      stats: [
        ["Prism", collected ? "Recovered" : "In maze"],
        ["Time", Math.max(0, Math.ceil(limit - time)) + " s"],
        ["Hints used", hints],
      ],
      progress: collected ? 0.55 : 0,
    }),
  };
};

const gravity: Setup = (world, game, level) => {
  world.light(
    ["#3b3252", "#363b61", "#3b2f5a"][level],
    "#332742",
    "#e1c8fe",
    0.019,
    2.3,
  );
  world.stars(450, 180, 31, "#e4b3f5");
  const half = 12;
  world.box(0, -0.29, 0, 25, 0.54, 25, "#454665");
  for (let i = -11; i <= 11; i++) {
    world.box(i, 0.007, 0, 0.029, 0.024, 24, "#696b96", 0.14);
    world.box(0, 0.009, i, 24, 0.024, 0.029, "#696b96", 0.14);
  }
  for (const x of [-half, half])
    world.box(x, 0.38, 0, 0.19, 0.79, 24, "#b3a2dd", 0.25);
  for (const z of [-half, half])
    world.box(0, 0.38, z, 24, 0.79, 0.19, "#b3a2dd", 0.25);
  const levels = [
    [
      [-4, -2, 12, 1],
      [5, -6, 1, 8],
      [-5, 5, 1, 7],
    ],
    [
      [-6, 1, 8, 1],
      [6, -2, 8, 1],
      [-3, -7, 1, 7],
      [4, 7, 1, 7],
    ],
    [
      [-4, -3, 15, 1],
      [3, 3, 15, 1],
      [7, -7, 1, 8],
      [-7, 7, 1, 7],
      [7, 8, 1, 7],
    ],
  ];
  const walls = levels[level].map(([x, z, w, l]) => {
    world.box(x, 0.56, z, w, 1.15, l, "#71679d");
    world.box(x, 1.14, z, w + 0.09, 0.12, l + 0.09, "#ac8adf", 0.42);
    return { x, z, w, l };
  });
  const sparkPositions = [
    [
      [-8, 1],
      [8, -6],
    ],
    [
      [7, 6],
      [-7, -7],
    ],
    [
      [-9, 6],
      [9, 0],
      [-6, -8],
    ],
  ][level];
  const sparks = sparkPositions.map(([x, z]) => ({
    part: world.gem(x, 0.65, z, 0.42, "#f5ccee"),
    x,
    z,
    got: false,
  }));
  const holes = (
    level
      ? [
          [0, 0],
          [-3, 8],
          [7, -5],
        ]
      : [
          [2, 5],
          [-8, -5],
        ]
  ).map(([x, z]) => {
    world.cylinder(x, 0.038, z, 1.01, 0.1, "#312944");
    world.ring(x, 0.073, z, 1.02, "#f37fa2").rotateX(Math.PI / 2);
    return v(x, 0, z);
  });
  const finish = v(0, 0, -10),
    spawn = v(0, 0.43, 9.5);
  const receive = world
    .ring(finish.x, 0.065, finish.z, 1.1, "#a591cf")
    .rotateX(Math.PI / 2);
  world.box(finish.x, 0.02, finish.z, 2.35, 0.05, 2.35, "#71659b");
  const orb = world.ball(spawn.x, spawn.y, spawn.z, 0.43, "#88daf6", 0.54);
  world.ring(0, 0, 0, 0.997, "#f2bcf5", orb).rotateY(Math.PI / 2);
  const force = v(0, 0, 0),
    velocity = v(0, 0, 0);
  let time = 0,
    collected = 0,
    attempts = 0,
    cooldown = 0;
  const history: Array<() => void> = [];
  let feedback = 0;
  const limit = 120 + level * 25;
  world.view(v(2.9, 23.4, 15), v(0, 0, 0));
  const deflect = (coord: "x" | "z", dt: number) => {
    const p = orb.position,
      old = p[coord];
    p[coord] += velocity[coord] * dt;
    const hit = walls.some(
      (w) =>
        Math.abs(p.x - w.x) < w.w / 2 + 0.43 &&
        Math.abs(p.z - w.z) < w.l / 2 + 0.43,
    );
    if (hit || Math.abs(p[coord]) > half - 0.49) {
      p[coord] = old;
      velocity[coord] *= -0.54;
    }
  };
  return {
    undo() {
      history.pop()?.();
      feedback = 1.5;
    },
    update(dt, input) {
      time += dt;
      feedback = Math.max(0, feedback - dt);
      if (input.pressed.size) {
        const p = orb.position.clone(),
          vel = velocity.clone(),
          dir = force.clone(),
          caught = sparks.map((s) => s.got),
          n = collected,
          c = cooldown,
          tries = attempts;
        history.push(() => {
          orb.position.copy(p);
          velocity.copy(vel);
          force.copy(dir);
          collected = n;
          cooldown = c;
          attempts = tries;
          sparks.forEach((s, i) => {
            s.got = caught[i];
            s.part.visible = !s.got;
          });
        });
        if (history.length > 32) history.shift();
      }
      cooldown = Math.max(0, cooldown - dt);
      const x = axis(input, "right", "left"),
        z = -axis(input, "up", "down");
      if (x || z) force.set(x, 0, z).normalize();
      if (input.pressed.has("action")) force.negate();
      if (input.held.has("special")) velocity.multiplyScalar(Math.exp(-dt * 7));
      else
        velocity
          .addScaledVector(force, dt * 8.7)
          .multiplyScalar(Math.exp(-dt * 0.83))
          .clampLength(0, 9.6);
      if (cooldown <= 0) {
        deflect("x", dt);
        deflect("z", dt);
      }
      orb.rotation.x += dt * velocity.z * 2.2;
      orb.rotation.z -= dt * velocity.x * 2.2;
      sparks.forEach((spark) => {
        spark.part.rotation.y += dt * 2;
        if (!spark.got && distance(spark.part.position, orb.position) < 0.93) {
          spark.got = true;
          collected++;
          spark.part.visible = false;
          world.sound("collect");
        }
      });
      if (
        !cooldown &&
        holes.some((hole) => distance(hole, orb.position) < 0.82)
      ) {
        attempts++;
        cooldown = 0.49;
        orb.position.copy(spawn);
        velocity.set(0, 0, 0);
        force.set(0, 0, 0);
        world.sound("miss");
      }
      receive.material = world.material(
        collected === sparks.length ? "#81f9d3" : "#a591cf",
        collected === sparks.length ? 1.05 : 0.53,
      );
      const won =
        collected === sparks.length && distance(finish, orb.position) < 0.88;
      if (won || time >= limit)
        world.end({
          won,
          score: won ? Math.max(68, 100 - attempts * 6) : collected * 21,
          detail: won
            ? "Power restored to the field receiver."
            : `${collected} charges recovered. The field lost power.`,
        });
    },
    frame: () => ({
      instruction:
        collected === sparks.length
          ? "Guide the charged core to the receiver."
          : "Gather energy charges and steer around the pink traps.",
      stats: [
        ["Undo", feedback ? "History · " + history.length : history.length],
        ["Charge", collected + "/" + sparks.length],
        [
          "Field",
          force.lengthSq()
            ? Math.abs(force.x) > 0.5
              ? force.x > 0
                ? "East"
                : "West"
              : force.z > 0
                ? "South"
                : "North"
            : "Idle",
        ],
        ["Resets", attempts],
        ["Time", Math.max(0, Math.ceil(limit - time)) + " s"],
      ],
      progress: collected / sparks.length,
    }),
  };
};
export const setupPuzzles: Setup = (world, game, difficulty) =>
  game.key === "neon-maze"
    ? neonMaze(world, game, difficulty)
    : gravity(world, game, difficulty);
