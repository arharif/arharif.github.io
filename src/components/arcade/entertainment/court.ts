import * as T from "three";
import { axis, clamp, distance, figure, random, v, type Input, type Setup, type World } from "./world";

function court(world: World, width: number, length: number, surface: string, line: string) {
  world.box(0, -0.28, 0, 65, 0.5, 75, "#343b59");
  world.box(0, -0.075, 0, width, 0.17, length, surface);
  for (const x of [-width / 2, width / 2]) world.box(x, 0.02, 0, 0.08, 0.02, length, line);
  for (const z of [-length / 2, 0, length / 2]) world.box(0, 0.02, z, width, 0.02, 0.08, line);
  for (let x = -width / 2 + 1; x < width / 2; x += 1.2)
    world.box(x, 0.013, 0, 0.025, 0.014, length, surface === "#ad714a" ? "#96724a" : surface);
  for (const side of [-1, 1]) {
    for (let row = 0; row < 3; row++) {
      const x = side * (width / 2 + 3 + row * 1.05);
      world.box(x, row * 0.48 + 0.28, 0, 1.05, 0.56, length + 5, "#4d5174");
      world.box(x, row * 0.48 + 0.62, 0, 0.94, 0.16, length + 5, row % 2 ? "#97819b" : "#687b90");
    }
    for (const back of [-1, 1]) {
      world.cylinder(side * (width / 2 + 4), 3.3, back * length * 0.43, 0.095, 6.6, "#676881");
      world.box(side * (width / 2 + 4), 6.65, back * length * 0.43, 1.25, 0.34, 0.63, "#fae9d8", 1.2);
    }
  }
}
function movePlayer(
  input: Input,
  player: ReturnType<typeof figure>,
  dt: number,
  time: number,
  speed: number,
  width: number,
  front: number,
  back: number,
) {
  const movement = v(axis(input, "right", "left"), 0, -axis(input, "up", "down")).normalize();
  const p = player.actor.position;
  p.addScaledVector(movement, dt * speed);
  p.x = clamp(p.x, -width, width);
  p.z = clamp(p.z, front, back);
  if (movement.lengthSq()) player.actor.rotation.y = Math.atan2(movement.x, movement.z);
  player.animate(time, movement.lengthSq() ? speed : 0);
}

