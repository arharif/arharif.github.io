import { beacon, followRoom, roomFloor, sign } from "./interiors";
import { axis, clamp, distance, random, v, type Setup } from "./world";

export const setupScrap: Setup = (world, _game, level) => {
  world.light("#21102e", "#50364d", "#c1bfff", 0.022, 2.6);
  roomFloor(world, 28, 23, "#372b49", "#57416c");
  for (const side of [-1, 1]) {
    world.box(side * 13.9, 0.66, 0, 0.24, 1.3, 22.9, "#995476");
    world.box(0, 0.66, side * 11.45, 27.9, 1.3, 0.25, "#995476");
    world.box(side * 13.75, 0.86, 0, 0.065, 0.12, 22, "#fc8adb", 0.46);
  }
  const foundry = v(8.4, 0, -6.7);
  world.cylinder(foundry.x, 0.035, foundry.z, 2.15, 0.09, "#813139");
  world.cylinder(foundry.x, 0.086, foundry.z, 1.35, 0.09, "#fd7e4f", 0.45);
  for (const radius of [0.8, 1.65, 2.15]) {
    const ring = world.ring(foundry.x, 0.13, foundry.z, radius, "#ffd179");
    ring.rotation.x = -Math.PI / 2;
  }
  sign(world, "FOUNDRY", foundry.x, 2.7, foundry.z - 1.83, "#ffcc84");
  sign(world, "SCRAP CARNIVAL", 0, 3.75, -11.18, "#f0b8ff", 6.4);
  for (const x of [-12, -9, 0, 11]) {
    world.box(x, 0.94, -10.73, 1.3, 1.83, 0.78, "#703b81");
    world.box(x, 1.15, -10.27, 1.06, 0.31, 0.08, "#da85e8", 0.48);
  }
  beacon(world, foundry.x, foundry.z, "#ff895d");
  const buggy = world.group(-3.5, 0, 4.2);
  world.box(0, 0.47, 0, 1.2, 0.46, 1.65, "#883aaf", 0.17, buggy);
  world.box(0, 0.77, -0.27, 0.72, 0.36, 0.65, "#3b2a56", 0, buggy);
  for (const x of [-0.68, 0.68]) {
    for (const z of [-0.55, 0.55]) {
      const tire = world.cylinder(x, 0.3, z, 0.31, 0.24, "#1c1730", 0, buggy);
      tire.rotation.z = Math.PI / 2;
    }
  }
  const magnet = world.ring(0, 0.19, 0, 1.16, "#8bf5ee", buggy);
  magnet.rotation.x = -Math.PI / 2;
  const velocity = v(0, 0, 0);
  const rng = random(502 + level);
  const pieces = Array.from({ length: 10 + level * 2 }, (_, i) => {
    const x = i < 2 ? 3.4 + i * 2 : -11 + rng() * 16;
    const z = i < 2 ? -4.6 - i * 3 : -8.8 + rng() * 17.5;
    const craft = world.gem(x, 0.58, z, 0.53, i % 2 ? "#5de7cf" : "#ffd07b");
    return { craft, velocity: v(0, 0, 0), spent: false };
  });
  const bumpers = Array.from({length: 3 + level}, (_, i) => {
    const bumper = world.group(-7 + i * 3.6, 0, -2.8 + (i % 2) * 5.4);
    world.cylinder(0, 0.35, 0, 0.9, 0.7, "#8a4a87", 0.12, bumper);
    world.cylinder(0, 0.79, 0, 0.65, 0.23, "#d76feb", 0.44, bumper);
    return { bumper, z: bumper.position.z, i };
  });
  let clock = 0, gathered = 0, cooldown = 0, boost = 0, pull = true;
  const total = 4 + level;
  const limit = 78 - level * 5;
  followRoom(world, buggy.position, 1, 19.4, 10);
  return {
    update(dt, input) {
      clock += dt;
      boost = Math.max(0, boost - dt);
      cooldown -= dt;
      if (input.pressed.has("action")) {
        pull = !pull;
        magnet.material = world.material(pull ? "#8bf5ee" : "#ff91e8", 0.6);
        world.sound("collect");
      }
      if (input.pressed.has("special") && cooldown <= 0) {
        boost = 0.36;
        cooldown = 2.2;
      }
      const steering = v(axis(input, "right", "left"), 0, axis(input, "down", "up")).normalize();
      velocity.addScaledVector(steering, (boost ? 52 : 29) * dt).multiplyScalar(Math.exp(-2.9 * dt));
      buggy.position.addScaledVector(velocity, dt);
      buggy.position.x = clamp(buggy.position.x, -12.8, 12.8);
      buggy.position.z = clamp(buggy.position.z, -10.45, 10.45);
      if (velocity.lengthSq() > 0.45) buggy.rotation.y = Math.atan2(velocity.x, velocity.z);
      for (const { bumper, z, i } of bumpers) {
        bumper.position.z = z + Math.sin(clock * (0.8 + level * 0.28) + i) * (1 + level * 0.25);
        const normal = buggy.position.clone().sub(bumper.position).normalize();
        if (distance(buggy.position, bumper.position) < 1.35 && velocity.dot(normal) < 0) {
          velocity.addScaledVector(normal, 12);
          world.sound("hit");
        }
      }
      for (const piece of pieces) {
        if (piece.spent) continue;
        const pos = piece.craft.position;
        const gap = distance(pos, buggy.position);
        if (gap < 6.2 && gap > 0.12) {
          const force = v(buggy.position.x - pos.x, 0, buggy.position.z - pos.z).normalize();
          piece.velocity.addScaledVector(force, dt * (pull ? 22 * clamp((gap - 1.06) / 1.8, -0.3, 1) : -32));
        }
        for (const { bumper } of bumpers) {
          if (distance(pos, bumper.position) < 1.15)
            piece.velocity.addScaledVector(pos.clone().sub(bumper.position).setY(0).normalize(), 17 * dt);
        }
        piece.velocity.multiplyScalar(Math.exp(-1.2 * dt)).clampLength(0, 17);
        pos.addScaledVector(piece.velocity, dt);
        if (Math.abs(pos.x) > 13.25) {
          pos.x = clamp(pos.x, -13.25, 13.25);
          piece.velocity.x *= -0.62;
        }
        if (Math.abs(pos.z) > 10.85) {
          pos.z = clamp(pos.z, -10.85, 10.85);
          piece.velocity.z *= -0.62;
        }
        piece.craft.rotation.y += dt * (0.5 + piece.velocity.length() * 0.4);
        if (distance(pos, foundry) < 1.45) {
          piece.spent = true;
          piece.craft.visible = false;
          gathered++;
          world.sound("collect");
        }
      }
      followRoom(world, buggy.position, dt, 19.4, 10);
      if (gathered >= total || clock > limit)
        world.end({
          won: gathered >= total,
          score: Math.round(clamp(gathered / total, 0, 1) * (85 + 15 * clamp(1 - clock / limit, 0, 1))),
          detail: gathered >= total ? "The foundry quota is filled." : "The shift ended before the foundry quota was filled.",
        });
    },
    frame: () => ({
      instruction: pull ? "Tow scrap through the foundry, or get behind it and switch to Push." : "Push scrap into the glowing foundry. Switch back to Pull to gather the next load.",
      stats: [["Polarity", pull ? "Pull" : "Push"], ["Scrap", `${gathered}/${total}`],
        ["Boost", cooldown > 0 ? cooldown.toFixed(1) + " s" : "Ready"], ["Time", Math.max(0, Math.ceil(limit - clock)) + " s"]],
      progress: gathered / total,
    }),
  };
};
