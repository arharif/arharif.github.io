import * as T from "three";
import {
  approach,
  axis,
  clamp,
  random,
  v,
  type Setup,
  type World,
} from "./world";

function ship(world: World, spacecraft: boolean) {
  const body = world.group();
  if (spacecraft) {
    world.box(0, 0.08, 0, 1.35, 0.55, 3.8, "#7991c5", 0, body);
    const nose = world.mesh(
      "space nose",
      () => new T.ConeGeometry(1, 1, 4),
      "#aac6e1",
      0,
      body,
    );
    nose.rotation.x = -Math.PI / 2;
    nose.scale.set(0.94, 1.46, 0.77);
    nose.position.set(0, 0.06, -2.16);
    world.ball(0, 0.35, -0.48, 0.48, "#24557b", 0.4, body).scale.z = 0.9;
    for (const side of [-1, 1]) {
      world.box(
        side * 1.03,
        -0.02,
        0.03,
        1.12,
        0.18,
        2.65,
        "#b5a8e3",
        0,
        body,
      ).rotation.y = side * 0.22;
      world.box(side * 1.54, 0.01, 0.88, 0.56, 0.4, 1.35, "#494771", 0, body);
      world.box(
        side * 1.54,
        0.07,
        1.58,
        0.37,
        0.23,
        0.16,
        "#82f3ff",
        1.3,
        body,
      );
    }
  } else {
    const fuselage = world.ball(0, 0.06, 0, 0.54, "#f5eee1", 0, body);
    fuselage.scale.z = 2.35;
    world.box(0, 0.02, 0.12, 5.85, 0.13, 0.89, "#e9ecea", 0, body);
    world.box(0, 0.05, 1.98, 2.3, 0.12, 0.5, "#d8e6e6", 0, body);
    world.box(0, 0.49, 1.89, 0.13, 0.93, 0.52, "#e9ac7b", 0, body).rotation.x =
      -0.24;
    world.ball(0, 0.39, -0.45, 0.36, "#2a688a", 0.11, body).scale.z = 0.62;
    for (const side of [-1, 1]) {
      world.box(
        side * 2.9,
        0.055,
        0.11,
        0.23,
        0.14,
        0.91,
        side === 1 ? "#64dcb9" : "#f88193",
        0.4,
        body,
      );
      world.cylinder(
        side * 0.48,
        -0.3,
        0.32,
        0.19,
        0.12,
        "#323b50",
        0,
        body,
      ).rotation.z = Math.PI / 2;
    }
    const propeller = world.group(0, 0.05, -1.38, body);
    world.box(0, 0, 0, 1.45, 0.075, 0.08, "#ede5d7", 0, propeller);
    world.box(0, 0, 0, 0.07, 1.45, 0.08, "#727b8d", 0, propeller);
    return { body, propeller };
  }
  return { body, propeller: null };
}
const heading = (yaw: number, pitch: number) =>
  v(
    Math.sin(yaw) * Math.cos(pitch),
    Math.sin(pitch),
    -Math.cos(yaw) * Math.cos(pitch),
  );

