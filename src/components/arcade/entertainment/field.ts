import { rivals } from "./rivals";
import * as T from "three";
import {
  axis,
  clamp,
  distance,
  figure,
  random,
  v,
  type Setup,
  type World,
} from "./world";

function bleachers(world: World, width: number, length: number, dawn: boolean) {
  const rng = random(21);
  for (const side of [-1, 1])
    for (let rise = 0; rise < 4; rise++) {
      const x = side * (width / 2 + 3.3 + rise * 0.86);
      world.box(x, 0.38 + rise * 0.56, 0, 1.14, 0.75, length + 4, "#435078");
      world.box(
        x,
        0.79 + rise * 0.56,
        0,
        0.96,
        0.15,
        length + 4,
        rise % 2 ? "#767da1" : "#576586",
      );
      for (let z = -length / 2; z < length / 2; z += 1.6)
        if (rng() > 0.25)
          world.ball(
            x,
            1.05 + rise * 0.56,
            z,
            0.22,
            ["#a5dcfc", "#d584a2", "#ac99f4", "#f2ca9f"][Math.floor(rng() * 4)],
            dawn ? 0 : 0.18,
          );
    }
  for (const side of [-1, 1])
    for (const end of [-1, 1]) {
      const x = side * (width / 2 + 4),
        z = end * (length / 2 - 2);
      world.cylinder(x, 4.5, z, 0.15, 9, "#3c4e78");
      world.box(x, 8.6, z, 0.66, 0.53, 2.4, "#63799a");
      for (let i = -2; i <= 2; i++)
        world.box(
          x - side * 0.38,
          8.6,
          z + i * 0.43,
          0.07,
          0.35,
          0.31,
          "#e2fcff",
          1.1,
        );
    }
}
function fieldLines(
  world: World,
  width: number,
  length: number,
  color: string,
) {
  for (const x of [-width / 2, width / 2])
    world.box(x, 0.026, 0, 0.12, 0.025, length, color, 0.15);
  for (const z of [-length / 2, 0, length / 2])
    world.box(0, 0.026, z, width, 0.025, 0.12, color, 0.15);
  world.ring(0, 0.041, 0, 3, color).rotation.x = Math.PI / 2;
}
const football: Setup = (world, game, level) => {
  const width = 31,
    length = 45,
    half = length / 2;
  world.light(
    ["#5d81a7", "#7e657d", "#182549"][level],
    "#375f4a",
    "#d7f3ff",
    0.013,
    2.6,
  );
  world.box(0, -0.38, 0, 90, 0.7, 105, "#253553");
  for (let index = 0; index < 12; index++)
    world.box(
      0,
      -0.038,
      -half + ((index + 0.5) * length) / 12,
      width,
      length / 900,
      length / 12,
      index % 2 ? "#4f9463" : "#478b61",
    );
  fieldLines(world, width, length, "#ecf8e6");
  bleachers(world, width, length, level < 2);
  // End stands close the bowl and provide a visual boundary behind each goal.
  for (const end of [-1, 1]) {
    for (let row = 0; row < 6; row++) {
      const z = end * (half + 3.6 + row * 1.06);
      world.box(
        0,
        0.35 + row * 0.66,
        z,
        width + 10,
        0.7,
        1.24,
        row % 2 ? "#515784" : "#40496e",
      );
      for (let i = 0; i < 13; i++) {
        world.box(
          (i - 6) * 3,
          0.8 + row * 0.66,
          z,
          2.76,
          0.25,
          0.63,
          (row + i) % 3 ? "#8970aa" : end < 0 ? "#51d4dc" : "#f57f8c",
        );
      }
    }
    world.box(0, 5.35, end * (half + 9.3), width + 11, 0.2, 3.1, "#2e3550");
    world.box(
      0,
      5.24,
      end * (half + 7.8),
      width + 11,
      0.13,
      0.13,
      "#fff2d4",
      0.85,
    );
  }
  const netWidth = 5.1;
  for (const side of [-1, 1]) {
    const z = side * half;
    for (const x of [-netWidth / 2, netWidth / 2])
      world.cylinder(x, 1.16, z, 0.09, 2.32, "#f6fcfd");
    world.line(
      v(-netWidth / 2, 2.32, z),
      v(netWidth / 2, 2.32, z),
      0.08,
      "#f6fcfd",
    );
    for (let x = -2.5; x <= 2.6; x += 0.45)
      world.line(v(x, 0, z + side * 1.8), v(x, 2.32, z), 0.018, "#84aeb3");
    for (let y = 0.34; y < 2.4; y += 0.38)
      world.line(
        v(-netWidth / 2, y, z + side * (2.32 - y) * 0.78),
        v(netWidth / 2, y, z + side * (2.32 - y) * 0.78),
        0.016,
        "#84aeb3",
      );
    world.box(0, 0.025, z - side * 5, 14.5, 0.03, 0.1, "#e1f5e6");
    for (const x of [-7.25, 7.25])
      world.box(x, 0.026, z - side * 2.5, 0.1, 0.025, 5, "#e1f5e6");
  }
  if (world.local) return rivals(world, level);
  const home = figure(world, 0, 3, "#73dced", "#20486f");
  const player = home.actor.position;
  const opponents = Array.from({ length: level === 2 ? 3 : 2 }, (_, i) =>
    figure(
      world,
      i === 0 ? 0 : i === 1 ? -7 : 7,
      i === 0 ? -2 : -6,
      "#e875a1",
      "#74385d",
    ),
  );
  const keepers = [
    figure(world, 0, -half + 1.05, "#f4c378", "#72537a"),
    figure(world, 0, half - 1.05, "#a4f093", "#305c77"),
  ];
  const ball = world.ball(0.35, 0.29, 1.65, 0.29, "#f6f6dd");
  for (const t of [0, Math.PI / 2])
    world.ring(0, 0, 0, 1, "#16234b", ball).rotation.y = t;
  const ballV = v(0, 0, 0);
  let held = 0,
    homeScore = 0,
    awayScore = 0,
    time = 0,
    cooldown = 0.7,
    ballOwner = "free",
    status = "Move to the ball and shoot toward the far goal.";
  const targetScore = world.footballSeconds ? Infinity : 3 + level;
  const limit = world.footballSeconds || 95 + level * 15;
  let lastMove = v(0, 0, -1);
  function reset(towardPlayer: boolean) {
    player.set(0, 0, 3);
    ball.position.set(0, 0.29, towardPlayer ? 1.2 : -0.8);
    ballV.set(0, 0, 0);
    cooldown = 0.8;
    opponents.forEach((bot, i) =>
      bot.actor.position.set((i === 1 ? -1 : 1) * i * 3, 0, -4 - i * 2),
    );
  }
  function camera(dt: number) {
    const focus = v(player.x * 0.55, 0, clamp(player.z * 0.33, -7, 7));
    world.view(
      focus.clone().add(v(0, 23, 24)),
      focus.clone().add(v(0, 0, -4)),
      dt,
      6,
    );
  }
  let penalty = false,
    attempts = 0,
    remaining = 8;
  const shot = random(451 + level);
  reset(true);
  camera(1);
  return {
    update(dt, input) {
      if (penalty) {
        remaining -= dt;
        const side = axis(input, "right", "left");
        const keeper = keepers[0].actor.position;
        keeper.x = 1.8 * Math.sin(remaining * 2.3);
        status =
          "Penalty · aim with left or right and shoot past the moving keeper. Each side gets one kick.";
        ball.position.set(side * 0.55, 0.29, -half + 6);
        home.actor.position.set(0, 0, -half + 7);
        world.view(v(0, 8, -half + 15), v(0, 0, -half + 2), dt);
        if (input.pressed.has("action") || remaining <= 0) {
          if (remaining > 0 && Math.abs(side * 1.9 - keeper.x) > 0.74)
            homeScore++;
          if (shot() < 0.45 + level * 0.1) awayScore++;
          remaining = 8;
          attempts++;
          if (homeScore !== awayScore)
            world.end({
              won: homeScore > awayScore,
              score: homeScore > awayScore ? 100 : 40,
              detail:
                "After " +
                attempts +
                " penalty rounds · " +
                homeScore +
                " – " +
                awayScore,
            });
        }
        return;
      }
      time += dt;
      cooldown = Math.max(0, cooldown - dt);
      const direction = v(
        axis(input, "right", "left"),
        0,
        -axis(input, "up", "down"),
      );
      if (direction.lengthSq()) {
        direction.normalize();
        lastMove = direction.clone();
        player.addScaledVector(
          direction,
          dt * (input.held.has("special") ? 9 : 6.25),
        );
        home.actor.rotation.y = Math.atan2(direction.x, direction.z);
      }
      player.x = clamp(player.x, -15, 15);
      player.z = clamp(player.z, -half + 0.6, half - 0.6);
      home.animate(time, direction.lengthSq() ? 6 : 0);
      const possession = distance(player, ball.position) < 1.22;
      if (
        possession &&
        ballV.length() < 5.3 &&
        direction.lengthSq() &&
        cooldown < 0.25
      ) {
        ballV.lerp(direction.multiplyScalar(4.3), 1 - Math.exp(-dt * 9));
        ballOwner = "home";
      }
      if (input.held.has("action")) held = Math.min(1, held + dt * 1.8);
      if (input.released.has("action") && possession) {
        const target = world.aim(input);
        const kick =
          target && target.distanceTo(player) > 0.4
            ? target.sub(player).setY(0).normalize()
            : lastMove.clone();
        if (!target && kick.z > -0.25)
          kick.set(kick.x * 0.36, 0, -1).normalize();
        ballV.copy(kick.multiplyScalar(14 + held * 10));
        cooldown = 0.41;
        ballOwner = "free";
        status = "Shot away!";
        world.sound("hit");
      }
      if (input.released.has("action")) held = 0;
      opponents.forEach((opponent, index) => {
        const op = opponent.actor.position;
        const chase = index === 0 || distance(op, ball.position) < 2.6;
        const p = chase
          ? ball.position
          : v(
              clamp(ball.position.x * 0.57 + (index % 2 ? -6 : 6), -13, 13),
              0,
              clamp(ball.position.z - 5.1, -17, 9),
            );
        const d = p.clone().sub(op);
        d.y = 0;
        if (d.length() > 0.46) {
          d.normalize();
          op.addScaledVector(d, dt * (4.5 + level * 0.52));
          opponent.actor.rotation.y = Math.atan2(d.x, d.z);
        }
        opponent.animate(time, d.lengthSq() > 0 ? 4 : 0);
        if (
          distance(op, ball.position) < 0.83 &&
          !cooldown &&
          ballV.length() < 12
        ) {
          const openLane = player.x < 0 ? 1.5 : -1.5;
          ballV
            .copy(
              v(openLane, 0, half + 1)
                .sub(ball.position)
                .setY(0)
                .normalize(),
            )
            .multiplyScalar(ball.position.z > 4 ? 15 + level * 2 : 9);
          ballOwner = "away";
          cooldown = 0.61;
          status = "The opposition won possession.";
        }
      });
      keepers.forEach((keeper, index) => {
        const side = index === 0 ? -1 : 1;
        const preferred = clamp(
          ball.position.x + (ballOwner === "away" ? 0.24 : 0),
          -2.25,
          2.25,
        );
        const p = keeper.actor.position;
        const delta = clamp(
          preferred - p.x,
          -(2.1 + level * 0.6) * dt,
          (2.1 + level * 0.6) * dt,
        );
        p.x += delta;
        keeper.actor.rotation.y = index === 0 ? 0 : Math.PI;
        keeper.animate(time, Math.abs(delta) > 0 ? 3 : 0);
        if (
          Math.abs(ball.position.x - p.x) < 0.63 &&
          Math.abs(ball.position.z - p.z) < 0.86 &&
          ballV.z * side > 0
        ) {
          ballV.z *= -0.65;
          ballV.x += ball.position.x > 0 ? 2 : -2;
          world.sound("hit");
          status = "Saved by the keeper.";
        }
      });
      const old = ball.position.clone();
      ball.position.addScaledVector(ballV, dt);
      ball.rotation.x += ballV.z * dt * 3;
      ball.rotation.z -= ballV.x * dt * 3;
      ballV.multiplyScalar(Math.exp(-dt * 0.69));
      if (Math.abs(ball.position.x) > 15.3) {
        ball.position.x = Math.sign(ball.position.x) * 15.3;
        ballV.x *= -0.62;
      }
      if (
        Math.abs(ball.position.z) > half + 0.29 &&
        Math.abs(old.z) <= half + 0.29
      ) {
        if (Math.abs(ball.position.x) < netWidth / 2 - 0.29) {
          if (ball.position.z < 0) {
            homeScore++;
            status = "Goal for X1!";
            world.sound("collect");
          } else {
            awayScore++;
            status = "The opposition scored.";
            world.sound("miss");
          }
          reset(ball.position.z > 0);
        } else {
          ball.position.z = Math.sign(ball.position.z) * half;
          ballV.z *= -0.65;
        }
      }
      camera(dt);
      if (
        homeScore >= targetScore ||
        awayScore >= targetScore ||
        time >= limit
      ) {
        if (homeScore === awayScore) {
          penalty = true;
          return;
        }
        world.end({
          won: homeScore > awayScore,
          score: clamp(35 + homeScore * 15 - awayScore * 8, 0, 100),
          detail: `Final score: X1 ${homeScore}–${awayScore} Visitors.`,
        });
      }
    },
    frame: () => ({
      instruction: status,
      stats: [
        ["Score", `${homeScore} – ${awayScore}`],
        [
          "Clock",
          Math.max(0, Math.ceil(penalty ? remaining : limit - time)) + " s",
        ],
        ["Shot power", Math.round(held * 100) + "%"],
      ],
      progress: clamp(time / limit, 0, 1),
    }),
  };
};

