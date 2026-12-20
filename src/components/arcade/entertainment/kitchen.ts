import { beacon, followRoom, roomFloor, sign, walk } from "./interiors";
import { clamp, distance, v, type Setup } from "./world";

const recipes = [
  { name: "Pearl mushroom", color: "#eedbc4", seconds: 2.6 },
  { name: "Charred pepper", color: "#fa744b", seconds: 3.4 },
  { name: "Garden squash", color: "#ffbe54", seconds: 3 },
];
const colors = ["#9dddc9", "#f5a768", "#b6ceff"];

export const setupKitchen: Setup = (world, _game, level) => {
  if (level >= 3) return maintenance(world, _game, level - 3);
  world.light("#191421", "#594148", "#f9e6bb", 0.023, 2.2);
  roomFloor(world, 24, 18, "#302c38", "#51424e");
  world.box(0, 1.55, -9, 24, 3.1, 0.45, "#322939");
  world.box(0, 1.6, -8.74, 23.6, 1.3, 0.05, "#644c50");
  sign(world, "MIDNIGHT SERVICE", 0, 2.75, -8.72, "#ffcc97", 6.5);
  const positions = [-7, 0, 7];
  const labels = ["PREP", "STOVE", "PASS"];
  const counters = positions.map((x) => ({ x, z: -3.4, w: 4.6, d: 2.3 }));
  const stations = counters.map((f) => v(f.x, 0, f.z + 1.75));
  counters.forEach(({ x, z, w, d }, i) => {
    world.box(x, 0.52, z, w, 1.04, d, ["#387464", "#9b593c", "#354c69"][i]);
    world.box(x, 1.09, z, w + 0.19, 0.14, d + 0.16, "#ad9689");
    world.box(x, 0.69, z + 1.17, w - 0.2, 0.074, 0.095, colors[i], 0.42);
    for (const dx of [-1.55, 0, 1.55]) {
      world.cylinder(
        x + dx,
        1.2,
        z,
        0.42,
        0.15,
        i === 1 ? "#333038" : "#dfd5bf",
      );
      if (i === 0)
        world.ball(
          x + dx,
          1.43,
          z,
          0.23,
          recipes[dx < 0 ? 0 : dx > 0 ? 2 : 1].color,
        );
    }
    const marker = world.ring(x, 0.034, stations[i].z, 0.8, colors[i]);
    marker.rotation.x = -Math.PI / 2;
    sign(world, labels[i], x, 2.78, z - 0.68, colors[i]);
    beacon(world, x, z, colors[i], 13);
    world.cylinder(x, 2.65, -7.3, 0.39, 0.2, colors[i], 0.7);
  });
  for (const x of [-9, -3, 3, 9]) {
    world.box(x, 0.83, -8, 3.7, 1.66, 1, "#544354");
    world.box(x, 1.69, -8, 3.86, 0.1, 1.05, "#b78c72");
    for (const offset of [-1.2, 0, 1.2])
      world.cylinder(x + offset, 1.94, -7.92, 0.24, 0.43, "#7a8986");
  }
  const chef = walk(world, -7, -0.65, "#f3d7b8", counters, 24, 18);
  world.cylinder(0, 1.6, 0.025, 0.27, 0.23, "#ffffff", 0, chef.actor);
  const plate = world.group(0.45, 0.95, 0.22, chef.actor);
  world.cylinder(0, 0, 0, 0.24, 0.075, "#f5eee3", 0, plate);
  const meal = world.ball(0, 0.13, 0, 0.13, recipes[0].color, 0, plate);
  const burner = world.ring(0, 1.27, -3.4, 0.52, "#ff875b");
  burner.rotation.x = -Math.PI / 2;
  const total = 3 + level;
  const limit = [68, 75, 80][level];
  let stage = 0,
    served = 0,
    burned = 0,
    clock = 0,
    heat = 0,
    quality = 0;
  let message = "";
  const steps = [
    "Prep ingredients",
    "Start the stove",
    "Lift the pan",
    "Serve at the pass",
  ];
  const recipe = () => recipes[(served + level) % recipes.length];
  followRoom(world, chef.position, 1, 15.5, 9);
  return {
    update(dt, input) {
      clock += dt;
      chef.move(dt, input, clock, input.held.has("special") ? 7.5 : 5.3);
      if (stage === 2) {
        heat += dt / recipe().seconds;
        if (heat > 1.44 - level * 0.055) {
          stage = 0;
          burned++;
          message = "Pan burned. Prep a fresh portion.";
          world.sound("miss");
        }
      }
      if (input.pressed.has("action")) {
        const station = stage === 0 ? 0 : stage === 3 ? 2 : 1;
        if (distance(chef.position, stations[station]) > 1.6) {
          message =
            "Move up to the " + labels[station].toLowerCase() + " counter.";
        } else if (stage === 2 && heat < 0.82 + level * 0.04) {
          message = "Keep cooking. Aim for 100%.";
        } else {
          message = "";
          if (stage === 1) heat = 0;
          if (stage === 2) quality += 1 - Math.min(0.75, Math.abs(1 - heat));
          stage++;
          world.sound("collect");
          if (stage === 4) {
            served++;
            stage = 0;
            message = "Plate served.";
          }
        }
      }
      burner.visible = stage === 2;
      plate.visible = stage === 1 || stage === 3;
      meal.material = world.material(recipe().color);
      followRoom(world, chef.position, dt, 15.5, 9);
      if (served === total || clock >= limit || burned >= 3)
        world.end({
          won: served === total,
          score: Math.round(
            clamp((served * 0.72 + quality * 0.28) / total, 0, 1) * 100,
          ),
          detail:
            served === total
              ? "Dinner service complete."
              : `Service ended with ${served} of ${total} plates served.`,
        });
    },
    frame: () => ({
      instruction: message || `${recipe().name} · ${steps[stage]}.`,
      stats: [
        ["Station", labels[stage === 0 ? 0 : stage === 3 ? 2 : 1]],
        ["Plates", `${served}/${total}`],
        ["Heat", stage === 2 ? Math.round(heat * 100) + "%" : "—"],
        ["Time", Math.max(0, Math.ceil(limit - clock)) + " s"],
      ],
      progress: served / total,
    }),
  };
};