const orbit: Setup = (world, game, level) => {
  world.light(
    ["#1b2044", "#191b38", "#2a1b48"][level],
    "#30253e",
    "#c8c5ff",
    0.0032,
    2.7,
  );
  world.stars(2200, 530, 81);
  const rng = random(208 + level);
  const planet = world.ball(-87, 39, -159, 36, "#7156a1");
  world.ring(-87, 39, -159, 49, "#c2aac9").rotation.set(1.16, 0.41, -0.29);
  world.ball(76, 44, -100, 14, "#658aaf");
  for (let i = 0; i < 12; i++) {
    const cloud = world.ball(
      planet.position.x + (rng() - 0.5) * 35,
      planet.position.y + (rng() - 0.5) * 28,
      -130 + rng() * 6,
      5 + rng() * 7,
      ["#9d7eb0", "#9e7199", "#8460ad"][i % 3],
    );
    cloud.scale.y *= 0.3;
  }
  const targets = [
    [
      [0, 0, -24],
      [17, 7, -50],
      [-3, -4, -75],
    ],
    [
      [8, 3, -26],
      [-15, 12, -46],
      [25, -7, -78],
      [9, 0, -104],
    ],
    [
      [12, 12, -28],
      [-20, -8, -53],
      [29, 13, -82],
      [-10, -14, -113],
      [17, 2, -131],
    ],
  ][level].map(([x, y, z], i) => {
    const group = world.group(x, y, z);
    const core = world.gem(0, 0, 0, 0.63, "#85f5e5", group);
    const band = world.ring(0, 0, 0, 2.8, "#817acf", group);
    band.rotation.y = 0.46 * i;
    return { group, core, band };
  });
  const base = world.group(0, 0, 2);
  const baseBand = world.ring(0, 0, 0, 6.5, "#8adaf7", base);
  baseBand.rotation.x = Math.PI / 2;
  world.cylinder(0, -1.8, 0, 4, 0.78, "#47658a", 0.23, base);
  for (const x of [-3.4, 3.4]) world.gem(x, -0.75, 0, 0.69, "#a2eaf4", base);
  const rocks = Array.from({ length: 58 + level * 24 }, (_, i) => {
    const x = (rng() - 0.5) * 160,
      y = (rng() - 0.5) * 85,
      z = -rng() * 160 + 10;
    const size = 1.1 + rng() * 4.5;
    const rock = world.mesh(
      "asteroid " + (i % 3),
      () => new T.IcosahedronGeometry(1, i % 3 === 0 ? 0 : 1),
      ["#756484", "#645d8d", "#77738d"][i % 3],
    );
    rock.position.set(x, y, z);
    rock.scale.set(size, size * 0.61, size * 0.81);
    rock.rotation.set(rng() * 4, rng() * 4, rng() * 4);
    if (
      [...targets.map((item) => item.group), base].some(
        (item) => item.position.distanceTo(rock.position) < size + 5,
      )
    )
      rock.position.x += Math.sign(x || 1) * 21;
    return { rock, size };
  });
  const craft = ship(world, true).body;
  let yaw = 0,
    pitch = 0,
    speed = 5,
    hull = 100,
    fuel = 100,
    recovered = 0,
    time = 0,
    cooldown = 0;
  const fuelCost = [1.5, 2.1, 2.5][level];
  const next = () => targets[recovered]?.group ?? base;
  function camera(dt: number) {
    const d = heading(yaw, pitch);
    world.view(
      craft.position
        .clone()
        .addScaledVector(d, -8)
        .add(v(0, 3.1, 0)),
      craft.position.clone().addScaledVector(d, 12),
      dt,
      5,
    );
  }
  let scan = 0;
  camera(1);
  return {
    update(dt, input) {
      time += dt;
      cooldown = Math.max(0, cooldown - dt);
      const turn = axis(input, "right", "left"),
        climb = axis(input, "up", "down");
      yaw += turn * dt * 1.31;
      pitch = clamp(pitch + climb * dt * 1.05, -1.38, 1.38);
      const brake = input.held.has("special"),
        thrust = input.held.has("action") && fuel > 0 && !brake;
      speed = approach(
        speed,
        thrust ? 20 : brake ? 0 : Math.min(speed, 8.3),
        dt * (brake ? 16 : 8),
      );
      if (thrust) fuel = Math.max(0, fuel - dt * fuelCost);
      const old = craft.position.clone();
      craft.position.addScaledVector(heading(yaw, pitch), speed * dt);
      craft.rotation.set(pitch, -yaw, -turn * 0.28, "YXZ");
      if (craft.position.distanceTo(base.position) < 8 && speed < 4)
        fuel = Math.min(100, fuel + dt * 14);
      for (const rock of rocks) {
        rock.rock.rotation.y += dt * 0.18;
        if (
          !cooldown &&
          rock.rock.position.distanceTo(craft.position) <
            rock.size * 0.72 + 0.63
        ) {
          craft.position.copy(old);
          speed *= -0.24;
          hull -= 17;
          cooldown = 1.25;
          world.sound("hit");
        }
      }
      targets.forEach((target, i) => {
        target.core.rotation.y += dt * 2;
        target.band.material = world.material(
          i === recovered ? "#88f5e9" : "#8679b8",
          i === recovered ? 0.9 : 0.26,
        );
      });
      const near = craft.position.distanceTo(next().position);
      scan =
        recovered < targets.length && near < 5 && Math.abs(speed) < 5
          ? scan + dt
          : 0;
      if (scan >= 0.65) {
        scan = 0;
        targets[recovered].group.visible = false;
        recovered++;
        world.sound("collect");
      }
      camera(dt);
      const finished =
        recovered === targets.length &&
        craft.position.distanceTo(base.position) < 5 &&
        speed < 6;
      if (finished || hull <= 0 || time >= 180 || craft.position.length() > 280)
        world.end({
          won: finished,
          score: finished
            ? Math.round(82 + hull * 0.18)
            : Math.round((recovered / targets.length) * 74),
          detail: finished
            ? "All beacons returned to the relay."
            : `${recovered} of ${targets.length} beacons recovered.`,
        });
    },
    frame() {
      const target = next().position.clone().sub(craft.position);
      const bearing = Math.atan2(target.x, -target.z) - yaw;
      const bearingText = Math.atan2(Math.sin(bearing), Math.cos(bearing));
      const vertical = target.y;
      return {
        instruction: `${recovered === targets.length ? "Dock at relay below 6 m/s" : target.length() < 9 ? (scan ? "Scanning " + Math.floor((scan / 0.65) * 100) + "%" : "Brake to scan within 5 m") : `Recover beacon ${recovered + 1}`} · ${target.length().toFixed(0)} m · ${bearingText > 0.22 ? "right" : bearingText < -0.22 ? "left" : "ahead"}${Math.abs(vertical) > 2.1 ? (vertical > 0 ? " and above" : " and below") : ""}`,
        stats: [
          ["Beacons", recovered + "/" + targets.length],
          ["Speed", Math.round(speed) + " m/s"],
          ["Hull", Math.max(0, hull) + "%"],
          ["Fuel", Math.round(fuel) + "%"],
        ],
        progress: recovered / targets.length,
      };
    },
  };
};

