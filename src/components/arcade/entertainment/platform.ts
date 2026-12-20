import * as T from "three";
import {
  approach,
  axis,
  clamp,
  distance,
  figure,
  random,
  tree,
  v,
  type Setup,
  type World,
} from "./world";

type Island = {
  x: number;
  z: number;
  width: number;
  length: number;
  y: number;
};
const gardenCourses: Island[][] = [
  [
    { x: 0, z: 0, width: 12, length: 17, y: 0 },
    { x: 1, z: -14, width: 9, length: 9, y: 0.75 },
    { x: -3, z: -25, width: 9, length: 9, y: 1.2 },
    { x: 2, z: -37, width: 10, length: 10, y: 0.2 },
    { x: 0, z: -51, width: 13, length: 13, y: 0 },
  ],
  [
    { x: 0, z: 0, width: 11, length: 16, y: 0 },
    { x: -4, z: -13, width: 8, length: 9, y: 1.15 },
    { x: 0, z: -24, width: 8, length: 9, y: 2 },
    { x: 4, z: -35, width: 8, length: 8, y: 1.15 },
    { x: 0, z: -48, width: 11, length: 12, y: 1 },
    { x: 1, z: -62, width: 12, length: 12, y: 0 },
  ],
  [
    { x: 0, z: 0, width: 10, length: 16, y: 0 },
    { x: 3, z: -14, width: 7, length: 8, y: 1 },
    { x: -2, z: -24, width: 8, length: 8, y: 1.5 },
    { x: 3, z: -34, width: 6, length: 7, y: 2.2 },
    { x: -2, z: -46, width: 8, length: 9, y: 1 },
    { x: 1, z: -60, width: 11, length: 13, y: 0 },
  ],
];
function onIsland(point: T.Vector3, island: Island, margin = 0) {
  return (
    Math.abs(point.x - island.x) < island.width / 2 + margin &&
    Math.abs(point.z - island.z) < island.length / 2 + margin
  );
}
function portal(world: World, x: number, y: number, z: number, color: string) {
  const gate = world.group(x, y, z);
  for (const side of [-1, 1])
    world.box(side * 1.4, 1.25, 0, 0.42, 2.5, 0.54, "#965c65", 0, gate);
  world.box(0, 2.57, 0, 3.2, 0.48, 0.55, "#ffce80", 0.25, gate);
  world.ring(0, 1.42, 0, 1.06, color, gate);
  world.box(0, 0.07, 0, 3.25, 0.14, 1.3, "#e1b085", 0, gate);
  return gate;
}