// The night engineer uses the same room controls as the original dinner shifts.
const maintenance: Setup = (world, _, level) => {
  world.light("#172033", "#343d51", "#adcfff", 0.016, 2.7);
  roomFloor(world, 24, 18, "#253345", "#445565");
  const sites = [
    [-8, -6],
    [0, -6],
    [8, -6],
    [8, 5],
    [-8, 5],
  ];
  const orders = [
    [0, 1, 2],
    [4, 0, 2, 3],
    [3, 0, 4, 2, 1],
  ][level];
  const tasks = ["Lift", "Vent", "Pump", "Alarm", "Fridge"];
  const bays = sites.map(([x, z], i) => {
    world.box(x, 1, z, 3, 2, 1.2, "#38475a");
    for (let n = 0; n < 4; n++)
      world.box(x, 0.4 + n * 0.24, z + 0.63, 2.5, 0.1, 0.14, "#1a2539");
    const led = world.box(x, 1.65, z + 0.65, 2.44, 0.24, 0.1, "#ffba67", 0.6);
    sign(world, i + 1 + " " + tasks[i], x, 2.7, z, "#ffffff", 3.25);
    return { led, p: v(x, 0, z + 1.5) };
  });
  const dock = v(0, 0, 1);
  world.ring(0, 0.06, 1, 1.5, "#59dce8").rotation.x = Math.PI / 2;
  sign(world, "CHARGE", 0, 0.7, 0, "#80e3ff");
  const worker = walk(
    world,
    0,
    1,
    "#ebb164",
    sites.map(([x, z]) => ({ x, z, w: 3, d: 1.2 })),
    24,
    18,
  );
  let energy = 100,
    time = 0,
    step = 0,
    work = 0;
  const limit = [95, 83, 76][level];
  const nearby = () =>
    step < orders.length && distance(bays[orders[step]].p, worker.position) < 2;
  const charging = () => distance(worker.position, dock) < 1.5;
  followRoom(world, worker.position, 1, 17, 8);
  const route = () =>
    orders
      .slice(step)
      .map((i) => String(i + 1))
      .join(" → ");
  return {
    update(dt, input) {
      if (step >= orders.length) return;
      time += dt;
      const fast = input.held.has("special");
      worker.move(dt, input, time, fast ? 7.3 : 4.6);
      followRoom(world, worker.position, dt, 17, 8);
      energy = clamp(energy + dt * (charging() ? 22 : fast ? -4 : -1), 0, 100);
      if (nearby() && input.held.has("action") && energy > 0) {
        work += dt / 1.25;
        energy = Math.max(0, energy - dt * 12);
        if (work >= 1) {
          bays[orders[step]].led.material = world.material("#70eabb", 0.7);
          world.sound("collect");
          step++;
          work = 0;
        }
      }
      const won = step === orders.length;
      if (won || time >= limit || energy <= 0)
        world.end({
          won,
          score: won
            ? 80 + Math.round(energy * 0.2)
            : Math.round((step / orders.length) * 75),
          detail: won
            ? "All units online before dawn."
            : energy <= 0
              ? "Battery depleted. Visit the central ring to recharge."
              : "Shift ended with outstanding repairs.",
        });
    },
    frame: () => ({
      instruction:
        step === orders.length
          ? "Shift complete."
          : nearby()
            ? "Hold Use station to repair " + tasks[orders[step]]
            : charging()
              ? "Recharging. Follow the dispatch order."
              : energy < 28
                ? "Low battery. Return to the center."
                : "Walk to " +
                  tasks[orders[step]] +
                  " · " +
                  Math.round(distance(bays[orders[step]].p, worker.position)) +
                  " m",
      stats: [
        ["Dispatch", route() || "Complete"],
        ["Energy", Math.ceil(energy) + "%"],
        ["Repair", Math.floor(work * 100) + "%"],
        ["Time", Math.max(0, Math.ceil(limit - time)) + " s"],
      ],
      progress: (step + work) / orders.length,
    }),
  };
};