const basketball: Setup = (world, game, level) => {
  world.light(["#96778c", "#5f5a8c", "#2c3556"][level], "#5c453a", "#fff0ca", 0.014, 2.8);
  court(world, 17.5, 23, "#ad714a", "#fff3db");
  const hoop = v(0, 3.15, -8.9);
  const ring = world.ring(hoop.x, hoop.y, hoop.z, 0.49, "#f4a04f").rotateX(Math.PI / 2);
  world.cylinder(0, 2.08, -10.5, 0.16, 4.2, "#465773");
  world.box(0, 3.61, -9.65, 3.2, 1.65, 0.16, "#bed4dc");
  world.box(0, 3.55, -9.546, 1.01, 0.73, 0.05, "#f6eee3");
  world.box(0, 3.55, -9.51, 0.88, 0.6, 0.04, "#879cb6");
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    world.line(
      v(Math.sin(a) * 0.45, 3.12, hoop.z + Math.cos(a) * 0.45),
      v(Math.sin(a + 0.25) * 0.29, 2.53, hoop.z + Math.cos(a + 0.25) * 0.29),
      0.014,
      "#f5f0e7",
    );
  }
  for (const x of [-2.5, 2.5]) world.box(x, 0.028, -7.2, 0.075, 0.025, 6.3, "#fff3dc");
  world.box(0, 0.027, -4.05, 5.1, 0.025, 0.076, "#fff3dc");
  world.ring(0, 0.043, -4.05, 2.52, "#fff3dc").rotation.x = Math.PI / 2;
  const player = figure(world, 0, 2, "#72e1e9", "#352953");
  const rival = figure(world, 1, -4, "#eb83ad", "#61395e");
  const ball = world.ball(0, 0.7, 1.5, 0.23, "#ed913d");
  for (const rotation of [0, Math.PI / 2]) world.ring(0, 0, 0, 0.995, "#a35432", ball).rotation.x = rotation;
  const velocity = v(0, 0, 0);
  let time = 0,
    points = 0,
    visitors = 0,
    attempts = 0,
    power = 0,
    flight = 0,
    charging = false,
    made = false,
    shotValue = 2,
    driving = 0,
    cooldown = 0;
  let message = "Release near 65% power. Move closer for a two-point shot.";
  const target = level ? 18 : 12,
    limit = 82 + level * 7;
  const rng = random(42 + level);
  function shoot(input: Input) {
    const p = player.actor.position;
    const near = distance(p, rival.actor.position) < 1.6 && level > 0;
    const offset = power - 0.65;
    shotValue = distance(p, hoop) > 6.1 ? 3 : 2;
    const travel = 0.92 + distance(p, hoop) * 0.034;
    const scoredTarget = hoop
      .clone()
      .add(v(offset * 4.6 + Number(near) * (p.x < 0 ? -0.51 : 0.51), 0, offset * -4.2));
    const aim = world.aim(input, 3.15);
    if (aim && Math.abs(aim.x) < 1.6 && Math.abs(aim.z - hoop.z) < 2.2) scoredTarget.x += aim.x * 0.31;
    ball.position.copy(p).add(v(0, 1.52, 0));
    velocity.copy(scoredTarget.sub(ball.position)).multiplyScalar(1 / travel);
    velocity.y += 9.8 * travel * 0.5;
    made = false;
    flight = 0.001;
    attempts++;
    message = near ? "Contested shot!" : "Shot in the air.";
  }
  function camera(dt: number) {
    const p = player.actor.position;
    world.view(v(7 + p.x * 0.4, 11, 14 + p.z * 0.52), v(0, 1.2, -3.6 + p.z * 0.18), dt, 6);
  }
  camera(1);
  return {
    update(dt, input) {
      time += dt;
      driving = Math.max(0, driving - dt);
      cooldown = Math.max(0, cooldown - dt);
      if (input.pressed.has("special") && !cooldown) {
        driving = 0.26;
        cooldown = 1.5;
      }
      movePlayer(input, player, dt, time, driving ? 11 : 5.7, 8, -7.7, 9);
      const p = player.actor.position;
      if (level === 0) rival.actor.visible = false;
      else {
        const desired = p.clone().lerp(hoop, 0.24).setY(0),
          delta = desired.sub(rival.actor.position);
        if (delta.length() > 0.49) {
          delta.normalize();
          rival.actor.position.addScaledVector(delta, dt * (3.7 + level * 0.72));
          rival.actor.rotation.y = Math.atan2(delta.x, delta.z);
          rival.animate(time, 4);
        }
      }
      if (!flight) {
        const dribble = 0.42 + Math.abs(Math.sin(time * 7)) * 0.59;
        ball.position.copy(p).add(v(0.4, charging ? 1.24 : dribble, -0.3));
        if (input.pressed.has("action")) {
          charging = true;
          power = 0;
        }
        if (charging && input.held.has("action")) power = Math.min(1, power + dt * 1.25);
        if (charging && input.released.has("action")) {
          charging = false;
          shoot(input);
        }
      } else {
        flight += dt;
        const before = ball.position.clone();
        velocity.y -= 9.8 * dt;
        ball.position.addScaledVector(velocity, dt);
        ball.rotation.x += dt * 6;
        ball.rotation.z += dt * 3;
        if (
          ball.position.z < -9.52 &&
          before.z >= -9.52 &&
          Math.abs(ball.position.x) < 1.62 &&
          ball.position.y > 2.9 &&
          ball.position.y < 4.4
        )
          velocity.z *= -0.54;
        if (!made && before.y > hoop.y && ball.position.y <= hoop.y && velocity.y < 0) {
          const cross = before.lerp(ball.position, (before.y - hoop.y) / (before.y - ball.position.y));
          if (distance(cross, hoop) < 0.38) {
            points += shotValue;
            made = true;
            message = shotValue + " points!";
            world.sound("collect");
          }
        }
        if (ball.position.y < 0.23 && velocity.y < 0) {
          ball.position.y = 0.23;
          velocity.y *= -0.45;
          velocity.x *= 0.79;
          velocity.z *= 0.79;
        }
        if (flight > 2.8) {
          if (!made) {
            if (level > 0 && rng() < 0.47 + level * 0.13) {
              visitors += 2;
              message = "Missed shot. The visitors scored in transition.";
            } else message = "Off the rim. Adjust your release.";
            world.sound("miss");
          }
          flight = 0;
          power = 0;
        }
      }
      ring.rotation.z += made ? dt * 0.22 : 0;
      camera(dt);
      if (points >= target || time >= limit) {
        const won = points >= target && points > visitors;
        world.end({
          won,
          score: Math.min(100, Math.round((points / target) * 75 + (won ? 25 : 0))),
          detail: `${points} points on ${attempts} attempts${level ? ` · visitors ${visitors}` : ""}.`,
        });
      }
    },
    frame: () => ({
      instruction: message,
      stats: [
        ["Score", level ? `${points} – ${visitors}` : `${points}/${target}`],
        ["Clock", Math.max(0, Math.ceil(limit - time)) + " s"],
        ["Power (aim 65%)", Math.round(power * 100) + "%"],
      ],
      progress: clamp(points / target, 0, 1),
    }),
  };
};