const approachFlight: Setup = (world, game, level) => {
  world.light(
    ["#8cbccc", "#b6a6ac", "#6479a7"][level],
    "#6a7465",
    "#fff0d1",
    0.005,
    3.1,
  );
  world.box(0, -0.46, 0, 275, 0.8, 380, "#739277");
  world.box(-87, -0.39, 8, 95, 0.81, 370, "#579cae");
  const rng = random(56);
  for (let i = 0; i < 55; i++) {
    const x = (rng() > 0.5 ? 1 : -1) * (22 + rng() * 102),
      z = (rng() - 0.5) * 360;
    if (x < -39 && x > -135) continue;
    const mound = world.mesh(
      "hill",
      () => new T.ConeGeometry(1, 1, 6),
      ["#6f9278", "#789880", "#5f8385"][i % 3],
    );
    mound.position.set(x, 0, z);
    mound.scale.set(8 + rng() * 18, 5 + rng() * 21, 10 + rng() * 20);
  }
  const runwayTop = 22,
    runwayBottom = level === 2 ? -43 : -62,
    runwayLength = runwayTop - runwayBottom;
  world.box(
    0,
    0.015,
    (runwayTop + runwayBottom) / 2,
    11,
    0.13,
    runwayLength,
    "#485263",
  );
  for (let z = runwayBottom + 3; z < runwayTop; z += 4.2) {
    world.box(0, 0.09, z, 0.13, 0.022, 1.9, "#f0f2ec");
    for (const side of [-1, 1])
      world.ball(side * 5.36, 0.13, z, 0.09, "#f8f2b8", 0.9);
  }
  for (const z of [runwayTop - 1.05, runwayBottom + 1.05])
    for (let x = -4.2; x <= 4.2; x += 0.77)
      world.box(x, 0.094, z, 0.31, 0.03, 1.73, "#f4efde");
  for (let z = runwayTop + 6; z <= runwayTop + 28; z += 4)
    for (const side of [-1, 1])
      world.ball(side * 2, 0.17, z, 0.17, "#f49983", 0.65);
  for (const [x, z] of [
    [11, -27],
    [16, -14],
    [11, -48],
  ]) {
    world.box(x, 1.4, z, 6, 2.8, 6, "#9b9d94");
    world.box(x, 2.9, z, 6.3, 0.32, 6.4, "#586c83");
    world.box(x - 3.01, 1.2, z, 0.045, 1.7, 3.6, "#c6d6d0", 0.04);
  }
  for (let i = 0; i < 27; i++) {
    const cloud = world.ball(
      (rng() - 0.5) * 260,
      32 + rng() * 20,
      (rng() - 0.5) * 222,
      4 + rng() * 12,
      "#e5e4e1",
    );
    cloud.scale.y *= 0.18;
    cloud.scale.x *= 1.56;
    cloud.castShadow = false;
  }
  const gates = [
    { x: level ? 2 : 0, y: 11.3, z: 79, r: 5.1 },
    { x: 0, y: 6.1, z: 44, r: 4.35 },
  ].map((p) => ({
    ...p,
    mesh: world.ring(p.x, p.y, p.z, p.r, "#dcf6a6"),
    checked: false,
    passed: false,
  }));
  const { body, propeller } = ship(world, false);
  body.position.set(level === 2 ? -5 : 0, 15.7, 114);
  let bank = 0,
    yaw = 0,
    pitch = -0.07,
    speed = 16,
    vertical = -1.35,
    time = 0,
    hits = 0,
    grounded = false,
    braking = false;
  let note = "Line up on the approach rings.";
  function camera(dt: number) {
    const actual = heading(yaw, pitch);
    world.view(
      body.position
        .clone()
        .addScaledVector(actual, -8.2)
        .add(v(0, 4.2, 0)),
      body.position
        .clone()
        .addScaledVector(actual, 17)
        .add(v(0, -1.2, 0)),
      dt,
      6,
    );
  }
  camera(1);
  return {
    update(dt, input) {
      time += dt;
      const turn = axis(input, "right", "left"),
        climb = axis(input, "up", "down"),
        throttle = input.held.has("action");
      braking = input.held.has("special");
      const prev = body.position.clone();
      if (!grounded) {
        bank = approach(bank, -turn * 0.54, dt * 2);
        pitch = clamp(
          approach(pitch, climb * 0.26 - 0.065, dt * 0.8),
          -0.44,
          0.37,
        );
        yaw -= bank * dt * 0.69;
        speed = approach(
          speed,
          throttle ? 24 : braking ? 10.8 : 15,
          dt * (throttle ? 6.6 : braking ? 5.1 : 1.2),
        );
        vertical = approach(
          vertical,
          Math.sin(pitch) * speed * 0.95 + (braking ? -0.37 : 0),
          dt * 2.5,
        );
        body.position.addScaledVector(heading(yaw, 0), speed * dt);
        body.position.x += dt * level * 0.42;
        body.position.y += vertical * dt;
      } else {
        speed = approach(speed, 0, dt * (braking ? 9 : 4));
        yaw += turn * dt * 0.13;
        body.position.addScaledVector(heading(yaw, 0), speed * dt);
      }
      body.rotation.set(pitch, -yaw, bank, "YXZ");
      if (propeller) propeller.rotation.z += dt * (speed + 2) * 1.6;
      for (const gate of gates)
        if (
          !gate.checked &&
          !grounded &&
          prev.z > gate.z &&
          body.position.z <= gate.z
        ) {
          gate.checked = true;
          const radial = Math.hypot(
            gate.x - body.position.x,
            gate.y - body.position.y,
          );
          gate.passed = radial < gate.r;
          gate.mesh.material = world.material(
            gate.passed ? "#85ebad" : "#f2919c",
            0.45,
          );
          if (gate.passed) {
            hits++;
            world.sound("collect");
          }
        }
      if (!grounded && body.position.y <= 0.49) {
        const aligned = Math.abs(yaw) < 0.24 && Math.abs(bank) < 0.28;
        const onRunway =
          body.position.z < runwayTop &&
          body.position.z > runwayBottom + 18 &&
          Math.abs(body.position.x) < 4.8;
        if (aligned && onRunway && Math.abs(vertical) < 2.6 && speed < 17.4) {
          grounded = true;
          body.position.y = 0.48;
          pitch = 0;
          bank = 0;
          vertical = 0;
          world.sound("collect");
          note = "Touchdown. Hold flaps to brake and stay on the centerline.";
        } else {
          world.end({
            won: false,
            score: hits * 24,
            detail:
              "Landing missed the runway or exceeded the safe approach limits.",
          });
        }
      }
      if (
        grounded &&
        (body.position.z < runwayBottom || Math.abs(body.position.x) > 5.3)
      )
        world.end({
          won: false,
          score: 55,
          detail: "The aircraft rolled outside the runway boundary.",
        });
      if (grounded && speed < 1) {
        world.end({
          won: hits === 2,
          score: hits === 2 ? 100 : 72,
          detail:
            hits === 2
              ? "Both gates cleared and the aircraft stopped on the runway."
              : "Safe landing. Clear both approach rings to finish the challenge.",
        });
      }
      if (body.position.length() > 240 || time >= 130)
        world.end({
          won: false,
          score: hits * 24,
          detail: "The approach ended outside the flight boundary.",
        });
      camera(dt);
    },
    frame: () => ({
      instruction: note,
      stats: [
        ["Altitude", Math.max(0, body.position.y - 0.48).toFixed(1) + " m"],
        ["Airspeed", Math.round(speed * 3.6) + " km/h"],
        ["Approach gates", hits + "/2"],
        ["Flaps", braking ? "Deployed" : "Retracted"],
      ],
      progress: grounded ? 0.85 : hits * 0.3,
    }),
  };
};
export const setupFlight: Setup = (world, game, difficulty) =>
  game.key === "space-explorer"
    ? orbit(world, game, difficulty)
    : approachFlight(world, game, difficulty);
