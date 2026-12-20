import * as T from "three";
import {
  axis,
  clamp,
  distance,
  figure,
  random,
  v,
  type Input,
  type Setup,
  type World,
} from "./world";

function court(
  world: World,
  width: number,
  length: number,
  surface: string,
  line: string,
) {
  world.box(0, -0.28, 0, 65, 0.5, 75, "#343b59");
  world.box(0, -0.075, 0, width, 0.17, length, surface);
  for (const x of [-width / 2, width / 2])
    world.box(x, 0.02, 0, 0.08, 0.02, length, line);
  for (const z of [-length / 2, 0, length / 2])
    world.box(0, 0.02, z, width, 0.02, 0.08, line);
  for (let x = -width / 2 + 1; x < width / 2; x += 1.2)
    world.box(
      x,
      0.013,
      0,
      0.025,
      0.014,
      length,
      surface === "#ad714a" ? "#96724a" : surface,
    );
  for (const side of [-1, 1]) {
    for (let row = 0; row < 3; row++) {
      const x = side * (width / 2 + 3 + row * 1.05);
      world.box(x, row * 0.48 + 0.28, 0, 1.05, 0.56, length + 5, "#4d5174");
      world.box(
        x,
        row * 0.48 + 0.62,
        0,
        0.94,
        0.16,
        length + 5,
        row % 2 ? "#97819b" : "#687b90",
      );
    }
    for (const back of [-1, 1]) {
      world.cylinder(
        side * (width / 2 + 4),
        3.3,
        back * length * 0.43,
        0.095,
        6.6,
        "#676881",
      );
      world.box(
        side * (width / 2 + 4),
        6.65,
        back * length * 0.43,
        1.25,
        0.34,
        0.63,
        "#fae9d8",
        1.2,
      );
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
  const movement = v(
    axis(input, "right", "left"),
    0,
    -axis(input, "up", "down"),
  ).normalize();
  const p = player.actor.position;
  p.addScaledVector(movement, dt * speed);
  p.x = clamp(p.x, -width, width);
  p.z = clamp(p.z, front, back);
  if (movement.lengthSq())
    player.actor.rotation.y = Math.atan2(movement.x, movement.z);
  player.animate(time, movement.lengthSq() ? speed : 0);
}

const basketball: Setup = (world, game, level) => {
  world.light(
    ["#96778c", "#5f5a8c", "#2c3556"][level],
    "#5c453a",
    "#fff0ca",
    0.014,
    2.8,
  );
  world.box(0, -0.19, -3.5, 19, 0.38, 16, "#845244");
  for (let i = 0; i < 26; i++)
    world.box(
      -8.44 + i * 0.675,
      0.003,
      -3.5,
      0.666,
      0.012,
      15,
      i % 2 ? "#bc7858" : "#ae674c",
    );
  for (const x of [-8.7, 8.7])
    world.box(x, 0.025, -3.5, 0.08, 0.02, 15, "#fff3db");
  for (const z of [-11, 4]) world.box(0, 0.025, z, 17.4, 0.02, 0.08, "#fff3db");
  const hoop = v(0, 3.15, -8.9);
  const ring = world
    .ring(hoop.x, hoop.y, hoop.z, 0.49, "#f4a04f")
    .rotateX(Math.PI / 2);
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
  for (const x of [-2.5, 2.5])
    world.box(x, 0.028, -7.2, 0.075, 0.025, 6.3, "#fff3dc");
  world.box(0, 0.027, -4.05, 5.1, 0.025, 0.076, "#fff3dc");
  world.ring(0, 0.043, -4.05, 2.52, "#fff3dc").rotation.x = Math.PI / 2;
  world.backdrop("corniche");
  const arc = world.ring(0, 0.045, hoop.z, 6.25, "#ffe8cb");
  arc.rotation.x = -Math.PI / 2;
  arc.scale.z = 0.85;
  for (const x of [-9, 9]) {
    for (let j = 0; j < 12; j++)
      world.cylinder(x, 0.6, -11 + j * 1.5, 0.06, 1.2, "#aa805b");
    world.box(x, 1.22, -2.5, 0.15, 0.12, 18, "#ffd68a", 0.3);
  }
  for (let j = 0; j < 18; j++) {
    const x = -8.5 + j;
    world.box(x, 0.46, -11.6, 0.96, 0.85, 0.3, "#957566");
    world.box(x, 0.92, -11.6, 1, 0.09, 0.37, "#f8c277");
    for (let n = -1; n <= 1; n++)
      world
        .box(x + 0.27 * n, 0.52, -11.43, 0.18, 0.36, 0.04, "#674053")
        .rotateZ(0.7);
  }
  const team = [
    figure(world, -2, 0, "#f44343", "#761b36"),
    figure(world, 2, -3, "#16bdd5", "#113859"),
  ];
  const controls = (i: number) => i === 1 && world.local;
  team.forEach(({ actor }, i) => {
    actor.scale.setScalar(1.3);
    const halo = world.ring(0, 0.06, 0, 0.62, i ? "#4bfaff" : "#ff6e50", actor);
    halo.rotation.x = -Math.PI / 2;
    world.ball(0, 1.57, 0, 0.235, "#271c2d", 0, actor).scale.y = 0.14;
  });
  const ball = world.ball(0, 1, 0, 0.24, "#ff7b25");
  for (const r of [0, Math.PI / 2])
    world.ring(0, 0, 0, 1, "#552822", ball).rotation.x = r;
  const shade = world.cylinder(0, 0.048, 0, 0.27, 0.012, "#523745");
  const marks = [0, 0],
    cool = [0, 0],
    block = [0, 0];
  let t = 0,
    owner = 0,
    guard = 1,
    timer = 90,
    attack = 12,
    power = 0,
    charge = false,
    flight = 0,
    worth = 1,
    made = false,
    clock = 0;
  const cup = world.matchRules === "cup",
    timed = world.matchRules !== "points",
    points = world.matchRules !== "clock";
  const wins = [0, 0],
    results: string[] = [];
  let target = [5, 7, 11][cup ? 0 : level],
    breakTime = 0;
  const skill = () => level + (cup ? results.length * 0.35 : 0);
  const rng = random(831 + level),
    goal = v(0, 0, 0),
    from = v(0, 0, 0);
  const name = (i: number) => (i === 0 ? "P1" : world.local ? "P2" : "CPU");
  let note = "Release at 65%. Outside the arc is worth two.";
  const position = (i: number) => team[i].actor.position;
  function swap(reset: boolean) {
    owner = 1 - owner;
    guard = 1 - owner;
    attack = 12;
    charge = false;
    flight = power = 0;
    clock = 0;
    if (reset) {
      position(owner).set(owner ? 2 : -2, 0, 0);
      position(guard).set(0, 0, -3);
    }
  }
  function camera() {
    world.view(v(0, 7.8, 13), v(0, 1.8, -4));
  }
  camera();
  return {
    update(dt, input) {
      camera();
      t += dt;
      clock += dt;
      if (breakTime > 0) {
        breakTime -= dt;
        return;
      }
      if (timed) timer = Math.max(0, timer - dt);
      const side = [input, world.second];
      for (let i = 0; i < 2; i++) {
        const p = position(i),
          other = position(1 - i);
        cool[i] = Math.max(0, cool[i] - dt);
        block[i] = Math.max(0, block[i] - dt);
        if (!i || controls(i))
          movePlayer(side[i], team[i], dt, t, 4.6, 7.5, -8, 2.9);
        else {
          const dest =
            i === owner ? v(2, 0, -4.8) : other.clone().lerp(hoop, 0.2).setY(0);
          const velocity = dest
            .sub(p)
            .clampLength(0, (2.2 + skill() * 0.7) * dt);
          p.add(velocity);
          team[i].animate(t, velocity.length() / dt);
        }
        team[i].actor.rotation.y =
          i === owner ? Math.PI : Math.atan2(other.x - p.x, other.z - p.z);
        const defend =
          i === guard &&
          (i === 1 && !world.local
            ? distance(p, other) < 1.55 && clock > 1.4
            : side[i].pressed.has("special"));
        if (defend && !cool[i] && !flight) {
          cool[i] = 1.5;
          block[i] = 0.42;
          if (distance(p, other) < 1.08 && clock > 0.4) {
            note = name(i) + " steals possession.";
            swap(false);
          }
        }
        p.y = Math.sin((block[i] / 0.42) * Math.PI) * 0.55;
      }
      const p = position(owner),
        d = distance(p, position(guard));
      if (!flight) {
        attack -= dt;
        ball.position.set(
          p.x + 0.46,
          0.3 + Math.abs(Math.sin(t * 6)) * 0.96,
          p.z - 0.31,
        );
        const bot = owner === 1 && !world.local;
        if (bot ? clock > 1.7 : side[owner].pressed.has("action"))
          charge = true;
        if (charge) power = Math.min(1, power + dt * 0.95);
        if (
          charge &&
          (bot
            ? power >= 0.65
            : side[owner].released.has("action") || power === 1)
        ) {
          const error = bot
            ? (rng() - 0.5) * (0.43 - 0.11 * skill())
            : power - 0.65;
          const contested = d < 1.9 && block[guard] > 0;
          from.copy(ball.position);
          from.y = 1.9;
          goal.copy(hoop);
          goal.x += contested ? 1.4 : error * (3 + distance(p, hoop) * 0.19);
          worth = distance(p, hoop) > 6.25 ? 2 : 1;
          flight = dt;
          made = false;
          note = contested
            ? "Shot contested!"
            : name(owner) + " shoots for " + worth + ".";
        } else if (attack <= 0) {
          swap(true);
          note = "Shot clock expired.";
        }
      } else {
        const prev = ball.position.y;
        flight += dt;
        ball.position.lerpVectors(from, goal, flight);
        ball.position.y += 8 * flight * (1 - flight);
        if (
          !made &&
          prev > hoop.y &&
          ball.position.y <= hoop.y &&
          distance(ball.position, hoop) <= 0.3
        ) {
          made = true;
          marks[owner] += worth;
          world.sound("collect");
          note = name(owner) + " scores " + worth + "!";
        }
        if (flight >= 1.26) {
          if (!made) note = "Miss. Time your release closer to 65%.";
          swap(true);
        }
      }
      shade.position.set(ball.position.x, 0.05, ball.position.z);
      if (
        !flight &&
        ((points && Math.max(...marks) >= target) || timer <= 0) &&
        marks[0] !== marks[1]
      ) {
        if (cup) {
          const winner = marks[0] > marks[1] ? 0 : 1;
          wins[winner]++;
          results.push(marks.join("–"));
          if (
            world.local ? wins[winner] === 2 : winner === 1 || wins[0] === 3
          ) {
            world.end({
              won: winner === 0,
              score: Math.round((100 * wins[0]) / (world.local ? 2 : 3)),
              detail:
                (world.local || !winner
                  ? name(winner) + " wins the Street Cup"
                  : "Eliminated in round " + results.length) +
                " · " +
                results.join(" / "),
            });
            return;
          }
          target = [5, 7, 11][results.length];
          owner = 1 - (results.length % 2);
          swap(true);
          marks.fill(0);
          cool.fill(0);
          block.fill(0);
          timer = 90;
          breakTime = 2;
          note =
            name(winner) +
            " wins " +
            results.at(-1) +
            ". Round " +
            (results.length + 1) +
            " · first to " +
            target +
            ".";
          return;
        }
        world.end({
          won: marks[0] > marks[1],
          score: Math.min(100, Math.round((100 * marks[0]) / target)),
          detail:
            name(marks[0] > marks[1] ? 0 : 1) + " wins · " + marks.join(" – "),
        });
      }
    },
    frame: () => ({
      instruction: note,
      stats: [
        ["P1", marks[0]],
        [name(1), marks[1]],
        [
          timed ? "Clock" : "Target",
          !timed ? target : timer ? Math.ceil(timer) + " s" : "Golden point",
        ],
        ...(cup
          ? [
              ["Cup · " + wins.join("–"), "Race to " + target] as [
                string,
                string,
              ],
            ]
          : []),
        ["Ball", name(owner) + " · " + Math.max(0, Math.ceil(attack)) + " s"],
        ["Power (aim 65%)", Math.round(power * 100) + "%"],
      ],
      progress: points
        ? Math.min(1, Math.max(...marks) / target)
        : 1 - timer / 90,
    }),
  };
};
const tennis: Setup = (world, game, level) => {
  world.light(
    ["#809fbd", "#cc9c9c", "#485682"][level],
    "#526070",
    "#e0f6f1",
    0.014,
    2.7,
  );
  const half = 11.9,
    width = 4.55;
  court(
    world,
    width * 2,
    half * 2,
    level === 1 ? "#b96558" : "#407e79",
    "#ecf6e4",
  );
  for (const z of [-5.5, 5.5])
    world.box(0, 0.028, z, width * 2, 0.025, 0.075, "#e0fbe7");
  world.box(0, 0.029, 0, 0.078, 0.026, 11, "#e0fbe7");
  for (const x of [-width - 0.37, width + 0.37])
    world.cylinder(x, 0.49, 0, 0.085, 1.05, "#d7e7ea");
  for (let x = -width - 0.25; x <= width + 0.25; x += 0.24)
    world.box(x, 0.49, 0, 0.021, 0.93, 0.026, "#5a6478");
  for (let y = 0.12; y < 1; y += 0.14)
    world.box(0, y, 0, width * 2 + 0.54, 0.025, 0.048, "#738789");
  world.box(0, 1, 0, width * 2 + 0.7, 0.068, 0.06, "#f5f6ec");
  const player = figure(world, 0, 8.5, "#89e2df", "#345b7d");
  const rival = figure(world, 0, -8, "#f3b1ba", "#734559");
  for (const playerModel of [player, rival]) {
    world.line(
      v(0.32, 0.83, 0),
      v(0.57, 1.06, -0.27),
      0.035,
      "#303858",
      0,
      playerModel.actor,
    );
    world.ring(0.63, 1.17, -0.39, 0.23, "#f6d88e", playerModel.actor);
  }
  const ball = world.ball(0, 0.45, 4, 0.14, "#ecfd88", 0.25);
  const shadow = world.cylinder(0, 0.024, 0, 0.21, 0.018, "#3d5861");
  if (world.local) {
    const players = [player, rival],
      points = [0, 0],
      goal = 5 + level * 2;
    let t = 0,
      server = 0,
      receiver = 1,
      elapsed = 0,
      serve = true,
      notice = "P1 serves first. Win by two.";
    const src = v(0, 0, 0),
      dest = v(0, 0, 0);
    world.view(v(0.01, 23, 23), v(0, 0, 0));
    function award(i: number, why: string) {
      points[i]++;
      serve = true;
      elapsed = 0;
      notice = why + " · P" + (i + 1) + " scores.";
      if (points[i] >= goal && points[i] - points[1 - i] >= 2)
        world.end({
          won: i === 0,
          score: i === 0 ? 100 : 40,
          detail: "P" + (i + 1) + " wins " + points.join(" – "),
        });
      server = 1 - server;
      players.forEach((p, j) =>
        p.actor.position.set(
          (j ? -1 : 1) * ((points[0] + points[1]) % 2 ? -2 : 2),
          0,
          j ? -10 : 10,
        ),
      );
    }
    return {
      update(dt, input) {
        t += dt;
        const keys = [input, world.second];
        players.forEach((p, i) =>
          movePlayer(
            keys[i],
            p,
            dt,
            t,
            7,
            width,
            i ? -half : 0.6,
            i ? -0.6 : half,
          ),
        );
        const who = serve ? server : receiver;
        const pos = players[who].actor.position;
        if (serve) ball.position.copy(pos).add(v(0, 1, 0));
        else {
          elapsed += dt * (0.83 + 0.1 * level);
          const u = elapsed;
          ball.position.lerpVectors(src, dest, u);
          ball.position.y =
            u <= 1
              ? src.y * (1 - u) + 8 * u * (1 - u)
              : 5 * (u - 1) * (1.58 - u);
          if (u >= 1 && Math.abs(dest.x) > width) {
            award(who, "Out");
            return;
          }
          if (u >= 1.58) {
            award(1 - who, "Double bounce");
            return;
          }
        }
        if (
          keys[who].pressed.has("action") &&
          (serve || (distance(ball.position, pos) < 2.35 && elapsed > 0.47))
        ) {
          const steer = axis(keys[who], "right", "left");
          src.copy(ball.position);
          src.y = Math.max(0.9, src.y);
          dest.set(
            serve ? -Math.sign(pos.x || 1) * 2.8 : steer * 3.5 + pos.x * 0.32,
            0,
            (who ? 1 : -1) * (serve ? 5.3 : 9.5),
          );
          receiver = 1 - who;
          elapsed = 0;
          serve = false;
          world.sound("hit");
        }
        shadow.position.set(ball.position.x, 0.04, ball.position.z);
      },
      frame: () => ({
        instruction: notice,
        stats: [
          ["P1", points[0]],
          ["P2", points[1]],
          ["Target", goal + " · win by two"],
          [
            "Ball",
            "P" +
              ((serve ? server : receiver) + 1) +
              (serve ? " serve" : " return"),
          ],
        ],
        progress: Math.min(1, Math.max(...points) / goal),
      }),
    };
  }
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
            Math.abs(ball.position.x) <= width + 0.09 &&
            Math.abs(ball.position.z) <= half + 0.17;
          if (!inbound || !crossed)
            point(toPlayer, "The ball landed outside the service court.");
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
            const x = clamp(
              -home.x * 0.8 + (rng() - 0.5) * (5.3 + level),
              -4.15,
              4.15,
            );
            send(true, x, 5.3 + rng() * 4.7, 1.43 - level * 0.09);
            world.sound("hit");
          }
        } else if (
          wait <= 0 &&
          toPlayer &&
          crossed &&
          input.pressed.has("action")
        ) {
          if (distance(ball.position, home) < 1.8 && ball.position.y < 2.6) {
            const side = axis(input, "right", "left");
            const targetX = side ? side * 3.97 : away.x > 0 ? -2.8 : 2.8;
            send(
              false,
              targetX,
              -7.15 - (input.held.has("up") ? 2.7 : 0),
              1.36,
            );
            last = "Return placed. Recover your position.";
            world.sound("hit");
          } else last = "Out of reach. Move closer before swinging.";
        }
        if (
          wait <= 0 &&
          (Math.abs(ball.position.z) > 16 || Math.abs(ball.position.x) > 11)
        )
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
    if (first === 10)
      score += 10 + (rolls[index] ?? 0) + (rolls[index + 1] ?? 0);
    else {
      const second = rolls[index++] ?? 0;
      score +=
        first + second + (first + second === 10 ? (rolls[index] ?? 0) : 0);
    }
  }
  return score;
}
const bowling: Setup = (world, game, level) => {
  world.light("#342d4f", "#514039", "#ffd5b3", 0.016, 2.4);
  world.box(0, -0.3, 0, 28, 0.6, 62, "#423951");
  world.box(0, 0.04, -4, 4.6, 0.13, 24, "#bf8855");
  for (let x = -2.12; x < 2.3; x += 0.26)
    world.box(x, 0.109, -4, 0.028, 0.015, 24, "#a97650");
  for (const side of [-1, 1]) {
    world.box(side * 2.53, 0.018, -4, 0.44, 0.14, 24, "#3d3a55");
    world.box(side * 3.42, 0.04, -4, 1.3, 0.14, 24, "#735267");
    world.box(side * 5.8, 0.05, -4, 3.8, 0.15, 24, "#aa7659");
    for (let z = -13; z < 9; z += 2.7) {
      world.box(side * 6.9, 3.5, z, 0.81, 0.11, 1.24, "#fed4ad", 0.45);
      world.box(
        side * 3.2,
        2.8,
        z,
        0.06,
        0.11,
        1.8,
        side > 0 ? "#f290c5" : "#7cdef3",
        0.65,
      );
    }
  }
  world.box(0, 1.2, -16.35, 15, 2.4, 1.7, "#514268");
  world.box(0, 2.5, -15.58, 7, 0.15, 0.18, "#f2af9e", 0.82);
  for (let i = -3; i <= 3; i++)
    world.cylinder(
      i * 0.44,
      0.117,
      2.5 + Math.abs(i) * 0.1,
      0.073,
      0.012,
      "#614c64",
    );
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
  const cards: number[][] = [[], []];
  let seat = 0,
    rolls = cards[0];
  function camera(dt: number) {
    const z = sphere.position.z;
    world.view(
      v(2.8 + aim * 0.3, 5.5, Math.max(-7, z + 7.3)),
      v(0.01, 0.4, Math.max(-13.5, z - 7.9)),
      dt,
      5,
    );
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
      if (!world.local || seat === 1) frame++;
      if (world.local) {
        seat = 1 - seat;
        rolls = cards[seat];
        aim = spin = 0;
      }
      roll = 0;
      framePins = 0;
      racks(true);
    } else if (
      frame === 10 &&
      (roll === 3 || (roll === 2 && rolls[rolls.length - 2] + fallen < 10))
    ) {
      if (world.local && seat === 0) {
        seat = 1;
        rolls = cards[1];
        roll = framePins = aim = spin = 0;
        racks(true);
      } else if (world.local) {
        const a = bowlingScore(cards[0]),
          b = bowlingScore(cards[1]);
        world.end({
          won: a > b,
          score: Math.round(a / 3),
          detail: `P1 ${a} · P2 ${b}. ${a === b ? "Draw" : a > b ? "P1 wins" : "P2 wins"}.`,
        });
      } else {
        const score = bowlingScore(rolls),
          target = [110, 145, 175][level];
        world.end({
          won: score >= target,
          score: Math.min(100, Math.round((score / target) * 100)),
          detail: `${score} points on the scorecard. Target ${target}.`,
        });
      }
    } else
      racks(
        frame === 10 &&
          (strike ||
            (spare && rolls[rolls.length - 2] !== 10) ||
            fallen === 10),
      );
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
        if (charging && input.held.has("action"))
          charge = Math.min(1, charge + dt * 1.15);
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
        sphere.position.x +=
          spin *
          dt *
          Math.max(0, (3 - sphere.position.z) / 12) *
          (1.12 + level * 0.36);
        sphere.rotation.x -= speed * dt * 3.5;
        if (Math.abs(sphere.position.x) > 2.03) {
          sphere.position.x = Math.sign(sphere.position.x) * 2.55;
          sphere.position.y = 0.29;
        }
        for (const p of pins) {
          if (p.removed) continue;
          if (
            sphere.position.z < -11.4 &&
            distance(sphere.position, p.pin.position) < 0.54 &&
            !p.fallen
          ) {
            p.fallen = true;
            p.velocity.set(
              (p.pin.position.x - sphere.position.x) * 10,
              0,
              -speed * 0.57,
            );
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
              if (
                other.removed ||
                other.fallen ||
                distance(p.pin.position, other.pin.position) > 0.39
              )
                continue;
              other.fallen = true;
              other.velocity
                .copy(p.velocity)
                .multiplyScalar(0.72)
                .addScaledVector(
                  other.pin.position.clone().sub(p.pin.position).normalize(),
                  1.2,
                );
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
        [
          world.local ? "P" + (seat + 1) + " bowling" : "Score",
          world.local
            ? cards.map(bowlingScore).join(" – ")
            : bowlingScore(rolls),
        ],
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