const tennis: Setup = (world, game, level) => {
  world.light(["#809fbd", "#cc9c9c", "#485682"][level], "#526070", "#e0f6f1", 0.014, 2.7);
  const half = 11.9,
    width = 4.55;
  court(world, width * 2, half * 2, level === 1 ? "#b96558" : "#407e79", "#ecf6e4");
  for (const z of [-5.5, 5.5]) world.box(0, 0.028, z, width * 2, 0.025, 0.075, "#e0fbe7");
  world.box(0, 0.029, 0, 0.078, 0.026, 11, "#e0fbe7");
  for (const x of [-width - 0.37, width + 0.37]) world.cylinder(x, 0.49, 0, 0.085, 1.05, "#d7e7ea");
  for (let x = -width - 0.25; x <= width + 0.25; x += 0.24)
    world.box(x, 0.49, 0, 0.021, 0.93, 0.026, "#5a6478");
  for (let y = 0.12; y < 1; y += 0.14) world.box(0, y, 0, width * 2 + 0.54, 0.025, 0.048, "#738789");
  world.box(0, 1, 0, width * 2 + 0.7, 0.068, 0.06, "#f5f6ec");
  const player = figure(world, 0, 8.5, "#89e2df", "#345b7d");
  const rival = figure(world, 0, -8, "#f3b1ba", "#734559");
  for (const playerModel of [player, rival]) {
    world.line(v(0.32, 0.83, 0), v(0.57, 1.06, -0.27), 0.035, "#303858", 0, playerModel.actor);
    world.ring(0.63, 1.17, -0.39, 0.23, "#f6d88e", playerModel.actor);
  }
  const ball = world.ball(0, 0.45, 4, 0.14, "#ecfd88", 0.25);
  const shadow = world.cylinder(0, 0.024, 0, 0.21, 0.018, "#3d5861");
  let time = 0,
    wait = 1.15,
    spent = 0,
    p1 = 0,
    p2 = 0,
    toPlayer = true,
    crossed = false,
    bounces = 0,
    swing = 0,
    attempted = false;
  const velocity = v(0, 0, 0);
  const rng = random(147 + level);
  const limit = 5 + level * 2;
  let last = "Return the serve after it crosses the net.";
  function send(toward: boolean, x: number, z: number, speed: number) {
    toPlayer = toward;
    crossed = false;
    bounces = 0;
    attempted = false;
    velocity.set(
      (x - ball.position.x) / speed,
      (0.21 - ball.position.y) / speed + (11 * speed) / 2,
      (z - ball.position.z) / speed,
    );
  }
  function point(home: boolean, why: string) {
    if (wait > 0) return;
    if (home) p1++;
    else p2++;
    last = why;
    wait = 1.12;
    world.sound(home ? "collect" : "miss");
  }
  function camera(dt: number) {
    world.view(v(player.actor.position.x * 0.44, 11, 17), v(0, 0.3, -2), dt, 6);
  }
  camera(1);
  return {
    update(dt, input) {
      time += dt;
      spent = Math.max(0, spent - dt);
      swing = Math.max(0, swing - dt);
      if (input.pressed.has("special") && !spent) {
        spent = 1.38;
        swing = 0.3;
      }
      movePlayer(input, player, dt, time, swing > 0 ? 10 : 6.3, 6, 0.78, 12.7);
      const home = player.actor.position,
        away = rival.actor.position;
      const lead = !toPlayer ? ball.position.x + velocity.x * 0.32 : 0;
      const target = v(
        clamp(lead, -4.7, 4.7),
        0,
        !toPlayer ? clamp(ball.position.z + velocity.z * 0.27, -10.7, -2) : -8,
      );
      const delta = target.sub(away);
      if (delta.length() > 0.27) {
        away.addScaledVector(delta.normalize(), dt * (4 + level * 0.95));
        rival.actor.rotation.y = Math.atan2(delta.x, delta.z);
        rival.animate(time, 4);
      }
      if (wait > 0) {
        wait -= dt;
        ball.position.copy(away).add(v(0, 1.34, 0.5));
        if (wait <= 0) {
          send(true, (rng() - 0.5) * (3.3 + level), 7, 1.58);
          last = "Track the ball and swing when it enters reach.";
        }
      } else {
        const before = ball.position.clone();
        velocity.y -= dt * 11;
        ball.position.addScaledVector(velocity, dt);
        if (before.z * ball.position.z < 0) {
          crossed = true;
          if (ball.position.y < 1.03) {
            point(toPlayer, "The return hit the net.");
          }
        }
        if (ball.position.y <= 0.15 && velocity.y < 0 && wait <= 0) {
          const inbound =
            Math.abs(ball.position.x) <= width + 0.09 && Math.abs(ball.position.z) <= half + 0.17;
          if (!inbound || !crossed) point(toPlayer, "The ball landed outside the service court.");
          else if (++bounces === 2) point(!toPlayer, "The ball bounced twice.");
          else {
            ball.position.y = 0.15;
            velocity.y *= -0.65;
            velocity.x *= 0.87;
            velocity.z *= 0.84;
          }
        }
        if (
          wait <= 0 &&
          !toPlayer &&
          !attempted &&
          crossed &&
          distance(ball.position, away) < 1.39 &&
          ball.position.y < 2.32
        ) {
          attempted = true;
          if (rng() > 0.15 - level * 0.043) {
            const x = clamp(-home.x * 0.8 + (rng() - 0.5) * (5.3 + level), -4.15, 4.15);
            send(true, x, 5.3 + rng() * 4.7, 1.43 - level * 0.09);
            world.sound("hit");
          }
        } else if (wait <= 0 && toPlayer && crossed && input.pressed.has("action")) {
          if (distance(ball.position, home) < 1.8 && ball.position.y < 2.6) {
            const side = axis(input, "right", "left");
            const targetX = side ? side * 3.97 : away.x > 0 ? -2.8 : 2.8;
            send(false, targetX, -7.15 - (input.held.has("up") ? 2.7 : 0), 1.36);
            last = "Return placed. Recover your position.";
            world.sound("hit");
          } else last = "Out of reach. Move closer before swinging.";
        }
        if (wait <= 0 && (Math.abs(ball.position.z) > 16 || Math.abs(ball.position.x) > 11))
          point(!toPlayer, "The ball passed the baseline.");
      }
      shadow.position.set(ball.position.x, 0.026, ball.position.z);
      camera(dt);
      if ((Math.max(p1, p2) >= limit && Math.abs(p1 - p2) >= 2) || time > 165)
        world.end({
          won: p1 > p2,
          score: clamp(35 + p1 * 10 - p2 * 4, 0, 100),
          detail: `Match score: X1 ${p1}–${p2} Visitor.`,
        });
    },
    frame: () => ({
      instruction: last,
      stats: [
        ["Points", `${p1} – ${p2}`],
        ["Win by two", "First to " + limit],
        ["Ball", wait > 0 ? "Serving" : toPlayer ? "Incoming" : "Returned"],
      ],
      progress: clamp(Math.max(p1, p2) / limit, 0, 1),
    }),
  };
};

