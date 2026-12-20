import * as T from "three";
import {
  axis,
  clamp,
  distance,
  figure,
  random,
  tree,
  v,
  type Game,
  type Input,
  type Setup,
  type World,
} from "./world";

function landmark(
  world: World,
  x: number,
  y: number,
  z: number,
  color: string,
  height = 1.9,
) {
  const node = world.group(x, y, z);
  world.cylinder(0, 0.1, 0, 0.7, 0.2, "#565575", 0, node);
  world.cylinder(0, height * 0.43, 0, 0.21, height * 0.81, "#8a8394", 0, node);
  const light = world.gem(0, height, 0, 0.43, color, node);
  world.ring(0, 0.06, 0, 1.03, color, node).rotation.x = Math.PI / 2;
  return { node, light };
}
function ground(
  world: World,
  height: (x: number, z: number) => number,
  color: string,
  size = 96,
) {
  const geo = new T.PlaneGeometry(size, size, 46, 46).rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  const shade = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      y = height(x, z);
    p.setY(i, y);
    const tone = new T.Color(color).multiplyScalar(
      clamp(0.95 + 0.08 * Math.sin(x * 0.6 + z * 0.53) + y * 0.055, 0.64, 1.2),
    );
    shade.set(tone.toArray(), i * 3);
  }
  geo.setAttribute("color", new T.BufferAttribute(shade, 3));
  geo.computeVertexNormals();
  const terrain = world.mesh("exploration ground", () => geo, "#fffefb");
  terrain.material = terrain.material.clone();
  terrain.material.vertexColors = true;
  terrain.castShadow = false;
}
function trail(
  world: World,
  height: (x: number, z: number) => number,
  path: T.Vector3[],
  color: string,
) {
  for (let j = 1; j < path.length; j++) {
    const a = path[j - 1],
      b = path[j],
      length = distance(a, b);
    for (let d = 0; d < length; d += 1.55) {
      const p = a.clone().lerp(b, d / length);
      world.cylinder(p.x, height(p.x, p.z) + 0.026, p.z, 0.26, 0.06, color);
    }
  }
}
type Obstacle = { center: T.Vector3; radius: number };
type Walk = {
  p: T.Vector3;
  step(dt: number, input: Input, time: number, rate?: number): void;
  camera(dt: number): void;
};
function walk(
  world: World,
  height: (x: number, z: number) => number,
  obstacles: Obstacle[],
  bounds: number,
  outfit: string,
  offsetX = 0,
): Walk {
  const avatar = figure(world, 0, 5, outfit, "#383452");
  const p = avatar.actor.position;
  p.y = height(p.x, p.z);
  let destination: T.Vector3 | null = null;
  return {
    p,
    step(dt, input, time, rate = 6.15) {
      if (input.clicked) destination = world.aim(input, p.y);
      const move = v(
        axis(input, "right", "left"),
        0,
        -axis(input, "up", "down"),
      );
      if (move.lengthSq()) destination = null;
      else if (destination && distance(p, destination) > 0.45)
        move.copy(destination).sub(p).setY(0);
      if (move.lengthSq()) {
        move.normalize();
        const next = p.clone().addScaledVector(move, dt * rate);
        next.x = clamp(next.x, -bounds, bounds);
        next.z = clamp(next.z, -bounds, bounds);
        const collides = (pos: T.Vector3) =>
          obstacles.some(
            (obstacle) => distance(pos, obstacle.center) < obstacle.radius,
          );
        if (!collides(next)) p.copy(next);
        else if (!collides(v(p.x, 0, next.z))) p.z = next.z;
        else if (!collides(v(next.x, 0, p.z))) p.x = next.x;
        p.y = height(p.x, p.z);
        avatar.actor.rotation.y = Math.atan2(move.x, move.z);
      }
      avatar.animate(time, move.lengthSq() ? rate : 0);
    },
    camera(dt) {
      world.view(
        v(p.x + offsetX, p.y + 11.7, p.z + 13.2),
        v(p.x, p.y + 0.5, p.z - 4),
        dt,
        6,
      );
    },
  };
}
const compass = (p: T.Vector3, d: T.Vector3) => {
  const dx = d.x - p.x,
    dz = d.z - p.z;
  const bearing = (Math.atan2(dx, -dz) + Math.PI * 2) % (Math.PI * 2);
  return [
    "north",
    "northeast",
    "east",
    "southeast",
    "south",
    "southwest",
    "west",
    "northwest",
  ][Math.round(bearing / (Math.PI / 4)) % 8];
};
const survey: Setup = (world, game, level) => {
  const sky = ["#9ebcd0", "#cda189", "#869bc2"][level];
  const surface = ["#6d9a70", "#9f845d", "#819595"][level];
  const height = (x: number, z: number) =>
    Math.sin(x * 0.121) * 1.9 +
    Math.sin(z * 0.101) * 1.25 +
    Math.sin((x - z) * 0.14) * 0.81;
  world.light(sky, "#45576a", "#f8efd0", 0.013, 2.8);
  ground(world, height, surface, 94);
  const locations = [
    [
      [0, -4],
      [14, -12],
      [-6, -25],
      [13, -32],
    ],
    [
      [-4, -7],
      [-24, -9],
      [-25, -27],
      [19, -28],
      [26, -6],
    ],
    [
      [4, -5],
      [22, -8],
      [11, -25],
      [-11, -24],
      [-26, 3],
      [15, 28],
    ],
  ][level];
  const ruins = locations.map(([x, z], i) => {
    const node = landmark(
      world,
      x,
      height(x, z),
      z,
      i === 0 ? "#ffe391" : "#8edcca",
    );
    for (const off of [-1.3, 1.3]) {
      world.box(
        x + off,
        height(x + off, z) + 0.69,
        z - 1.12,
        0.46,
        1.75,
        0.6,
        "#adb0a4",
      );
      world.box(
        x + off,
        height(x + off, z) + 1.6,
        z - 1.12,
        0.68,
        0.19,
        0.84,
        "#d9c3a3",
      );
    }
    return node;
  });
  const gate = v(0, height(0, 5), 5);
  trail(world, height, [gate, ...ruins.map((t) => t.node.position)], "#dbbb88");
  const rng = random(112 + level);
  const blockers: Obstacle[] = [];
  for (let i = 0; i < 86; i++) {
    const x = (rng() - 0.5) * 92,
      z = (rng() - 0.5) * 90;
    if (
      [gate, ...ruins.map((t) => t.node.position)].some(
        (p) => distance(p, v(x, 0, z)) < 4.6,
      )
    )
      continue;
    const y = height(x, z);
    if (i % 3)
      tree(
        world,
        x,
        z,
        y,
        0.95 + rng() * 1.6,
        ["#468269", "#527e65", "#89a574"][i % 3],
      );
    else world.gem(x, y + 0.42, z, 0.7, "#777f84").rotation.z = 0.65;
    blockers.push({ center: v(x, y, z), radius: i % 3 ? 0.32 : 0.56 });
  }
  for (let i = 0; i < 24; i++) {
    const peak = world.mesh(
      "highland peak",
      () => new T.ConeGeometry(1, 1, 5),
      i % 2 ? "#718aab" : "#71868d",
    );
    const x = (i - 12) * 9;
    peak.position.set(x, -0.3, -62 - rng() * 26);
    peak.scale.set(8 + rng() * 13, 13 + rng() * 30, 9 + rng() * 17);
  }
  const player = walk(world, height, blockers, 43, "#f1ca74", 3);
  let time = 0,
    index = 0;
  const limit = 145 + level * 15;
  let arrived = false;
  player.camera(1);
  return {
    update(dt, input) {
      time += dt;
      player.step(dt, input, time, input.held.has("special") ? 9 : 6.3);
      const current = ruins[index];
      if (current) {
        current.light.rotation.y += dt * 2.1;
        current.light.position.y = 1.9 + Math.sin(time * 3.5) * 0.17;
        if (
          input.pressed.has("action") &&
          distance(current.node.position, player.p) < 2.35
        ) {
          current.light.material = world.material("#86f7ad", 0.65);
          world.sound("collect");
          index++;
        }
      } else arrived = distance(player.p, gate) < 2.7;
      player.camera(dt);
      if (arrived || time >= limit)
        world.end({
          won: arrived,
          score: arrived
            ? Math.min(100, 85 + Math.round((limit - time) / 10))
            : Math.round((index / ruins.length) * 75),
          detail: arrived
            ? "Survey complete. You returned the map to camp."
            : `${index} of ${ruins.length} beacons charted.`,
        });
    },
    frame() {
      const target = ruins[index]?.node.position ?? gate;
      const d = distance(player.p, target);
      return {
        instruction:
          index === ruins.length
            ? `Return to camp · ${Math.round(d)} m ${compass(player.p, target)}`
            : d < 2.35
              ? "Press Survey to record this beacon."
              : `Beacon ${index + 1} · ${Math.round(d)} m ${compass(player.p, target)}`,
        stats: [
          [
            "Field notes",
            index
              ? ruins
                  .slice(0, index)
                  .map(
                    (r, i) =>
                      "#" +
                      (i + 1) +
                      " (" +
                      r.node.position.x +
                      ", " +
                      r.node.position.z +
                      ")",
                  )
                  .join(" · ")
              : "No sites recorded",
          ],
          ["Charted", index + "/" + ruins.length],
          ["Time", Math.max(0, Math.ceil(limit - time)) + " s"],
        ],
        progress: index / ruins.length,
      };
    },
  };
};