const arena: Setup = (world, game, level) => {
  if (world.local) return rivals(world, level, true);
  const half = 17;
  world.light("#2e1c47", "#20214a", "#e8baff", 0.013, 1.9);
  world.stars(420, 170, 95);
  world.box(0, -0.44, 0, 46, 0.81, 46, "#282040");
  for (let i = -17; i <= 17; i += 2) {
    world.box(i, 0.007, 0, 0.033, 0.018, 34, "#ab4eae", 0.5);
    world.box(0, 0.009, i, 34, 0.018, 0.033, "#4a719f", 0.42);
  }
  for (const side of [-1, 1]) {
    world.box(side * half, 0.13, 0, 0.22, 0.23, 2 * half, "#db68ed", 0.74);
    world.box(0, 0.13, side * half, 2 * half, 0.23, 0.22, "#7adafc", 0.74);
  }
  const cover = [v(-7, 0, -3), v(6, 0, 3), v(7, 0, -8), v(-7, 0, 8)];
  cover.forEach((p, i) => {
    world.box(p.x, 0.79, p.z, 3.1, 1.59, 3.1, "#5d4e88");
    world.box(
      p.x,
      1.62,
      p.z,
      3.2,
      0.12,
      3.2,
      i % 2 ? "#69cedd" : "#e478ba",
      0.44,
    );
  });
  for (const x of [-20, -14, -8, 8, 14, 20])
    for (const side of [-1, 1]) {
      world.box(x, 2.6, side * 20, 1, 5.2, 1, "#4d426e");
      world.gem(x, 5.54, side * 20, 0.52, "#f28de7");
    }
  function bot(color: string, eye: string) {
    const shell = world.group(),
      rotor = world.group(0, 0.69, 0, shell);
    world.cylinder(0, 0.38, 0, 0.65, 0.36, color, 0, rotor);
    world.ball(0, 0.57, -0.16, 0.42, color, 0, rotor);
    world.box(0, 0.6, -0.53, 0.56, 0.12, 0.11, eye, 0.9, rotor);
    for (const side of [-1, 1])
      world.box(side * 0.61, 0.37, 0.01, 0.6, 0.19, 0.68, color, 0, rotor);
    world.ring(0, 0.2, 0, 0.72, eye, shell).rotation.x = Math.PI / 2;
    return { shell, rotor };
  }
  const me = bot("#51bfde", "#97fbff");
  me.shell.position.set(0, 0, 10);
  const enemies = Array.from({ length: 3 + level }, (_, i) => ({
    ...bot("#c25797", "#ff91d2"),
    hp: 3 + level,
    index: i,
    fire: 1 + i * 0.65,
  }));
  enemies.forEach((enemy, i) =>
    enemy.shell.position.set(((i % 3) - 1) * 5, 0, -9 + Math.floor(i / 3) * 4),
  );
  type Pulse = {
    mesh: T.Mesh;
    velocity: T.Vector3;
    enemy: boolean;
    ttl: number;
  };
  const shots: Pulse[] = Array.from({ length: 34 }, () => ({
    mesh: world.ball(0, -2, 0, 0.18, "#85f5ff", 1),
    velocity: v(0, 0, 0),
    enemy: false,
    ttl: 0,
  }));
  shots.forEach((shot) => {
    shot.mesh.visible = false;
  });
  let time = 0,
    hp = 100,
    firing = 0,
    dash = 0,
    charge = 0,
    tags = 0,
    aim = v(0, 0, -1);
  function fire(p: T.Vector3, direction: T.Vector3, enemy: boolean) {
    const shot = shots.find((pulse) => pulse.ttl <= 0);
    if (!shot) return;
    shot.mesh.material = world.material(enemy ? "#ff77be" : "#a1fdff", 1.3);
    shot.mesh.position.copy(p).addScaledVector(direction, 0.88);
    shot.mesh.position.y = 0.79;
    shot.velocity.copy(direction).multiplyScalar(enemy ? 10 + level * 1.4 : 23);
    shot.ttl = 2;
    shot.enemy = enemy;
    shot.mesh.visible = true;
  }
  const blocked = (p: T.Vector3) =>
    cover.some((c) => Math.abs(p.x - c.x) < 1.6 && Math.abs(p.z - c.z) < 1.6);
  function move(position: T.Vector3, amount: T.Vector3) {
    const target = position.clone().add(amount);
    target.x = clamp(target.x, -16, 16);
    target.z = clamp(target.z, -16, 16);
    if (!blocked(target)) position.copy(target);
  }
  const renderCamera = (dt: number) =>
    world.view(
      v(me.shell.position.x * 0.25, 24, 24 + me.shell.position.z * 0.38),
      v(0, 0, 0),
      dt,
    );
  renderCamera(1);
  return {
    update(dt, input) {
      time += dt;
      dash = Math.max(0, dash - dt);
      charge = Math.max(0, charge - dt);
      firing = Math.max(0, firing - dt);
      const movement = v(
        axis(input, "right", "left"),
        0,
        -axis(input, "up", "down"),
      ).normalize();
      if (input.pressed.has("special") && charge <= 0) {
        dash = 0.24;
        charge = 2.2;
        world.sound("collect");
      }
      const pointer = world.aim(input, 0.55);
      if (pointer && distance(pointer, me.shell.position) > 0.6)
        aim = pointer.sub(me.shell.position).setY(0).normalize();
      else if (movement.lengthSq() > 0) aim = movement.clone();
      else if (!pointer) {
        const closest = enemies
          .filter((enemy) => enemy.hp > 0)
          .sort(
            (a, b) =>
              distance(a.shell.position, me.shell.position) -
              distance(b.shell.position, me.shell.position),
          )[0];
        if (closest)
          aim = closest.shell.position
            .clone()
            .sub(me.shell.position)
            .setY(0)
            .normalize();
      }
      move(me.shell.position, movement.multiplyScalar(dt * (dash ? 18 : 7)));
      me.shell.rotation.y = -Math.atan2(aim.x, -aim.z);
      me.rotor.position.y = 0.56 + Math.sin(time * 7) * 0.12;
      if ((input.clicked || input.held.has("action")) && firing <= 0) {
        fire(me.shell.position, aim, false);
        firing = 0.24;
        world.sound("hit");
      }
      enemies.forEach((enemy) => {
        if (enemy.hp <= 0) return;
        enemy.fire -= dt;
        const direction = me.shell.position
          .clone()
          .sub(enemy.shell.position)
          .setY(0);
        const separation = direction.length();
        direction.normalize();
        const strafe = v(-direction.z, 0, direction.x).multiplyScalar(
          Math.sin(time * 0.85 + enemy.index * 2.1) * 0.7,
        );
        move(
          enemy.shell.position,
          strafe
            .addScaledVector(direction, separation > 7 ? 1 : -0.32)
            .multiplyScalar(dt * (2.9 + level * 0.46)),
        );
        enemy.shell.rotation.y = -Math.atan2(direction.x, -direction.z);
        enemy.rotor.position.y = 0.55 + Math.sin(time * 5 + enemy.index) * 0.13;
        if (enemy.fire <= 0 && separation < 21) {
          fire(enemy.shell.position, direction, true);
          enemy.fire = 1.75 - level * 0.18 + enemy.index * 0.12;
        }
      });
      for (const shot of shots) {
        if (shot.ttl <= 0) continue;
        shot.ttl -= dt;
        shot.mesh.position.addScaledVector(shot.velocity, dt);
        if (blocked(shot.mesh.position)) shot.ttl = 0;
        else if (
          shot.enemy &&
          distance(shot.mesh.position, me.shell.position) < 0.79 &&
          !dash
        ) {
          hp -= 10;
          shot.ttl = 0;
          world.sound("miss");
        } else if (!shot.enemy) {
          const target = enemies.find(
            (enemy) =>
              enemy.hp > 0 &&
              distance(enemy.shell.position, shot.mesh.position) < 0.8,
          );
          if (target) {
            target.hp--;
            shot.ttl = 0;
            if (target.hp === 0) {
              target.shell.visible = false;
              tags++;
              world.sound("collect");
            }
          }
        }
        if (shot.ttl <= 0) shot.mesh.visible = false;
      }
      renderCamera(dt);
      if (hp <= 0 || tags === enemies.length || time >= 110)
        world.end({
          won: tags === enemies.length,
          score: Math.round(
            (tags / enemies.length) * 80 + clamp(hp, 0, 100) * 0.2,
          ),
          detail: `${tags} of ${enemies.length} bots tagged out.`,
        });
    },
    frame: () => ({
      instruction: "Pulse from behind cover and dash through open lanes.",
      stats: [
        ["Targets", tags + "/" + enemies.length],
        ["Shield", Math.max(0, hp) + "%"],
        ["Dash", charge > 0 ? charge.toFixed(1) + " s" : "Ready"],
      ],
      progress: tags / enemies.length,
    }),
  };
};

export const setupField: Setup = (world, game, difficulty) =>
  game.key === "x1-football"
    ? football(world, game, difficulty)
    : arena(world, game, difficulty);