const garden: Setup = (world, game, level) => {
  const sky = ["#739cce", "#8b9ac5", "#7965a4"][level];
  world.light(sky, "#644664", "#fff0c6", 0.014, 3.25);
  const rng = random(32);
  for (let i = 0; i < 44; i++) {
    const cloudX = (rng() - 0.5) * 130;
    const cloud = world.ball(
      cloudX,
      Math.abs(cloudX) < 21 ? -9 - rng() * 6 : 2 + rng() * 11,
      -106 + rng() * 140,
      4 + rng() * 8,
      ["#fff1e6", "#e6cae8", "#c3c9ee"][i % 3],
    );
    cloud.scale.y *= 0.26;
    cloud.scale.x *= 1.5;
    cloud.castShadow = false;
  }
  const islands = gardenCourses[level];
  islands.forEach((island, i) => {
    const { x, z, y, width, length } = island;
    world.box(
      x,
      y - 0.52,
      z,
      width,
      1.05,
      length,
      i % 2 ? "#b96b58" : "#aa6754",
    );
    world.box(
      x,
      y - 0.08,
      z,
      width + 0.14,
      0.18,
      length + 0.16,
      i % 2 ? "#58a56c" : "#60b478",
    );
    const base = world.mesh(
      "islet",
      () => new T.ConeGeometry(1, 1, 5),
      "#8b5963",
    );
    base.position.set(x, y - 2.25, z);
    base.rotation.x = Math.PI;
    base.scale.set(width * 0.57, 3.3, length * 0.58);
    for (const side of [-1, 1]) {
      world.box(
        x + side * (width / 2 - 0.31),
        y + 0.06,
        z,
        0.22,
        0.12,
        length - 0.5,
        "#bcd488",
      );
      tree(
        world,
        x + side * (width * 0.36),
        z + length * 0.18,
        y,
        1.06 + rng() * 0.56,
        i % 2 ? "#ffae7a" : "#669f77",
      );
    }
    for (let stone = -1; stone <= 1; stone++)
      world.cylinder(
        x + stone * 0.8,
        y + 0.012,
        z - length * 0.29,
        0.28,
        0.05,
        "#dedbb0",
      );
  });
  const gems = islands.slice(1, -1).map(({ x, y, z }, i) => ({
    mesh: world.gem(x, y + 0.92, z - 0.5, 0.51, i % 2 ? "#fff197" : "#ffcf68"),
    y,
    got: false,
  }));
  const last = islands[islands.length - 1];
  const goal = portal(world, last.x, last.y, last.z - 2, "#8bf9b5");
  const runner = figure(world, 0, 1.9, "#f7cf79", "#634a8c");
  const player = runner.actor;
  const drones = islands
    .slice(1, -1)
    .filter((_, i) => i % 2 === 1 || level > 0)
    .map((island, i) => {
      const robot = world.group(island.x, island.y + 0.54, island.z + 1.4);
      world.box(0, 0, 0, 0.85, 0.93, 0.79, "#ac507b", 0, robot);
      world.box(0, 0.13, 0.41, 0.58, 0.16, 0.09, "#ffb383", 0.6, robot);
      return { robot, island, i, active: true };
    });
  let time = 0,
    lives = 3,
    found = 0,
    checkpoint = 0,
    vy = 0,
    velocity = v(0, 0, 0),
    grounded = true,
    dash = 0,
    cooldown = 0,
    invulnerable = 0;
  function follow(dt: number) {
    const y = player.position.y;
    world.view(
      v(
        player.position.x * 0.7 + 3.6,
        Math.max(y, -0.2) + 5.3,
        player.position.z + 8.2,
      ),
      v(player.position.x * 0.49, y + 0.35, player.position.z - 5.6),
      dt,
      7,
    );
  }
  follow(1);
  return {
    update(dt, input) {
      time += dt;
      cooldown -= dt;
      dash = Math.max(0, dash - dt);
      invulnerable = Math.max(0, invulnerable - dt);
      const move = v(
        axis(input, "right", "left"),
        0,
        -axis(input, "up", "down"),
      );
      if (move.lengthSq() > 1) move.normalize();
      if (input.pressed.has("action") && grounded) {
        vy = 8.8;
        grounded = false;
        world.sound("collect");
      }
      if (input.pressed.has("special") && cooldown <= 0 && move.lengthSq()) {
        dash = 0.24;
        cooldown = 1.4;
      }
      const speed = dash ? 13 : 7.4;
      velocity.x = approach(
        velocity.x,
        move.x * speed,
        dt * (grounded ? 42 : 23),
      );
      velocity.z = approach(
        velocity.z,
        move.z * speed,
        dt * (grounded ? 42 : 23),
      );
      if (move.lengthSq())
        player.rotation.y = Math.atan2(velocity.x, velocity.z);
      const before = player.position.y;
      player.position.addScaledVector(velocity, dt);
      vy -= 21 * dt;
      player.position.y += vy * dt;
      grounded = false;
      for (const [index, island] of islands.entries()) {
        if (
          vy <= 0 &&
          before >= island.y - 0.06 &&
          player.position.y <= island.y &&
          onIsland(player.position, island, 0.13)
        ) {
          player.position.y = island.y;
          vy = 0;
          grounded = true;
          checkpoint = Math.max(index, checkpoint);
          break;
        }
      }
      for (const item of gems) {
        item.mesh.rotation.y += dt * 2;
        item.mesh.position.y =
          item.y + 0.88 + Math.sin(time * 3 + item.y) * 0.19;
        if (
          !item.got &&
          distance(item.mesh.position, player.position) < 0.88 &&
          Math.abs(item.mesh.position.y - (player.position.y + 0.75)) < 1.04
        ) {
          item.got = true;
          item.mesh.visible = false;
          found++;
          world.sound("collect");
        }
      }
      for (const d of drones)
        if (d.active) {
          d.robot.position.x =
            d.island.x +
            Math.sin(time * (1.1 + level * 0.22) + d.i) * d.island.width * 0.32;
          d.robot.rotation.y = Math.sin(time + d.i);
          if (
            distance(d.robot.position, player.position) < 0.78 &&
            Math.abs(d.robot.position.y - player.position.y) < 1 &&
            !invulnerable
          ) {
            if (vy < 0 && player.position.y > d.robot.position.y + 0.17) {
              d.active = false;
              d.robot.visible = false;
              vy = 6;
              world.sound("collect");
            } else {
              lives--;
              invulnerable = 1.7;
              velocity.set(0, 0, 5);
              world.sound("hit");
            }
          }
        }
      if (player.position.y < -6) {
        lives--;
        const safe = islands[checkpoint];
        player.position.set(safe.x, safe.y, safe.z + safe.length * 0.24);
        vy = 0;
        invulnerable = 1;
        velocity.set(0, 0, 0);
        world.sound("hit");
      }
      runner.animate(time, grounded ? velocity.length() : 0);
      player.visible = !invulnerable || Math.floor(time * 13) % 2 === 0;
      follow(dt);
      const reached =
        found === gems.length &&
        distance(goal.position, player.position) < 1.3 &&
        Math.abs(goal.position.y - player.position.y) < 1;
      if (reached || lives <= 0)
        world.end({
          won: reached,
          score: reached
            ? 80 + Math.round((lives / 3) * 20)
            : Math.round((found / gems.length) * 65),
          detail: reached
            ? "The sunstones reopened the sky gate."
            : "The courier is out of hearts. Try timing jumps from the platform edge.",
        });
    },
    frame: () => ({
      instruction: `Gather all ${gems.length} sunstones and reach the sky gate.`,
      stats: [
        ["Sunstones", found + "/" + gems.length],
        ["Hearts", lives],
        ["Time", time.toFixed(1) + " s"],
      ],
      progress: found / gems.length,
    }),
  };
};

