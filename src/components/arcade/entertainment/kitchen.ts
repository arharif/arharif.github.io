import { beacon, followRoom, roomFloor, sign, walk } from "./interiors";
import { clamp, distance, v, type Setup } from "./world";

const recipes = [
  { name: "Pearl mushroom", color: "#eedbc4", seconds: 2.6 },
  { name: "Charred pepper", color: "#fa744b", seconds: 3.4 },
  { name: "Garden squash", color: "#ffbe54", seconds: 3 },
];
const colors = ["#9dddc9", "#f5a768", "#b6ceff"];

export const setupKitchen: Setup = (world, _game, level) => {
  world.light("#191421", "#594148", "#f9e6bb", 0.023, 2.2);
  roomFloor(world, 24, 18, "#302c38", "#51424e");
  world.box(0, 1.55, -9, 24, 3.1, 0.45, "#322939");
  world.box(0, 1.6, -8.74, 23.6, 1.3, 0.05, "#644c50");
  sign(world, "MIDNIGHT SERVICE", 0, 2.75, -8.72, "#ffcc97", 6.5);
  const positions = [-7, 0, 7];
  const labels = ["PREP", "STOVE", "PASS"];
  const counters = positions.map(x => ({ x, z: -3.4, w: 4.6, d: 2.3 }));
  const stations = counters.map(f => v(f.x, 0, f.z + 1.75));
  counters.forEach(({ x, z, w, d }, i) => {
    world.box(x, 0.52, z, w, 1.04, d, ["#387464", "#9b593c", "#354c69"][i]);
    world.box(x, 1.09, z, w + 0.19, 0.14, d + 0.16, "#ad9689");
    world.box(x, 0.69, z + 1.17, w - 0.2, 0.074, 0.095, colors[i], 0.42);
    for (const dx of [-1.55, 0, 1.55]) {
      world.cylinder(x + dx, 1.2, z, 0.42, 0.15, i === 1 ? "#333038" : "#dfd5bf");
      if (i === 0) world.ball(x + dx, 1.43, z, 0.23, recipes[dx < 0 ? 0 : dx > 0 ? 2 : 1].color);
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
    for (const offset of [-1.2, 0, 1.2]) world.cylinder(x + offset, 1.94, -7.92, 0.24, 0.43, "#7a8986");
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
  let stage = 0, served = 0, burned = 0, clock = 0, heat = 0, quality = 0;
  let message = "";
  const steps = ["Prep ingredients", "Start the stove", "Lift the pan", "Serve at the pass"];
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
          message = "Move up to the " + labels[station].toLowerCase() + " counter.";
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
          score: Math.round(clamp((served * 0.72 + quality * 0.28) / total, 0, 1) * 100),
          detail: served === total ? "Dinner service complete." : `Service ended with ${served} of ${total} plates served.`,
        });
    },
    frame: () => ({
      instruction: message || `${recipe().name} · ${steps[stage]}.`,
      stats: [["Station", labels[stage === 0 ? 0 : stage === 3 ? 2 : 1]], ["Plates", `${served}/${total}`],
        ["Heat", stage === 2 ? Math.round(heat * 100) + "%" : "—"], ["Time", Math.max(0, Math.ceil(limit - clock)) + " s"]],
      progress: served / total,
    }),
  };
};