const kingdom: Setup = (world, game, level) => {
  const height = (x: number, z: number) =>
    0.1 * Math.sin(x / 8) * Math.sin(z / 8);
  world.light(
    ["#73567e", "#6e7187", "#635287"][level],
    "#645363",
    "#f3bcad",
    0.018,
    2.15,
  );
  ground(world, height, "#8a7976", 83);
  world.stars(290, 126, 32, "#f5c1d2");
  const courtyard = [
    [-8, -2],
    [7, -5],
    [-11, -15],
    [9, -19],
    [0, -12],
  ];
  const symbols = ["Sun", "Moon", "Leaf", "Tide", "Crown"];
  const order = [
    [0, 2, 1],
    [1, 3, 0, 2],
    [4, 2, 0, 3, 1],
  ][level];
  const pigments = ["#ffd886", "#b8c5ff", "#9cf1ae", "#7ae5ea", "#f5a3c9"];
  const pillars = courtyard.slice(0, order.length).map(([x, z], i) => {
    const pedestal = landmark(world, x, height(x, z), z, pigments[i], 2.6);
    world.cylinder(0, 0.45, 0, 0.72, 0.38, "#928a9d", 0, pedestal.node);
    world.cylinder(0, 1.26, 0, 0.44, 1.26, "#9985a0", 0, pedestal.node);
    world.ring(0, 2.6, 0, 0.62, pigments[i], pedestal.node);
    for (let a = 0; a < i + 1; a++)
      world.box(
        -0.34 + a * 0.16,
        1.13,
        -0.42,
        0.065,
        0.28,
        0.05,
        pigments[i],
        0.8,
        pedestal.node,
      );
    return pedestal;
  });
  const gate = v(0, 0, -26);
  for (const side of [-1, 1]) {
    world.box(side * 2.9, 2.65, gate.z, 0.85, 5.3, 1.05, "#a18b9b");
    world.box(side * 6.65, 1.5, gate.z, 6.9, 3, 1.04, "#8e778e");
  }
  world.box(0, 5.4, gate.z, 6.7, 1.1, 1.4, "#b098a9");
  world.ring(0, 3.12, gate.z - 0.42, 1.43, "#f0c772");
  const door = world.box(0, 1.72, gate.z, 4.7, 3.46, 0.54, "#625277");
  for (let i = 0; i < 9; i++) {
    const z = -5 - i * 2.8;
    for (const side of [-1, 1])
      if (i % 2 === 0) {
        world.cylinder(side * 15, 1.74, z, 0.42, 3.55, "#ad989e");
        world.cylinder(side * 15, 3.54, z, 0.58, 0.24, "#b8a1aa");
        world.gem(side * 15, 3.91, z, 0.33, "#f0b38e");
      }
    world.box(0, 0.012, z, 28, 0.05, 0.17, "#b59b97");
  }
  const player = walk(world, height, [], 34, "#f7c88d", 1.8);
  let time = 0,
    step = 0,
    mistakes = 0,
    message = "";
  const limit = [140, 155, 175][level];
  const near = () =>
    pillars.findIndex((item) => distance(player.p, item.node.position) < 2.32);
  player.camera(1);
  return {
    update(dt, input) {
      time += dt;
      player.step(dt, input, time, input.held.has("special") ? 9 : 6);
      pillars.forEach((item, i) => {
        item.light.rotation.y +=
          dt * (order.slice(0, step).includes(i) ? 3.7 : 0.9);
      });
      if (step < order.length && input.pressed.has("action")) {
        const current = near();
        if (current >= 0) {
          if (current === order[step]) {
            pillars[current].node.rotation.y += Math.PI / 2;
            step++;
            message = symbols[current] + " aligned.";
            world.sound("collect");
          } else {
            pillars.forEach((item) => (item.node.rotation.y = 0));
            step = 0;
            mistakes++;
            message =
              symbols[current] + " broke the sequence. The pillars reset.";
            world.sound("miss");
          }
          pillars.forEach((item, i) => {
            item.light.material = world.material(
              pigments[i],
              order.slice(0, step).includes(i) ? 1.9 : 0.4,
            );
          });
        }
      }
      if (step === order.length)
        door.position.y = Math.min(5.5, door.position.y + dt * 2.4);
      player.camera(dt);
      const won = step === order.length && distance(player.p, gate) < 2.1;
      if (won || time >= limit)
        world.end({
          won,
          score: won
            ? Math.max(72, 100 - mistakes * 4)
            : Math.round((step / order.length) * 65),
          detail: won
            ? "The royal vault is open."
            : `${step} of ${order.length} runes aligned before dusk.`,
        });
    },
    frame() {
      const current = near();
      const goal =
        step === order.length ? gate : pillars[order[step]].node.position;
      const direction = `${Math.round(distance(goal, player.p))} m ${compass(player.p, goal)}`;
      const text =
        step === order.length
          ? `Enter the vault · ${direction}`
          : `${current < 0 ? "Next rune: " + symbols[order[step]] + " · " + direction : "Nearby pillar: " + symbols[current]}${message ? " · " + message : ""}`;
      return {
        instruction: text,
        stats: [
          ["Rune order", order.map((i) => symbols[i]).join(" → ")],
          ["Aligned", step + "/" + order.length],
          ["Daylight", Math.max(0, Math.ceil(limit - time)) + " s"],
        ],
        progress: step / order.length,
      };
    },
  };
};
const ocean: Setup = (world, game, level) => {
  world.light(
    ["#427f9d", "#346682", "#294666"][level],
    "#3b517b",
    "#a2e5e2",
    0.021,
    2.5,
  );
  const bottom = (x: number, z: number) =>
    -13 + Math.sin(x / 9) * 0.67 + Math.sin(z / 8) * 0.92;
  ground(world, bottom, "#5e8791", 123);
  const rng = random(75);
  for (let i = 0; i < 155; i++) {
    const x = (rng() - 0.5) * 102,
      z = (rng() - 0.5) * 102,
      y = bottom(x, z),
      h = 0.83 + rng() * 1.37;
    const color = ["#f293b1", "#d5ac9f", "#8fc6b8", "#8479c7", "#c189be"][
      i % 5
    ];
    const coral = world.group(x, y, z);
    world.cylinder(0, h * 0.4, 0, 0.22, h * 0.8, color, 0, coral);
    for (let j = 0; j < 3; j++) {
      const angle = j * 2.1 + rng();
      const tip = v(
        Math.cos(angle) * h * 0.65,
        h * (1 + rng() * 0.3),
        Math.sin(angle) * h * 0.65,
      );
      world.line(v(0, h * 0.4, 0), tip, 0.1, color, 0, coral);
      world.ball(tip.x, tip.y, tip.z, 0.14, color, 0.15, coral);
    }
  }
  const fish = Array.from({ length: 24 }, (_, i) => {
    const body = world.group();
    world.ball(
      0,
      0,
      0,
      0.23,
      ["#dba685", "#b6e2d0", "#85bbd4"][i % 3],
      0.16,
      body,
    ).scale.z = 0.5;
    const tail = world.mesh(
      "fin",
      () => new T.ConeGeometry(1, 1, 3),
      "#97ccce",
      0,
      body,
    );
    tail.scale.set(0.17, 0.25, 0.16);
    tail.position.x = -0.28;
    tail.rotation.z = -Math.PI / 2;
    return {
      body,
      x: (rng() - 0.5) * 64,
      z: (rng() - 0.5) * 66,
      y: -6 + rng() * 4,
      speed: 0.4 + rng() * 0.45,
      phase: rng() * 6,
    };
  });
  const sub = world.group(0, -1, 4);
  world.ball(0, 0, 0, 0.54, "#f3ae67", 0, sub).scale.set(0.63, 0.54, 1.05);
  world.ball(0, 0.07, -0.52, 0.39, "#78c9dd", 0.45, sub);
  for (const side of [-1, 1]) {
    world.box(side * 0.6, -0.17, 0.19, 0.66, 0.11, 0.86, "#e0a77c", 0, sub);
    world.cylinder(
      side * 0.61,
      -0.19,
      0.45,
      0.18,
      0.68,
      "#b48781",
      0,
      sub,
    ).rotation.x = Math.PI / 2;
  }
  const buoy = v(0, -0.8, 5);
  const air = landmark(world, buoy.x, -2, buoy.z, "#8df4e6", 2.1);
  air.light.scale.setScalar(0.65);
  const sites = [
    [
      [0, -2, -5],
      [6, -4, -15],
      [-9, -6, -21],
    ],
    [
      [4, -3, -7],
      [-9, -5, -18],
      [8, -7, -28],
      [21, -9, -12],
    ],
    [
      [0, -4, -7],
      [-14, -7, -18],
      [-19, -9, -29],
      [8, -10, -34],
      [17, -6, -11],
    ],
  ][level];
  const species = [
    "Fan coral",
    "Glass perch",
    "Moon anemone",
    "Kelp grove",
    "Sea star",
  ];
  const markers = sites.map(([x, y, z], i) => {
    const node = world.group(x, y, z);
    const mark = world.gem(
      0,
      0,
      0,
      0.52,
      ["#f6ba9d", "#ade9df", "#ef9cee", "#c7f89c", "#efbc83"][i],
      node,
    );
    world.ring(0, 0, 0, 1.6, "#b9eadd", node);
    return { node, mark };
  });
  let oxygen = 100,
    time = 0,
    index = 0,
    destination: T.Vector3 | null = null,
    note = "";
  function camera(dt: number) {
    const p = sub.position;
    world.view(
      v(p.x + 5.5, p.y + 5.9, p.z + 9.5),
      v(p.x, p.y - 0.45, p.z - 4.5),
      dt,
      6,
    );
  }
  camera(1);
  return {
    update(dt, input) {
      time += dt;
      const p = sub.position;
      const diving = input.held.has("special");
      const sideways = axis(input, "right", "left"),
        vertical = axis(input, "up", "down");
      if (input.clicked) destination = world.aim(input, p.y);
      const move = v(sideways, 0, diving ? 0 : -vertical);
      if (diving) move.y = vertical ? vertical * 0.68 : -0.58;
      if (move.lengthSq()) destination = null;
      else if (destination && distance(p, destination) > 0.6)
        move.copy(destination).sub(p).setY(0);
      if (move.lengthSq()) {
        if (move.lengthSq() > 1) move.normalize();
        p.addScaledVector(move, dt * 6);
        const y = bottom(p.x, p.z);
        p.set(
          clamp(p.x, -53, 53),
          clamp(p.y, y + 0.63, 0.4),
          clamp(p.z, -52, 52),
        );
        if (Math.hypot(move.x, move.z) > 0.2)
          sub.rotation.y = -Math.atan2(move.x, -move.z);
        sub.rotation.x = move.y * 0.37;
      }
      fish.forEach((item, i) => {
        const angle = time * item.speed + item.phase;
        item.body.position.set(
          item.x + Math.cos(angle) * (3 + (i % 5)),
          item.y + Math.sin(angle * 1.7) * 0.6,
          item.z + Math.sin(angle) * 4,
        );
        item.body.rotation.y = angle + 0.78;
      });
      markers.forEach((item, i) => {
        item.mark.rotation.y += dt * 1.1;
        item.node.visible = i >= index;
      });
      oxygen -= dt * (0.66 + level * 0.16 + (p.y < -5 ? 0.31 : 0));
      if (input.pressed.has("action")) {
        if (
          index < markers.length &&
          p.distanceTo(markers[index].node.position) < 3.0
        ) {
          note = species[index] + " scanned.";
          index++;
          world.sound("collect");
        } else if (p.distanceTo(buoy) < 4) {
          oxygen = 100;
          note = "Air reserve replenished.";
          world.sound("collect");
        }
      }
      camera(dt);
      const won = index === markers.length && p.distanceTo(buoy) < 4;
      if (won || oxygen <= 0)
        world.end({
          won,
          score: won
            ? 84 + Math.round(clamp(oxygen, 0, 100) * 0.16)
            : Math.round((index / markers.length) * 68),
          detail: won
            ? "Specimens catalogued and submersible recovered."
            : `${index} of ${markers.length} specimens scanned before the air reserve ran out.`,
        });
    },
    frame() {
      const target = markers[index]?.node.position ?? buoy;
      const d = Math.round(target.distanceTo(sub.position));
      const direction = compass(sub.position, target);
      const vertical = target.y - sub.position.y;
      return {
        instruction: `${index === markers.length ? "Return to the buoy" : species[index]} · ${d} m ${direction}${Math.abs(vertical) > 1.4 ? (vertical > 0 ? " and above" : " and deeper") : ""}${note ? " · " + note : ""}`,
        stats: [
          ["Dive log", species.slice(0, index).join(" · ") || "Empty"],
          ["Specimens", index + "/" + markers.length],
          ["Depth", Math.max(0, -sub.position.y).toFixed(1) + " m"],
          ["Air", Math.max(0, Math.ceil(oxygen)) + "%"],
        ],
        progress: index / markers.length,
      };
    },
  };
};