const skyline: Setup = (world, game, level) => {
  world.light(
    ["#503569", "#3b4c7b", "#1a2654"][level],
    "#302036",
    "#e5bdff",
    0.009,
    2.25,
  );
  world.stars(620, 290, 22, "#f9b8d4");
  const rng = random(36 + level),
    rooftops: Island[] = [];
  let edge = 7;
  for (let i = 0; i < 7 + level; i++) {
    const length = 13 + rng() * 9;
    const island = {
      x: 0,
      z: edge - length / 2,
      width: 12,
      length,
      y: Math.sin(i * 0.9) * 0.55,
    };
    rooftops.push(island);
    edge -= length + 3.55 + rng() * 0.9 + level * 0.38;
    world.box(
      0,
      island.y - 8,
      island.z,
      12,
      16,
      length,
      ["#313052", "#3b3a62", "#26344e"][i % 3],
    );
    world.box(0, island.y - 0.2, island.z, 12.2, 0.4, length, "#585f7b");
    for (const side of [-1, 1])
      world.box(
        side * 5.92,
        island.y + 0.09,
        island.z,
        0.16,
        0.15,
        length,
        "#fc77b5",
        0.65,
      );
    for (const x of [-1.8, 1.8])
      world.box(
        x,
        island.y + 0.02,
        island.z,
        0.06,
        0.03,
        length - 0.5,
        "#98a2cd",
        0.1,
      );
    for (
      let z = island.z - length * 0.38;
      z < island.z + length * 0.38;
      z += 2.9
    ) {
      world.box(6.01, island.y - 2.7, z, 0.06, 0.68, 1.3, "#e4a2bf", 0.5);
      world.box(-6.01, island.y - 2.7, z, 0.06, 0.68, 1.3, "#a6c9ff", 0.45);
    }
  }
  for (let i = 0; i < 85; i++) {
    const x = (rng() - 0.5) * 187,
      z = -190 + rng() * 227;
    if (Math.abs(x) < 12) continue;
    const h = 7 + rng() * 22;
    world.box(
      x,
      -23 + h / 2,
      z,
      4 + rng() * 6,
      h,
      4 + rng() * 6,
      ["#333352", "#433452", "#344669"][i % 3],
    );
    world.box(x, -22 + h, z, 2.7, 0.1, 2.7, "#ed81a5", 0.18);
  }
  const traps = rooftops.flatMap((island, i) => {
    if (i === 0 || i >= rooftops.length - 1) return [];
    const sign = i % 2 === 1,
      x = [-3.5, 0, 3.5][i % 3],
      z = island.z + 0.6;
    const mesh = world.box(
      x,
      island.y + (sign ? 1.45 : 0.4),
      z,
      2.8,
      sign ? 0.35 : 0.82,
      0.66,
      sign ? "#54dbf7" : "#f1ab67",
      0.27,
    );
    if (sign)
      for (const side of [-1, 1])
        world.box(
          x + side * 1.45,
          island.y + 0.78,
          z,
          0.11,
          1.55,
          0.22,
          "#5287aa",
        );
    return [{ sign, x, z, y: island.y, mesh }];
  });
  const tokens = rooftops.map((island, i) => ({
    mesh: world.gem(
      [-3.5, 0, 3.5][(i + 1) % 3],
      island.y + 0.92,
      island.z - 3,
      0.36,
      "#fce38b",
    ),
    got: false,
  }));
  const stop = rooftops[rooftops.length - 1];
  const gate = portal(world, 0, stop.y, stop.z - 3, "#72eaf5");
  const model = figure(world, 0, 3, "#f280ba", "#292a55");
  let time = 0,
    vy = 0,
    grounded = true,
    slides = 0,
    hearts = 3,
    tokensFound = 0,
    checkpoint = 0,
    damage = 0,
    speed = 8.8 + level * 0.7;
  function follow(dt: number) {
    const p = model.actor.position;
    world.view(
      v(p.x * 0.38 + 1.2, Math.max(p.y, 0) + 4.7, p.z + 8.6),
      v(p.x * 0.45, Math.max(p.y, 0) + 0.4, p.z - 7.2),
      dt,
    );
  }
  follow(1);
  return {
    update(dt, input) {
      const p = model.actor.position;
      const old = p.y;
      time += dt;
      damage = Math.max(0, damage - dt);
      slides = Math.max(0, slides - dt);
      if (input.pressed.has("special") && grounded) slides = 0.85;
      if (input.pressed.has("action") && grounded) {
        vy = 8.4;
        grounded = false;
        slides = 0;
        world.sound("collect");
      }
      p.x = clamp(p.x + axis(input, "right", "left") * dt * 7.6, -5.46, 5.46);
      p.z -= speed * dt;
      vy -= 19.2 * dt;
      p.y += vy * dt;
      grounded = false;
      for (const [index, island] of rooftops.entries())
        if (
          onIsland(p, island) &&
          vy <= 0 &&
          old >= island.y - 0.09 &&
          p.y <= island.y
        ) {
          p.y = island.y;
          vy = 0;
          grounded = true;
          checkpoint = index;
          break;
        }
      for (const trap of traps)
        if (
          Math.abs(p.z - trap.z) < 0.59 &&
          Math.abs(p.x - trap.x) < 1.62 &&
          !damage &&
          (trap.sign ? !slides && p.y < trap.y + 2 : p.y < trap.y + 0.88)
        ) {
          hearts--;
          damage = 1.2;
          world.sound("hit");
          speed *= 0.75;
        }
      speed = approach(speed, 8.8 + level * 1.1, dt * 2.8);
      for (const token of tokens) {
        token.mesh.rotation.y += dt * 2.2;
        if (
          !token.got &&
          distance(p, token.mesh.position) < 0.73 &&
          Math.abs(p.y + 0.67 - token.mesh.position.y) < 0.9
        ) {
          token.got = true;
          token.mesh.visible = false;
          tokensFound++;
          world.sound("collect");
        }
      }
      if (p.y < -5) {
        hearts--;
        const safe = rooftops[checkpoint];
        p.set(0, safe.y, safe.z + safe.length * 0.39);
        vy = 0;
        speed = 6;
        damage = 1;
        world.sound("hit");
      }
      model.actor.rotation.y = Math.PI;
      model.actor.scale.y = slides ? 0.48 : 1;
      model.animate(time, grounded ? speed : 0);
      model.actor.visible = !damage || Math.floor(time * 13) % 2 === 0;
      follow(dt);
      const reached = p.z < gate.position.z && p.y > -1;
      if (reached || hearts <= 0)
        world.end({
          won: reached,
          score: reached
            ? Math.min(100, 72 + hearts * 5 + tokensFound * 2)
            : Math.round(clamp(-p.z / -gate.position.z, 0, 1) * 65),
          detail: reached
            ? `Helipad reached with ${tokensFound} route tokens.`
            : "The run ended. Jump at the roof edge and slide under the blue signs.",
        });
    },
    frame: () => ({
      instruction: (() => {
        const p = model.actor.position;
        const roof = rooftops[checkpoint];
        const edge = p.z - roof.z + roof.length / 2;
        const danger = traps.find(
          (t) => Math.abs(p.x - t.x) < 1.65 && p.z > t.z && p.z - t.z < 8,
        );
        if (danger)
          return (
            (danger.sign ? "Slide below the sign" : "Jump the barrier") +
            " · " +
            Math.ceil(p.z - danger.z) +
            " m"
          );
        if (grounded && edge < 7 && checkpoint < rooftops.length - 1)
          return (
            "Roof edge in " +
            Math.ceil(Math.max(0, edge)) +
            " m · jump near the edge."
          );
        return "Jump gaps and barriers. Slide under signs.";
      })(),
      stats: [
        ["Hearts", hearts],
        ["Tokens", tokensFound],
        [
          "To helipad",
          Math.max(0, Math.round(model.actor.position.z - gate.position.z)) +
            " m",
        ],
      ],
      progress: clamp(-model.actor.position.z / -gate.position.z, 0, 1),
    }),
  };
};
export const setupPlatform: Setup = (world, game, difficulty) =>
  game.key === "skyline-runner"
    ? skyline(world, game, difficulty)
    : garden(world, game, difficulty);