export function bowlingScore(rolls: number[]) {
  let score = 0,
    index = 0;
  for (let frame = 0; frame < 10 && index < rolls.length; frame++) {
    const first = rolls[index++];
    if (first === 10) score += 10 + (rolls[index] ?? 0) + (rolls[index + 1] ?? 0);
    else {
      const second = rolls[index++] ?? 0;
      score += first + second + (first + second === 10 ? (rolls[index] ?? 0) : 0);
    }
  }
  return score;
}
const bowling: Setup = (world, game, level) => {
  world.light("#342d4f", "#514039", "#ffd5b3", 0.016, 2.4);
  world.box(0, -0.3, 0, 28, 0.6, 62, "#423951");
  world.box(0, 0.04, -4, 4.6, 0.13, 24, "#bf8855");
  for (let x = -2.12; x < 2.3; x += 0.26) world.box(x, 0.109, -4, 0.028, 0.015, 24, "#a97650");
  for (const side of [-1, 1]) {
    world.box(side * 2.53, 0.018, -4, 0.44, 0.14, 24, "#3d3a55");
    world.box(side * 3.42, 0.04, -4, 1.3, 0.14, 24, "#735267");
    world.box(side * 5.8, 0.05, -4, 3.8, 0.15, 24, "#aa7659");
    for (let z = -13; z < 9; z += 2.7) {
      world.box(side * 6.9, 3.5, z, 0.81, 0.11, 1.24, "#fed4ad", 0.45);
      world.box(side * 3.2, 2.8, z, 0.06, 0.11, 1.8, side > 0 ? "#f290c5" : "#7cdef3", 0.65);
    }
  }
  world.box(0, 1.2, -16.35, 15, 2.4, 1.7, "#514268");
  world.box(0, 2.5, -15.58, 7, 0.15, 0.18, "#f2af9e", 0.82);
  for (let i = -3; i <= 3; i++)
    world.cylinder(i * 0.44, 0.117, 2.5 + Math.abs(i) * 0.1, 0.073, 0.012, "#614c64");
  const positions = [
    v(0, 0, -12.5),
    v(-0.31, 0, -13.02),
    v(0.31, 0, -13.02),
    v(-0.62, 0, -13.54),
    v(0, 0, -13.54),
    v(0.62, 0, -13.54),
    v(-0.93, 0, -14.06),
    v(-0.31, 0, -14.06),
    v(0.31, 0, -14.06),
    v(0.93, 0, -14.06),
  ];
  const pins = positions.map((p) => {
    const pin = world.group(p.x, 0.13, p.z);
    world.ball(0, 0.31, 0, 0.23, "#fbebdd", 0, pin).scale.y = 0.38;
    world.cylinder(0, 0.58, 0, 0.105, 0.39, "#fbebdd", 0, pin);
    world.ball(0, 0.83, 0, 0.116, "#fff1df", 0, pin);
    world.cylinder(0, 0.68, 0, 0.11, 0.061, "#e66b83", 0, pin);
    world.cylinder(0, 0.58, 0, 0.116, 0.058, "#e66b83", 0, pin);
    return { pin, velocity: v(0, 0, 0), fallen: false, removed: false };
  });
  const sphere = world.ball(0, 0.38, 5.5, 0.285, "#5cc9e7");
  world.ring(0, 0, 0, 1.003, "#2c6c92", sphere);
  const guide = world.box(0, 0.119, 2, 0.045, 0.02, 7.2, "#b4ffef", 0.65);
  let frame = 1,
    roll = 0,
    framePins = 0,
    time = 0,
    phase = 0,
    spin = 0,
    charge = 0,
    charging = false,
    aim = 0,
    speed = 0,
    last = "Set your line and roll.";
  const rolls: number[] = [];
  function camera(dt: number) {
    const z = sphere.position.z;
    world.view(v(2.8 + aim * 0.3, 5.5, Math.max(-7, z + 7.3)), v(0.01, 0.4, Math.max(-13.5, z - 7.9)), dt, 5);
  }
  function racks(reset: boolean) {
    pins.forEach((p, i) => {
      p.removed = (!reset && p.fallen) || (!reset && p.removed);
      p.fallen = false;
      p.pin.visible = !p.removed;
      p.pin.rotation.set(0, 0, 0);
      p.pin.position.copy(positions[i]).y = 0.13;
      p.velocity.set(0, 0, 0);
    });
  }
  function tally() {
    const fallen = pins.filter((p) => p.fallen).length;
    rolls.push(fallen);
    framePins += fallen;
    roll++;
    const strike = roll === 1 && fallen === 10;
    const spare = roll === 2 && framePins === 10;
    last = strike ? "Strike!" : spare ? "Spare!" : fallen + " pins.";
    world.sound(fallen > 0 ? "collect" : "miss");
    if (frame < 10 && (strike || roll === 2)) {
      frame++;
      roll = 0;
      framePins = 0;
      racks(true);
    } else if (frame === 10 && (roll === 3 || (roll === 2 && rolls[rolls.length - 2] + fallen < 10))) {
      const score = bowlingScore(rolls),
        target = [110, 145, 175][level];
      world.end({
        won: score >= target,
        score: Math.min(100, Math.round((score / target) * 100)),
        detail: `${score} points on the scorecard. Target ${target}.`,
      });
    } else racks(frame === 10 && (strike || spare || fallen === 10));
    phase = 0;
    speed = 0;
    charge = 0;
    sphere.position.set(aim, 0.39, 5.5);
  }
  camera(1);
  return {
    update(dt, input) {
      time += dt;
      if (!phase) {
        if (input.clicked) {
          const pointer = world.aim(input, 0.11);
          if (pointer) aim = clamp(pointer.x, -1.9, 1.9);
        }
        aim = clamp(aim + axis(input, "right", "left") * dt * 2, -1.88, 1.88);
        spin = clamp(spin + axis(input, "up", "down") * dt * 1.35, -1, 1);
        if (input.pressed.has("special")) {
          aim = 0;
          spin = 0;
        }
        if (input.pressed.has("action")) {
          charging = true;
          charge = 0;
        }
        if (charging && input.held.has("action")) charge = Math.min(1, charge + dt * 1.15);
        sphere.position.x = aim;
        guide.position.x = aim;
        if (charging && input.released.has("action")) {
          charging = false;
          phase = 1;
          speed = 9 + charge * 10;
          world.sound("hit");
        }
      } else {
        phase += dt;
        sphere.position.z -= speed * dt;
        sphere.position.x += spin * dt * Math.max(0, (3 - sphere.position.z) / 12) * (1.12 + level * 0.36);
        sphere.rotation.x -= speed * dt * 3.5;
        if (Math.abs(sphere.position.x) > 2.03) {
          sphere.position.x = Math.sign(sphere.position.x) * 2.55;
          sphere.position.y = 0.29;
        }
        for (const p of pins) {
          if (p.removed) continue;
          if (sphere.position.z < -11.4 && distance(sphere.position, p.pin.position) < 0.54 && !p.fallen) {
            p.fallen = true;
            p.velocity.set((p.pin.position.x - sphere.position.x) * 10, 0, -speed * 0.57);
            speed *= 0.82;
          }
          if (p.fallen) {
            p.pin.position.addScaledVector(p.velocity, dt);
            p.velocity.multiplyScalar(Math.exp(-dt * 2.6));
            p.pin.rotation.x = Math.max(-1.54, p.pin.rotation.x - dt * 5);
            p.pin.rotation.z += p.velocity.x * dt * 0.43;
          }
        }
        for (const p of pins)
          if (!p.removed && p.fallen && p.velocity.lengthSq() > 1)
            for (const other of pins) {
              if (other.removed || other.fallen || distance(p.pin.position, other.pin.position) > 0.39)
                continue;
              other.fallen = true;
              other.velocity
                .copy(p.velocity)
                .multiplyScalar(0.72)
                .addScaledVector(other.pin.position.clone().sub(p.pin.position).normalize(), 1.2);
              p.velocity.multiplyScalar(0.62);
            }
        if (sphere.position.z < -15.6) {
          sphere.position.z = -15.6;
          speed = 0;
        }
        if (phase > 3.9 || (speed === 0 && phase > 3.1)) tally();
      }
      guide.visible = !phase;
      camera(dt);
    },
    frame: () => ({
      instruction: last,
      stats: [
        ["Frame", frame + "/10"],
        ["Score", bowlingScore(rolls)],
        ["Spin", Math.round(spin * 100)],
        ["Power", Math.round(charge * 100) + "%"],
      ],
      progress: (frame - 1) / 10,
    }),
  };
};
export const setupCourt: Setup = (world, game, difficulty) =>
  game.key === "x1-basketball"
    ? basketball(world, game, difficulty)
    : game.key === "x1-tennis"
      ? tennis(world, game, difficulty)
      : bowling(world, game, difficulty);
