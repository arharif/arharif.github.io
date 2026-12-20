import { axis, clamp, v, type Setup } from "./world";
import { disc, bounceDiscs, rail } from "./tabletopPhysics";
import { panel } from "./tableArt";
import type { Vector3 } from "three";

export const setupAirHockey: Setup = (world, game, level) => {
  const halfWidth = 4.55,
    halfLength = 7.9,
    goal = 1.63;
  const ice = "#30495d",
    playerColor = "#8dfaff",
    rivalColor = "#ff86bb";
  world.light("#1b172e", "#1b244f", "#d1f6ff", 0.016, 1.92);
  world.box(0, -0.28, 0, 55, 0.47, 49, "#251e43");
  world.box(0, 0.72, 0, 10.25, 1.18, 17.06, "#3f3a72");
  world.box(0, 1.36, 0, 9.27, 0.21, 15.92, ice);
  for (const x of [-4.82, 4.82]) {
    world.box(x, 1.63, 0, 0.43, 0.33, 16.22, "#5a6092");
    world.box(
      x,
      1.814,
      0,
      0.1,
      0.045,
      16.28,
      x < 0 ? playerColor : rivalColor,
      0.87,
    );
  }
  for (const z of [-8.1, 8.1]) {
    const color = z < 0 ? rivalColor : playerColor;
    for (const x of [-3.3, 3.3])
      world.box(x, 1.61, z, 3.04, 0.32, 0.4, color, 0.4);
    world.box(0, 1.45, z + Math.sign(z) * 0.51, 3.39, 0.22, 0.84, "#16172a");
    world.box(0, 2.18, z, 3.51, 0.12, 0.26, color, 0.78);
    for (const post of [-1, 1])
      world.box(post * 1.77, 1.85, z, 0.15, 0.82, 0.22, color, 0.88);
  }
  world.box(0, 1.482, 0, 9.08, 0.021, 0.041, playerColor, 0.47);
  const center = world.ring(0, 1.48, 0, 1.19, playerColor);
  center.rotation.x = -Math.PI / 2;
  center.scale.z = 0.15;
  for (let i = 0; i < 12; i++) {
    const z = (i - 5.5) * 1.21;
    world.box(-4.19, 1.486, z, 0.19, 0.017, 0.043, "#72bdcd", 0.38);
    world.box(4.19, 1.486, z, 0.19, 0.017, 0.043, "#72bdcd", 0.38);
  }
  const sign = panel(world, "AIR HOCKEY", 7, 1.29, playerColor, "#272548");
  sign.position.set(0, 2.71, -9.75);
  const player = disc(0, 4),
    rival = disc(0, -4),
    puck = disc(0, 0);
  function mallet(color: string) {
    const group = world.group();
    world.cylinder(0, 1.58, 0, 0.68, 0.21, color, 0.32, group);
    world.cylinder(0, 1.75, 0, 0.42, 0.27, "#282948", 0, group);
    world.cylinder(0, 1.92, 0, 0.37, 0.12, color, 0.53, group);
    return group;
  }
  const handle = mallet(playerColor),
    ai = mallet(rivalColor);
  const piece = world.cylinder(0, 1.555, 0, 0.33, 0.16, "#ffe5a4", 0.49);
  const winning = 7;
  let secondCharge = 0;
  let mine = 0,
    theirs = 0,
    serve = 0.84,
    kickoff = 1,
    charge = 0,
    motion = 0,
    hitAt = 0;
  let pointerTarget: Vector3 | null = null;
  let stillFor = 0;
  let message = "Serve the puck and score in the pink goal.";
  world.view(v(0, 15.35, 15.2), v(0, 1, -0.35));
  const previousPosition = v(0, 0, 0);
  function move(
    body: typeof player,
    target: Vector3,
    low: number,
    high: number,
    dt: number,
    speed: number,
  ) {
    previousPosition.copy(body.position);
    body.velocity
      .copy(target)
      .sub(body.position)
      .multiplyScalar(1 / dt)
      .clampLength(0, speed);
    body.position.addScaledVector(body.velocity, dt);
    body.position.x = clamp(
      body.position.x,
      -halfWidth + 0.71,
      halfWidth - 0.71,
    );
    body.position.z = clamp(body.position.z, low, high);
    body.velocity.copy(body.position).sub(previousPosition).divideScalar(dt);
  }
  function point(earned: boolean) {
    if (earned) {
      mine++;
      message = "Goal!";
    } else {
      theirs++;
      message = "The rival scored.";
    }
    world.sound(earned ? "collect" : "miss");
    if (mine >= winning || theirs >= winning) {
      world.end({
        won: mine > theirs,
        score: Math.round(
          clamp((mine / winning) * 83 + Math.max(0, mine - theirs) * 3, 0, 100),
        ),
        detail:
          (world.local ? (mine > theirs ? "P1 wins. " : "P2 wins. ") : "") +
          `Final score ${mine}–${theirs}.`,
      });
    }
    puck.position.set(0, 0, 0);
    puck.velocity.set(0, 0, 0);
    serve = 1.05;
    kickoff = earned ? 1 : -1;
  }
  return {
    update(dt, input) {
      motion += dt;
      charge = Math.max(0, charge - dt);
      if (input.pressed.has("special") && !charge) charge = 2.4;
      const keyX = axis(input, "right", "left"),
        keyZ = axis(input, "down", "up");
      const at = world.aim(input, 1.46);
      if (at && at.z > -0.5) pointerTarget = at.setY(0);
      if (keyX || keyZ) pointerTarget = null;
      const target =
        keyX || keyZ
          ? player.position.clone().add(v(keyX * 4, 0, keyZ * 4))
          : (pointerTarget ?? player.position);
      move(
        player,
        target,
        0.55,
        halfLength - 0.61,
        dt,
        charge > 2.12 ? 26 : 16.6,
      );
      const chase =
        puck.position.z < -1.05 &&
        (puck.velocity.z < 2.3 || puck.position.z < -4.7);
      const forecast =
        puck.position.x + puck.velocity.x * (0.1 + level * 0.035);
      const aimX = clamp(
        forecast + (chase ? player.position.x * 0.11 : 0),
        -3.71,
        3.71,
      );
      const aiTarget = v(
        aimX + Math.sin(motion * 0.94) * (0.55 - level * 0.19),
        0,
        chase ? Math.min(-0.58, puck.position.z - 0.47) : -5.7 - 0.55 * level,
      );
      if (world.local) {
        const other = world.second;
        secondCharge = Math.max(0, secondCharge - dt);
        if (other.pressed.has("special") && !secondCharge) secondCharge = 2.4;
        const dest = rival.position
          .clone()
          .add(
            v(
              axis(other, "right", "left") * 4,
              0,
              axis(other, "down", "up") * 4,
            ),
          );
        move(
          rival,
          dest,
          -halfLength + 0.61,
          -0.55,
          dt,
          secondCharge > 2.12 ? 26 : 16.6,
        );
        if (
          !serve &&
          other.pressed.has("action") &&
          rival.position.distanceTo(puck.position) < 1.72
        )
          puck.velocity.z += 7.3;
      } else
        move(
          rival,
          aiTarget,
          -halfLength + 0.61,
          -0.55,
          dt,
          7.1 + level * 2.15,
        );
      if (serve > 0) {
        serve -= dt;
        if (serve <= 0 || input.pressed.has("action")) {
          serve = 0;
          puck.velocity.set((Math.random() - 0.5) * 3, 0, kickoff * 7.3);
          world.sound("hit");
        }
      } else {
        if (
          input.pressed.has("action") &&
          player.position.distanceTo(puck.position) < 1.72
        )
          puck.velocity.z -= 7.3;
        const step = dt / 4;
        for (let micro = 0; micro < 4; micro++) {
          puck.position.addScaledVector(puck.velocity, step);
          puck.velocity.multiplyScalar(Math.exp(-0.23 * step));
          const contact = Math.max(
            bounceDiscs(puck, player, 1.01, 1.055, true),
            bounceDiscs(puck, rival, 1.01, 1.04, true),
          );
          puck.velocity.clampLength(0, 30);
          if (
            Math.abs(puck.position.x) < goal &&
            Math.abs(puck.position.z) > halfLength + 0.38
          ) {
            point(puck.position.z < 0);
            break;
          }
          const side =
            Math.abs(puck.position.x) > goal
              ? halfLength - 0.14
              : halfLength + 2.1;
          rail(puck, halfWidth - 0.24, side, 0.91);
          if (contact > 1 && motion - hitAt > 0.12) {
            hitAt = motion;
            world.sound("hit");
          }
        }
        stillFor = puck.velocity.lengthSq() < 0.4 ? stillFor + dt : 0;
        if (stillFor > 2.5) {
          stillFor = 0;
          serve = 0.85;
          kickoff = puck.position.z < 0 ? -1 : 1;
          puck.position.set(0, 0, 0);
          puck.velocity.set(0, 0, 0);
          message = "Puck stopped. New serve.";
        }
      }
      handle.position.copy(player.position);
      ai.position.copy(rival.position);
      piece.position.set(puck.position.x, 1.555, puck.position.z);
    },
    frame: () => ({
      instruction: message,
      stats: [
        [world.local ? "P1" : "You", mine],
        [world.local ? "P2" : "Rival", theirs],
        ["Target", winning],
        [
          "Mallet",
          player.position.x.toFixed(1) + ", " + player.position.z.toFixed(1),
        ],
        ["Puck", Math.round(puck.velocity.length() * 3.6) + " km/h"],
      ],
      progress: mine / winning,
    }),
  };
};
