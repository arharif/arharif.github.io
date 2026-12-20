import * as T from "three";
import { panel } from "./tableArt";
import {
  approach,
  axis,
  clamp,
  distance,
  random,
  v,
  type Setup,
} from "./world";

const scenery = [
  {
    sky: "#905278",
    fog: "#905278",
    soil: "#a4574b",
    rock: "#7b404f",
    light: "#ffc4a0",
    car: "#ff9769",
  },
  {
    sky: "#556383",
    fog: "#556383",
    soil: "#71607c",
    rock: "#523e62",
    light: "#b9dfff",
    car: "#cb9fff",
  },
  {
    sky: "#3e6881",
    fog: "#3e6881",
    soil: "#477287",
    rock: "#345361",
    light: "#b1eee7",
    car: "#ffcb77",
  },
];
type Ramp = { at: number; x: number; rise: number; up: number; down: number };
export const setupMonsterTrucks: Setup = (world, game, level) => {
  const style = scenery[level],
    course = 159 + level * 22;
  const gates = Array.from({ length: 4 + level }, (_, i) => ({
    at: ((i + 1) * course) / (4 + level),
    x: Math.sin(i * 1.67) * level * 1.9,
  }));
  const ramps: Ramp[] = [
    { at: 23, x: 0, rise: 2.45, up: 7.4, down: 5.1 },
    { at: 47, x: -1.5, rise: 3.18, up: 8.4, down: 5.8 },
    { at: 78, x: 2.45, rise: 3.4 + level * 0.3, up: 9, down: 6.6 },
    { at: 111, x: -1.6, rise: 4.1, up: 8.5, down: 6.8 },
    { at: 143 + level * 11, x: 0, rise: 3.4 + level * 0.5, up: 9.2, down: 5.4 },
  ];
  function surface(x: number, z: number) {
    const d = -z;
    const bank =
      Math.sin(d * 0.047) * x * 0.029 +
      Math.sin(d * 0.095) * 0.52 +
      Math.cos(d * 0.24 + x * 0.27) * 0.21;
    return ramps.reduce((y, ramp) => {
      const delta = d - ramp.at;
      const rise = Math.max(
        0,
        1 - Math.abs(delta) / (delta < 0 ? ramp.up : ramp.down),
      );
      return (
        y +
        rise *
          ramp.rise *
          Math.max(0, 1 - Math.max(0, Math.abs(x - ramp.x) - 2.35) * 0.35)
      );
    }, bank);
  }
  world.light(style.sky, style.rock, style.light, 0.009, 2.8);
  const courseMesh = new T.PlaneGeometry(
    43,
    course + 44,
    46,
    Math.ceil(course + 44),
  );
  courseMesh.rotateX(-Math.PI / 2);
  courseMesh.translate(0, 0, -course / 2);
  const vertices = courseMesh.getAttribute("position");
  const tint = new T.Color(),
    colors: number[] = [];
  const noise = random(2987 + level);
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i),
      z = vertices.getZ(i);
    const off = Math.max(0, Math.abs(x) - 10);
    vertices.setY(
      i,
      surface(x, z) + Math.sin(z * 0.16 + x) * off * 0.082 - off * 0.14,
    );
    tint
      .set(style.soil)
      .multiplyScalar(0.84 + noise() * 0.19 + (off ? -0.07 : 0.055));
    colors.push(tint.r, tint.g, tint.b);
  }
  courseMesh.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  courseMesh.computeVertexNormals();
  const track = new T.Mesh(
    courseMesh,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.89 }),
  );
  track.receiveShadow = true;
  world.scene.add(track);
  world.box(0, -2.56, -course * 0.56, 93, 1.25, course + 86, style.rock);
  const obstacles: T.Vector3[] = [];
  for (let i = 0; i < 26; i++) {
    const x =
        (i % 2 === 0 ? -1 : 1) *
        (i % 4 === 0 ? 3.3 + noise() * 2.2 : 6.6 + noise() * 2.1),
      z = -17 - (i * (course - 19)) / 26;
    if (i % 3 === 0) {
      const center = v(x, surface(x, z) + 0.58, z);
      const block = world.box(x, center.y, z, 1.22, 1.16, 1.16, "#6b4a5d");
      block.rotation.y = i;
      const stripe = world.box(
        x,
        center.y + 0.44,
        z,
        1.28,
        0.13,
        1.23,
        "#ffba74",
        0.32,
      );
      stripe.rotation.y = i;
      obstacles.push(center);
    } else {
      const rock = world.gem(
        x,
        surface(x, z) + 0.4,
        z,
        0.85 + noise() * 0.64,
        style.rock,
      );
      rock.scale.y *= 0.8;
    }
  }
  for (let i = 0; i < 52; i++) {
    const side = i % 2 ? 1 : -1,
      x = side * (12.7 + noise() * 15),
      z = (-i / 52) * (course + 23) - 4;
    const peak = world.mesh(
      "offroad-cliff",
      () => new T.IcosahedronGeometry(1, 0),
      style.rock,
    );
    peak.scale.set(2.1 + noise() * 5, 2.5 + noise() * 9, 2.7 + noise() * 4);
    peak.position.set(x, 0.55, z);
    peak.rotation.y = noise() * 6;
  }
  const hoop = gates.map((gate, i) => {
    const y = surface(gate.x, -gate.at);
    const root = world.group(gate.x, y, -gate.at);
    for (const x of [-3.95, 3.95]) {
      world.box(
        x,
        1.88,
        0,
        0.2,
        3.84,
        0.23,
        i === gates.length - 1 ? "#ffda94" : "#91eeff",
        0.8,
        root,
      );
      world.ball(x, 3.82, 0, 0.23, "#ffe0a5", 0.78, root);
    }
    world.box(0, 3.84, 0, 8.09, 0.19, 0.32, "#bfadff", 0.51, root);
    if (i === gates.length - 1) {
      const sign = panel(
        world,
        "FINISH",
        3.3,
        0.69,
        "#ffe6ab",
        "#35304d",
        root,
      );
      sign.position.set(0, 3.51, 0.17);
    }
    return root;
  });
  const start = panel(
    world,
    game.levels[level].toUpperCase(),
    8.1,
    1.32,
    "#ffe2b9",
    "#433650",
  );
  start.position.set(0, 3.43, -11);
  const truck = world.group(0, 0, 5);
  const chassis = world.group(0, 0, 0, truck);
  world.box(0, 0.23, 0, 2.2, 0.38, 3.21, "#242136", 0, chassis);
  world.box(0, 0.64, -0.24, 2.07, 0.52, 2.65, style.car, 0.32, chassis);
  world.box(0, 1.07, 0.29, 1.71, 0.54, 1.25, style.car, 0, chassis);
  world.box(0, 1.11, -0.36, 1.58, 0.39, 0.12, "#2b3150", 0.1, chassis);
  world.box(0, 0.62, -1.63, 2.17, 0.22, 0.23, "#332843", 0, chassis);
  world.box(0, 0.54, 1.64, 2.2, 0.19, 0.25, "#332843", 0, chassis);
  for (const x of [-0.72, 0.72]) {
    world.box(x, 0.64, -1.77, 0.41, 0.17, 0.092, "#fff0ba", 0.95, chassis);
    world.box(x, 0.58, 1.79, 0.41, 0.15, 0.084, "#fa7cac", 0.72, chassis);
  }
  const wheels = [-1, 1].flatMap((side) =>
    [-1, 1].map((end) => {
      const wheel = world.group(side * 1.16, 0.045, end * 1.12, chassis);
      const tire = world.cylinder(0, 0, 0, 0.63, 0.49, "#241d2e", 0, wheel);
      tire.rotation.z = Math.PI / 2;
      const hub = world.cylinder(
        side * 0.26,
        0,
        0,
        0.31,
        0.088,
        "#d4a2a9",
        0.12,
        wheel,
      );
      hub.rotation.z = Math.PI / 2;
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5;
        const tread = world.box(
          0,
          0.59 * Math.cos(a),
          0.59 * Math.sin(a),
          0.48,
          0.061,
          0.17,
          "#534960",
          0,
          wheel,
        );
        tread.rotation.x = a;
      }
      return wheel;
    }),
  );
  const spot = world.ring(0, 0.08, 0, 1.9, style.light);
  spot.rotation.x = -Math.PI / 2;
  spot.scale.z = 0.36;
  const maximum = 85 + level * 9;
  let speed = 0,
    yaw = 0,
    pitch = 0,
    roll = 0,
    vertical = 0,
    floor = 0,
    air = false,
    elapsed = 0,
    gate = 0,
    damage = 0,
    airtime = 0,
    boost = 0,
    lastHit = 0,
    complete = false;
  let message = "Pass through each gate. Build speed for the first ramp.";
  const position = truck.position;
  position.y = surface(position.x, position.z) + 0.68;
  function reset() {
    const passed = gates[gate - 1];
    position.set(passed?.x ?? 0, 0, passed ? -passed.at - 1.2 : 5);
    floor = surface(position.x, position.z) + 0.68;
    position.y = floor;
    speed = vertical = pitch = roll = yaw = 0;
    air = false;
    elapsed += 4;
    message = "Returned to the last checkpoint · 4 second penalty.";
  }
  function end(won: boolean, detail: string) {
    complete = true;
    world.end({
      won,
      score: Math.round(
        clamp(
          (gate / gates.length) * 81 +
            (won ? Math.max(0, 19 - elapsed / 10) : 0) -
            damage * 0.22,
          0,
          100,
        ),
      ),
      detail,
    });
  }
  world.view(v(0, 6.55, 14.6), v(0, 1.95, -6));
  return {
    update(dt, input) {
      if (complete) return;
      elapsed += dt;
      const steer = axis(input, "right", "left"),
        pedal = axis(input, "up", "down");
      if (input.pressed.has("special")) reset();
      boost = Math.max(0, boost - dt);
      if (input.pressed.has("action") && !boost && !air) {
        boost = 3.6;
        world.sound("collect");
      }
      const burst = boost > 3.05 ? 8.8 : 0;
      speed = approach(
        speed,
        pedal > 0 ? 20 + level * 1.7 + burst : pedal < 0 ? -7 : burst,
        dt * (pedal ? 15 : 8),
      );
      yaw = approach(yaw, steer * (air ? 0.24 : 0.8), dt * (air ? 1.1 : 2.5));
      const nextX = position.x + Math.sin(yaw) * speed * dt,
        nextZ = Math.max(-course - 7, position.z - Math.cos(yaw) * speed * dt);
      if (Math.abs(nextX) > 9.2 && elapsed - lastHit > 0.75) {
        speed *= 0.58;
        damage += 5;
        lastHit = elapsed;
        world.sound("miss");
      }
      position.x = clamp(nextX, -9.65, 9.65);
      position.z = Math.min(10, nextZ);
      const bumped = obstacles.some((p) => distance(p, position) < 1.36);
      if (bumped && !air && elapsed - lastHit > 0.95) {
        damage += 8;
        speed *= 0.54;
        lastHit = elapsed;
        world.sound("miss");
      }
      const nextFloor = surface(position.x, position.z) + 0.68;
      const groundSpeed = (nextFloor - floor) / dt;
      const rampAngle = Math.atan2(
        surface(position.x, position.z + 1.14) -
          surface(position.x, position.z - 1.14),
        2.28,
      );
      if (!air) {
        if (vertical > 3.1 && groundSpeed < vertical - 4.8 && speed > 11) {
          air = true;
          message = "Airborne. Press Space to level before landing.";
        } else {
          position.y = nextFloor;
          vertical = groundSpeed;
        }
        pitch = approach(pitch, rampAngle, dt * 3.7);
        roll = approach(roll, -steer * 0.18, dt * 2.5);
      }
      if (air) {
        airtime += dt;
        vertical -= dt * 16.4;
        position.y += vertical * dt;
        pitch = approach(
          pitch,
          input.held.has("action") || input.pressed.has("action")
            ? rampAngle * 0.35
            : -pedal * 0.45,
          dt * (input.held.has("action") ? 3.4 : 0.62),
        );
        roll = approach(roll, -steer * 0.51, dt * 0.73);
        if (position.y <= nextFloor) {
          if (Math.abs(pitch - rampAngle) > 0.49 || Math.abs(roll) > 0.44) {
            damage += 12;
            speed *= 0.67;
            world.sound("miss");
            message = "Hard landing. Level the chassis on the next jump.";
          } else {
            world.sound("hit");
            message = "Clean landing.";
          }
          air = false;
          vertical = 0;
          position.y = nextFloor;
        }
      }
      floor = nextFloor;
      chassis.rotation.x = pitch;
      chassis.rotation.z = roll;
      truck.rotation.y = -yaw;
      for (const wheel of wheels) wheel.rotation.x += speed * dt * 1.56;
      const target = gates[gate];
      if (target && -position.z >= target.at) {
        if (Math.abs(position.x - target.x) < 4.12) {
          gate++;
          world.sound("collect");
          message = "Checkpoint " + gate + " cleared.";
          hoop[gate - 1].visible = gate === gates.length;
        } else if (-position.z > target.at + 3.5) reset();
      }
      if (gate === gates.length)
        end(true, "Course complete in " + elapsed.toFixed(1) + " seconds.");
      else if (elapsed >= maximum || damage >= 100)
        end(
          false,
          damage >= 100
            ? "The truck took too much damage."
            : "The time limit expired.",
        );
      if (elapsed < 5 && -position.z < 7)
        spot.position.set(0, surface(0, -8) + 0.084, -8);
      else spot.visible = false;
      world.view(
        v(position.x * 0.85, position.y + 5.2, position.z + 9.6),
        v(
          position.x + Math.sin(yaw) * 1.7,
          position.y + 0.9,
          position.z - 7.85,
        ),
        dt,
        5.6,
      );
    },
    frame: () => ({
      instruction:
        message +
        (gates[gate]
          ? " · Next gate " +
            Math.round(gates[gate].at + position.z) +
            " m · " +
            (Math.abs(gates[gate].x - position.x) < 1
              ? "aligned"
              : gates[gate].x > position.x
                ? "right"
                : "left")
          : " · Finish straight"),
      stats: [
        ["Speed", Math.round(Math.abs(speed) * 3.6) + " km/h"],
        ["Gates", gate + " / " + gates.length],
        ["Time", Math.max(0, Math.ceil(maximum - elapsed)) + " s"],
        ["Condition", Math.max(0, 100 - damage) + "%"],
        ["Air time", airtime.toFixed(1) + " s"],
      ],
      progress: gate / gates.length,
    }),
  };
};
