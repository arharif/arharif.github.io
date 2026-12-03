import * as T from "three";
import { arcadeGame } from "./catalogue";
import { panel } from "./tableArt";
import { axis, clamp, distance, figure, v, type Setup } from "./world";

const stations = [
  { id: "royal-blackjack", x: 0, z: 3, color: "#9af1bc" },
  { id: "moroccan-carta", x: -8, z: 4, color: "#ffd18a" },
  { id: "lucky-arcade", x: 8, z: 4, color: "#ffa1e7" },
  { id: "golden-roulette", x: 0, z: -8, color: "#ffcc77" },
  { id: "poker-royale", x: -8, z: -5, color: "#d8a7ff" },
  { id: "billiards-pro", x: 8, z: -5, color: "#68edb6" },
  { id: "air-hockey", x: -8, z: -14, color: "#84d8ff" },
  { id: "crazy-golf", x: 8, z: -14, color: "#cced87" },
] as const;

export const setupCasinoHall: Setup = (world, game, level) => {
  const gold = "#efd39a",
    purple = "#b77bff",
    blue = "#7fbfff",
    pink = "#fa8ed1";
  world.light("#1e102b", "#322245", "#e0c8ff", 0.011, 1.55);
  world.box(0, -0.29, -3, 30, 0.55, 43, "#2c183e");
  world.box(0, -0.015, -3, 7.3, 0.048, 39, "#55305c");
  world.box(0, -0.1, -24, 35, 0.25, 4, "#452654");
  const tileCoords = [[], []] as [T.Vector3[], T.Vector3[]];
  for (let x = -13; x <= 13; x += 2) {
    for (let z = -21; z <= 16; z += 2) {
      if (Math.abs(x) > 3 || z % 4 === -1)
        tileCoords[(x + z) % 4 ? 0 : 1].push(v(x, 0.002, z));
    }
  }
  const tileShape = new T.BoxGeometry(1.94, 0.021, 1.94);
  tileCoords.forEach((points, index) => {
    const tiles = new T.InstancedMesh(
      tileShape,
      world.material(index ? "#422c53" : "#382242"),
      points.length,
    );
    points.forEach((point, i) =>
      tiles.setMatrixAt(
        i,
        new T.Matrix4().makeTranslation(point.x, point.y, point.z),
      ),
    );
    tiles.receiveShadow = true;
    world.scene.add(tiles);
  });
  for (const x of [-14.75, 14.75]) {
    world.box(x, 3.6, -4, 0.62, 7.7, 43, "#37224b");
    for (let z = -22; z <= 15; z += 5.6) {
      world.cylinder(x * 0.95, 3.3, z, 0.42, 6.65, "#613e68");
      world.cylinder(x * 0.94, 5.1, z, 0.49, 0.18, gold, 0.2);
      world.box(
        x * 0.965,
        3.65,
        z + 2.76,
        0.13,
        4.32,
        3.7,
        z % 2 < 1 ? "#473476" : "#6a3670",
        0.33,
      );
      world.ball(x * 0.92, 4.48, z, 0.23, z < -3 ? blue : pink, 0.8);
    }
  }
  for (const x of [-3.65, 3.65])
    world.box(x, 0.035, -3, 0.044, 0.04, 40, gold, 0.69);
  world.box(0, 4.5, -23.6, 29, 9, 0.8, "#3e264f");
  world.box(0, 6.65, -22.97, 20, 0.14, 0.1, purple, 1.1);
  world.box(0, 2.15, -23, 20, 0.13, 0.1, blue, 0.85);
  [11, 9.6, 8.4].forEach((radius, i) => {
    const arch = new T.Mesh(
      new T.TorusGeometry(radius, 0.1, 10, 48, Math.PI),
      world.material(i ? purple : gold, 0.85),
    );
    arch.position.set(0, 0.13, -22.33);
    world.scene.add(arch);
  });
  const title = panel(world, "X1 GRAND CASINO", 12.1, 2.3, gold, "#261739");
  title.position.set(0, 5.05, -22.79);
  const chandelier = world.group(0, 8.2, -3);
  for (const r of [3, 2.55, 1.85]) {
    const band = world.ring(0, -(3 - r) * 0.3, 0, r, gold, chandelier);
    band.rotation.x = -Math.PI / 2;
    band.scale.z = 0.34;
    for (let i = 0; i < 10; i++)
      world.ball(
        Math.cos((i / 10) * Math.PI * 2) * r,
        -0.25,
        Math.sin((i / 10) * Math.PI * 2) * r,
        0.145,
        pink,
        0.9,
        chandelier,
      );
  }
  const lum = new T.PointLight("#e6a8ef", 130, 28, 2);
  lum.position.set(0, 7, -5);
  world.scene.add(lum);
  const tables = stations.map(({ id, x, z, color }, i) => {
    const stand = world.group(x, 0, z);
    world.cylinder(0, 0.46, 0, 1.28, 0.91, "#543359", 0, stand);
    world.cylinder(0, 1.08, 0, 1.65, 0.32, "#8d5b70", 0, stand);
    world.cylinder(0, 1.263, 0, 1.52, 0.07, color, 0.21, stand);
    const ring = world.ring(0, 0.066, 0, 1.98, color, stand);
    ring.rotation.x = -Math.PI / 2;
    ring.scale.z = 0.34;
    const sign = panel(
      world,
      arcadeGame(id)!.title.toUpperCase(),
      3.65,
      0.87,
      color,
      "#271737",
      stand,
    );
    sign.position.set(0, 2.08, -0.76);
    const marker = world.gem(0, 1.68, 0, 0.35, color, stand);
    for (let j = 0; j < 6; j++) {
      const angle = (j * Math.PI) / 3;
      world.cylinder(
        2.11 * Math.cos(angle),
        0.37,
        2.11 * Math.sin(angle),
        0.31,
        0.71,
        "#574169",
        0,
        stand,
      );
    }
    return { id, marker, ring, position: v(x, 0, z), index: i };
  });
  const hero = figure(world, 0, 10, "#a989fd", "#1b214a");
  const player = hero.actor.position;
  let destination: T.Vector3 | null = null,
    elapsed = 0,
    closest = tables[0],
    range = 7,
    text = "Walk up to a table. Collect a stamp or enter its game.";
  const stamps = new Set<string>();
  const goal = [3, 5, 8][level];
  world.view(v(0, 9.5, 19), v(0, 1.8, -6));
  return {
    update(dt, input) {
      elapsed += dt;
      if (input.clicked) destination = world.aim(input, 0.02);
      const x = axis(input, "right", "left"),
        z = axis(input, "down", "up");
      if (x || z) destination = null;
      const direction = destination
        ? destination.clone().sub(player).setY(0)
        : v(x, 0, z);
      const moving = direction.length() > 0.21;
      if (moving) {
        direction.normalize();
        const to = player.clone().addScaledVector(direction, dt * 8.7);
        to.set(clamp(to.x, -13.1, 13.1), 0, clamp(to.z, -20.9, 15.4));
        for (const table of tables) {
          if (distance(to, table.position) < 1.62) {
            const offset = to.clone().sub(table.position).normalize();
            to.copy(table.position).addScaledVector(offset, 1.62);
          }
        }
        player.copy(to);
        hero.actor.rotation.y = Math.atan2(direction.x, direction.z);
      }
      hero.animate(elapsed, moving ? 4 : 0);
      for (const table of tables) {
        if (!world.reducedMotion) {
          table.marker.rotation.y += 0.65 * dt;
          table.marker.position.y =
            1.68 + Math.sin(elapsed * 2 + table.index) * 0.14;
        }
      }
      closest = tables.reduce(
        (near, table) =>
          distance(player, table.position) < distance(player, near.position)
            ? table
            : near,
        tables[0],
      );
      range = distance(player, closest.position);
      if (range < 3.2 && input.pressed.has("special")) {
        if (!stamps.has(closest.id)) {
          stamps.add(closest.id);
          text = "Stamp collected at " + arcadeGame(closest.id)!.title + ".";
          closest.marker.material = world.material(gold, 1.5);
          world.sound("collect");
          if (stamps.size >= goal)
            world.end({
              won: true,
              score: 100,
              detail:
                "You completed your tour with " +
                stamps.size +
                " table stamps.",
            });
        } else text = "You already collected this table’s stamp.";
      }
      if (range < 3.2 && input.pressed.has("action")) world.visit(closest.id);
      world.view(
        v(player.x * 0.66, 9.4, player.z + 9.4),
        v(player.x * 0.75, 1.52, player.z - 3.95),
        dt,
        5,
      );
    },
    frame: () => ({
      instruction:
        range < 3.2
          ? "Space opens " +
            arcadeGame(closest.id)!.title +
            ". Shift collects its stamp."
          : text,
      stats: [
        ["Closest table", arcadeGame(closest.id)!.title],
        ["Distance", range.toFixed(1) + " m"],
        ["Stamps", stamps.size + " / " + goal],
      ],
      progress: stamps.size / goal,
    }),
  };
};