const survival: Setup = (world, game, level) => {
  world.light(
    ["#88b4c3", "#c3a093", "#7287aa"][level],
    "#557c68",
    "#fff1d2",
    0.011,
    3.05,
  );
  const height = (x: number, z: number) =>
    2.3 * Math.exp(-(x * x + z * z) / 900) +
    0.77 * Math.sin(x * 0.19) * Math.sin(z * 0.17) -
    0.88;
  ground(world, height, "#b0a174", 102);
  const sea = world.box(0, -0.65, 0, 189, 0.31, 189, "#4d9fac", 0.08);
  const rng = random(79 + level);
  const obstacles: Obstacle[] = [];
  for (let i = 0; i < 75; i++) {
    const x = (rng() - 0.5) * 65,
      z = (rng() - 0.5) * 65,
      y = height(x, z);
    if (y < 0.1 || Math.hypot(x, z) < 5) continue;
    tree(
      world,
      x,
      z,
      y,
      1 + rng() * 1.8,
      ["#53866e", "#669575", "#6a9d6e"][i % 3],
    );
    obstacles.push({ center: v(x, y, z), radius: 0.38 });
  }
  const camp = v(0, height(0, 5), 5);
  world.ring(camp.x, camp.y + 0.068, camp.z, 2.05, "#ffe7a3").rotation.x =
    Math.PI / 2;
  for (let i = 0; i < 8; i++) {
    const theta = (i * Math.PI) / 4;
    world.gem(
      Math.cos(theta) * 0.84,
      camp.y + 0.1,
      camp.z + Math.sin(theta) * 0.84,
      0.25,
      "#9a8074",
    );
  }
  const shelter = world.group(camp.x, camp.y, camp.z - 1.5);
  world.box(
    -0.68,
    0.69,
    0,
    0.12,
    1.75,
    2.82,
    "#bd865a",
    0,
    shelter,
  ).rotation.z = -0.7;
  world.box(0.68, 0.69, 0, 0.12, 1.75, 2.82, "#c39367", 0, shelter).rotation.z =
    0.7;
  world.box(0, 0.64, 1.16, 1.4, 0.11, 0.21, "#c29067", 0, shelter);
  shelter.visible = false;
  const spots: [string, number, number][] = [
    ["Wood", 0, -3],
    ["Water", -7, 0],
    ["Berries", 7, 0],
    ["Wood", 5, -13],
    ["Stone", -5, -11],
    ["Wood", -10, -15],
    ["Wood", 16, -10],
    ["Water", 12, -16],
    ["Berries", -15, -8],
    ["Stone", 6, 11],
    ["Wood", -14, 8],
    ["Stone", 17, 6],
    ["Berries", 10, -4],
    ["Water", -17, -3],
  ];
  const resources = spots.map(([kind, x, z], i) => ({
    kind,
    position: v(x, height(x, z), z),
    mesh: world.gem(
      x,
      height(x, z) + 0.59,
      z,
      0.46,
      kind === "Wood"
        ? "#d5a377"
        : kind === "Water"
          ? "#8be9fc"
          : kind === "Stone"
            ? "#bec1c0"
            : "#f29aad",
    ),
    amount: kind === "Wood" ? 2 : kind === "Stone" ? 1 : (i % 2) + 1,
  }));
  const player = walk(world, height, obstacles, 26, "#ffd499", 2);
  const needWood = 4 + level * 2,
    needStone = 1 + level;
  let wood = 0,
    stone = 0,
    thirst = 100,
    food = 100,
    time = 0,
    collectedWater = false,
    built = false,
    signalled = false,
    message = "";
  const storm = [125, 117, 108][level];
  const nearest = () =>
    resources
      .filter((s) => s.amount > 0)
      .reduce<(typeof resources)[number] | undefined>(
        (best, item) =>
          !best ||
          distance(player.p, item.position) < distance(player.p, best.position)
            ? item
            : best,
        undefined,
      );
  player.camera(1);
  return {
    update(dt, input) {
      time += dt;
      const sprint = input.held.has("special");
      player.step(dt, input, time, sprint ? 9.7 : 6);
      thirst -= dt * (sprint ? 1.7 : 0.72 + level * 0.17);
      food -= dt * (0.42 + level * 0.11);
      sea.position.y = -0.65 + Math.sin(time * 0.8) * 0.043;
      resources.forEach((resource) => {
        resource.mesh.rotation.y += dt * 1.4;
      });
      if (input.pressed.has("action")) {
        const resource = nearest();
        if (built && distance(player.p, camp) < 2.7) {
          signalled = true;
          world.sound("collect");
        } else if (resource && distance(player.p, resource.position) < 2.05) {
          if (resource.kind === "Wood") wood += resource.amount;
          if (resource.kind === "Stone") stone += resource.amount;
          if (resource.kind === "Water") {
            thirst = Math.min(100, thirst + 48);
            collectedWater = true;
          }
          if (resource.kind === "Berries") food = Math.min(100, food + 33);
          message = resource.kind + " collected.";
          resource.amount = 0;
          resource.mesh.visible = false;
          world.sound("collect");
        } else if (
          distance(player.p, camp) < 2.7 &&
          wood >= needWood &&
          stone >= needStone &&
          collectedWater
        ) {
          built = true;
          wood -= needWood;
          stone -= needStone;
          shelter.visible = true;
          message = "Shelter built.";
          world.sound("collect");
        }
      }
      player.camera(dt);
      if (signalled || time >= storm || thirst <= 0 || food <= 0)
        world.end({
          won: signalled,
          score: signalled
            ? 90 + Math.round(Math.min(thirst, food) * 0.1)
            : Math.round(
                Math.min(1, (wood + stone) / (needWood + needStone)) * 65,
              ),
          detail: signalled
            ? "Rescue signal received. Your shelter held through the storm."
            : "The island challenge ended before the signal went out.",
        });
    },
    frame() {
      const ready = wood >= needWood && stone >= needStone && collectedWater;
      const resource = nearest(),
        p = ready || built ? camp : resource?.position;
      const near = p && distance(player.p, p) < 2.05;
      const next = built
        ? "Send rescue signal at camp"
        : ready
          ? "Build at camp"
          : (resource?.kind ?? "Gather supplies");
      return {
        instruction: `${next}${p && !near ? ` · ${Math.round(distance(p, player.p))} m ${compass(player.p, p)}` : ""}${message ? " · " + message : ""}`,
        stats: [
          ["Wood", built ? "Used" : wood + "/" + needWood],
          ["Stone", built ? "Used" : stone + "/" + needStone],
          ["Water", Math.max(0, Math.ceil(thirst)) + "%"],
          ["Food", Math.max(0, Math.ceil(food)) + "%"],
          ["Storm", Math.max(0, Math.ceil(storm - time)) + " s"],
        ],
        progress: built
          ? 0.95
          : Math.min(
              0.9,
              (Math.min(wood, needWood) +
                Math.min(stone, needStone) +
                Number(collectedWater)) /
                (needWood + needStone + 1),
            ),
      };
    },
  };
};

const expedition: Record<string, Setup> = {
  "grand-adventure": survey,
  "lost-kingdom": kingdom,
  "ocean-explorer": ocean,
  "survival-island": survival,
};
export const setupExplore: Setup = (world, game, level): Game =>
  expedition[game.key](world, game, level);
