import * as T from "three";
import { createOdyssey, timeGoals } from "../odyssey";
import { axis, figure, tree, v, random, type Setup } from "./world";

export const celestial: Setup = (world, _game, level, campaign) => {
  const stage = level - 3;
  const { state, step, instruction, stars } = createOdyssey(stage, campaign);
  const { player, velocity, islands, gate, crossing } = state;
  const sky = ["#4696b6", "#9373ae", "#322464"][stage];
  const grass = ["#56b897", "#83cdba", "#8269c9"][stage];
  const bloom = ["#ffa17f", "#ffcc7b", "#fc85af"][stage];
  world.light(sky, "#454070", "#fff0de", 0.012, 2.75);
  const rng = random(120 + stage);
  world.stars(640, 200, stage, "#f7eecc");
  const planet = world.ball(-25, 23, -88, 16, "#ffdfb0", 0.27);
  const orbit = world.ring(-25, 23, -88, 22, "#ffd9ad");
  orbit.rotation.set(1.3, 0.36, 0.15);
  for (let i = 0; i < 34; i++) {
    const x = (i % 2 ? -1 : 1) * (15 + rng() * 47);
    const cloud = world.ball(x, rng() * 18 - 12, 6 - rng() * 125, 4 + rng() * 9, "#e4d6fc");
    cloud.scale.y *= 0.19;
    cloud.castShadow = false;
  }
  islands.forEach(({ x, y, z, width, depth }, i) => {
    const base = world.mesh("floating-crag", () => new T.ConeGeometry(1, 1, 7), "#624b70");
    base.position.set(x, y - 3.8, z);
    base.rotation.x = Math.PI;
    base.scale.set(width * 0.55, 6, depth * 0.55);
    world.box(x, y - 0.76, z, width, 1.45, depth, "#845569");
    world.box(x, y - 0.34, z, width + 0.12, 0.12, depth + 0.12, "#f6b778", 0.4);
    world.box(x, y - 0.12, z, width + 0.2, 0.25, depth + 0.2, grass);
    for (const side of [-1, 1]) {
      const edge = x + side * (width / 2 - 0.56);
      tree(world, edge, z - 2, y, 1.2 + rng() * 0.55, i % 2 === 0 ? bloom : "#2b847c");
      world.cylinder(edge, y + 0.42, z + depth * 0.34, 0.25, 0.84, "#614a6c");
      world.ball(edge, y + 0.99, z + depth * 0.34, 0.29, "#ffee9c", 0.9);
      for (let n = 0; n < 5; n++)
        world.gem(edge - side * rng() * 0.46, y + 0.2, z + rng() * 3.8 - 1.4, 0.15 + rng() * 0.15, bloom);
      if (i % 2 === 1) world.box(edge, y - 6, z + depth / 2, 1.1, 11, 0.1, "#64dce3", 0.45);
    }
  });
  const shards = state.fragments.map((p) => world.gem(p.x, p.y + 1, p.z, 0.62, "#ffbb22"));
  const markers = state.fragments.map((p) => {
    const ring = world.ring(p.x, p.y + 0.05, p.z, 1.35, "#ffed9c");
    ring.rotation.x = Math.PI / 2;
    return ring;
  });
  const enemies = state.hostiles.map((e) => {
    const drone = world.group(e.x, e.y, e.z);
    world.ball(0, 0, 0, 0.6, "#932951", 0, drone);
    world.box(0, 0, 0.49, 0.62, 0.19, 0.18, "#ff671e", 0.65, drone);
    for (const side of [-1, 1]) world.gem(0.74 * side, 0, 0, 0.28, "#fe8f63", drone);
    return drone;
  });
  const bridge = world.group(crossing.x, crossing.y, crossing.z);
  world.box(0, -0.18, 0, crossing.width, 0.34, crossing.depth, "#3dbdbb", 0.12, bridge);
  for (const side of [-1, 1])
    world.box(side * 2.16, 0.02, 0, 0.15, 0.09, crossing.depth, "#91ffef", 0.9, bridge);
  for (let z = -crossing.depth / 2 + 0.6; z < crossing.depth / 2; z += 1.45)
    world.box(0, 0.01, z, 4.25, 0.02, 0.14, "#d7ffff", 0.3, bridge);
  const switches = state.plates.map((p) => world.cylinder(p.x, p.y + 0.08, p.z, 1, 0.16, "#fd9064"));
  const rotor = world.group(7, gate.y + 5, gate.z);
  if (stage === 2) {
    world.cylinder(7, gate.y + 2.5, gate.z - 0.6, 0.9, 6, "#d4ae97");
    for (let i = 0; i < 4; i++) {
      const blade = world.group(0, 0, 0, rotor);
      blade.rotation.z = Math.PI * 0.5 * i;
      world.box(0.25, 2.1, 0, 0.7, 4, 0.19, "#ffcf77", 0.4, blade);
    }
  }
  const gateRing = world.ring(0, gate.y + 2, gate.z, 2.15, "#85f8e0");
  world.ring(0, gate.y + 2, gate.z, 2.4, "#ffd173");
  for (const side of [-1, 1]) world.cylinder(2.9 * side, gate.y + 2, gate.z, 0.4, 4, "#c59c76");
  const runner = figure(world, 0, 0, "#ff8f3d", "#282752");
  const nova = world.group(player.x + 1, player.y + 1.9, player.z);
  world.ball(0, 0, 0, 0.34, "#fff1c9", 0.18, nova);
  world.box(0, 0, 0.27, 0.54, 0.27, 0.12, "#142941", 0, nova);
  for (const side of [-1, 1]) {
    world.ball(0.11 * side, 0.02, 0.35, 0.05, "#63fbfc", 0.9, nova);
    world.box(0.4 * side, 0.04, 0, 0.24, 0.1, 0.2, "#55e3ea", 0.6, nova);
  }
  const shadow = world.cylinder(player.x, 0.04, player.z, 0.42, 0.015, "#385054");
  function draw(dt: number) {
    const t = state.seconds,
      motion = world.reducedMotion ? 0 : t;
    runner.actor.position.set(player.x, player.y, player.z);
    if (Math.hypot(velocity.x, velocity.z) > 0.1)
      runner.actor.rotation.y = Math.atan2(velocity.x, velocity.z);
    runner.animate(t, state.airborne ? 0 : Math.hypot(velocity.x, velocity.z));
    shadow.visible = !state.airborne;
    shadow.position.set(player.x, player.y + 0.05, player.z);
    nova.position.lerp(
      v(player.x + 0.93, player.y + 1.94 + 0.15 * Math.sin(motion * 3), player.z + 0.18),
      1 - Math.exp(-8 * dt),
    );
    nova.rotation.y = Math.sin(motion) * 0.5;
    planet.position.y = 23 + Math.sin(motion * 0.11);
    shards.forEach((gem, i) => {
      markers[i].visible = i === state.found;
      gem.visible = i >= state.found;
      gem.rotation.y = motion * 1.8;
      gem.position.y = state.fragments[i].y + 1.05 + Math.sin(motion * 2 + i) * 0.16;
    });
    enemies.forEach((drone, i) => {
      drone.visible = state.hostiles[i].active;
      drone.position.x = state.hostiles[i].x;
    });
    switches.forEach((disc, i) => {
      const lit = [1, 0, 2].indexOf(i) < state.charge;
      disc.material = world.material(lit ? "#4cf9bd" : "#ff9254", 0.55);
    });
    if (state.open) rotor.rotation.z += dt * 1.9;
    gateRing.visible = state.open;
    bridge.visible = state.open;
    bridge.position.z = crossing.z;
    const height = Math.max(-1, player.y);
    world.view(
      v(player.x * 0.91, height + 5.15, player.z + 7.7),
      v(player.x * 0.78, height + 0.3, player.z - 4.6),
      dt,
      10,
    );
  }
  draw(1);
  return {
    update(dt, input) {
      const { hearts, found, charge, airborne } = state;
      step(dt, {
        x: axis(input, "right", "left"),
        z: axis(input, "down", "up"),
        jump: input.pressed.has("action"),
        hold: input.held.has("action"),
        dash: input.pressed.has("special"),
      });
      if (state.hearts < hearts) world.sound("hit");
      else if (state.found > found || state.charge > charge) world.sound("collect");
      else if (!airborne && state.airborne) world.sound("win");
      draw(dt);
      if (state.won || state.lost) {
        const earned = stars();
        world.end({
          won: state.won,
          score: state.won ? 55 + earned * 15 : Math.floor((state.found / state.fragments.length) * 50),
          detail: state.won
            ? `${earned} / 3 stars · ${state.seconds.toFixed(1)} s. ${stage === 2 ? "Sunken Gardens is back online." : "NOVA has restored this gate."}`
            : "Out of hearts. Jump twice to cross wide gaps and dash through sentries.",
          stageRecord: state.won ? { stage, stars: earned, seconds: state.seconds } : undefined,
        });
      }
    },
    frame: () => ({
      instruction: instruction(),
      stats: [
        ["Fragments", state.found + "/" + state.fragments.length],
        ["Hearts", state.hearts],
        ["Time", state.seconds.toFixed(1) + " s"],
        ["Star time", timeGoals[stage] + " s"],
      ],
      progress: (state.found + Number(state.won)) / (state.fragments.length + 1),
    }),
  };
};
