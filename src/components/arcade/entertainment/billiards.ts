import * as T from "three";
import { panel } from "./tableArt";
import { disc, bounceDiscs, rail } from "./tabletopPhysics";
import { axis, clamp, v, type Setup } from "./world";

const palette = [
  "#e9bd48",
  "#5580e9",
  "#ef576d",
  "#9a69f3",
  "#f69755",
  "#71e7a4",
  "#e576b0",
  "#19152a",
];
export const setupBilliards: Setup = (world, game, level) => {
  const width = 4.75,
    length = 8.05,
    radius = 0.27,
    pocketRadius = [0.69, 0.61, 0.54][level];
  const pockets = [-1, 1].flatMap((side) =>
    [-length, 0, length].map((z) => v(side * width, 0, z)),
  );
  const height = 1.25;
  world.light("#152334", "#233943", "#d9f7d9", 0.016, 1.8);
  world.box(0, -0.22, 0, 50, 0.35, 43, "#273340");
  world.box(0, 0.84, 0, 10.72, 0.86, 17.6, "#6c4651");
  world.box(0, 1.24, 0, 9.65, 0.14, 16.4, "#1c6b56");
  for (const side of [-1, 1]) {
    for (const z of [-4.21, 4.21]) {
      world.box(side * 5.03, 1.43, z, 0.57, 0.45, 6.75, "#569879");
      world.box(side * 5.14, 1.65, z, 0.23, 0.028, 6.73, "#a8ddbb", 0.22);
    }
    world.box(0, 1.43, side * 8.35, 8.27, 0.45, 0.6, "#569879");
  }
  for (const pocket of pockets)
    world.cylinder(pocket.x, 1.33, pocket.z, pocketRadius, 0.037, "#101321");
  for (const x of [-4.05, 4.05])
    for (const z of [-7.15, 7.15])
      world.box(x, 0.31, z, 0.7, 0.66, 0.85, "#63414c");
  const sign = panel(world, "BILLIARDS PRO", 7.6, 1.32, "#adeec9", "#183848");
  sign.position.set(0, 2.65, -9.54);
  for (const x of [-8, 8]) {
    world.box(x, 3.1, -11, 0.27, 6, 0.27, "#596678");
    world.ball(x, 5.97, -11, 0.24, "#9df1d9", 0.92);
  }
  const rack = [
    [0, -2.21],
    [-0.3, -2.76],
    [0.3, -2.76],
    [-0.6, -3.31],
    [0, -3.31],
    [0.6, -3.31],
    [-0.3, -3.86],
    [0.3, -3.86],
  ];
  if (world.local) {
    rack.length = 0;
    for (let row = 0; row < 5; row++)
      for (let col = 0; col <= row; col++)
        rack.push([(col - row / 2) * 0.59, -2 - row * 0.52]);
    [rack[4], rack[7]] = [rack[7], rack[4]];
  }
  const balls = [[0, 5.1], ...rack].map(([x, z], index) => ({
    ...disc(x, z),
    mesh: world.ball(
      x,
      height + 0.35,
      z,
      radius,
      index
        ? world.local
          ? index === 8
            ? "#151529"
            : index < 8
              ? "#ffbe38"
              : "#45d4ff"
          : palette[index - 1]
        : "#f7ebdf",
    ),
    sunk: false,
    index,
  }));
  let seat = 0,
    own = false,
    foul = false,
    black = false,
    contacted = false,
    allowed = false;
  const belongs = (i: number) => i !== 0 && i !== 8 && Number(i > 8) === seat;
  const remaining = () =>
    balls.filter((b) => belongs(b.index) && !b.sunk).length;
  const cue = balls[0];
  const guide = world.cylinder(0, 1.39, 0, 0.025, 1, "#f6e6a3", 0.68);
  const stick = world.cylinder(0, 1.57, 0, 0.065, 1, "#e7bc82", 0.1);
  const dark = v(0, 1, 0);
  const maxShots = 16 - 2 * level;
  let theta = 0,
    power = 0,
    strokes = 0,
    sunk = 0,
    scratches = 0,
    settle = 0,
    aimHelp = true,
    ended = false;
  let message = world.local
    ? "P1 gold · P2 blue. Sink your seven, then black on a separate shot."
    : "Clear the colors before the black ball.";
  world.view(v(0, 16.4, 16), v(0, 1.04, 0));
  function line(
    mesh: T.Mesh,
    from: T.Vector3,
    to: T.Vector3,
    thickness: number,
  ) {
    mesh.position.copy(from).lerp(to, 0.5);
    mesh.scale.set(thickness, from.distanceTo(to), thickness);
    mesh.quaternion.setFromUnitVectors(dark, to.clone().sub(from).normalize());
  }
  function finish(won: boolean, text: string) {
    ended = true;
    world.end({
      won,
      score: Math.round(
        world.local
          ? won
            ? 100
            : balls.filter((b) => b.index >= 1 && b.index <= 7 && b.sunk)
                .length * 10
          : clamp(sunk * 10 + Number(won) * 20 - scratches * 3, 0, 100),
      ),
      detail: text,
    });
  }
  function sink(ball: typeof cue) {
    ball.sunk = true;
    ball.mesh.visible = false;
    ball.velocity.set(0, 0, 0);
    if (ball.index === 0) {
      scratches++;
      foul = true;
      message = "Scratch. The cue ball returns after the table settles.";
      world.sound("miss");
    } else {
      sunk++;
      world.sound("collect");
      if (world.local) {
        if (ball.index === 8) black = true;
        else if (belongs(ball.index)) own = true;
        else foul = true;
      } else if (ball.index === 8 && sunk < 8)
        finish(false, "The black ball dropped before the colors were cleared.");
      else if (sunk === 8)
        finish(
          true,
          `Table cleared in ${strokes} shots with ${scratches} scratches.`,
        );
      else message = sunk + " balls pocketed.";
    }
  }
  return {
    update(dt, input) {
      if (ended) return;
      const moving = balls.some(
        (ball) => !ball.sunk && ball.velocity.lengthSq() > 0.006,
      );
      if (moving) {
        settle = 0.28;
        const micro = dt / 3;
        for (let step = 0; step < 3; step++) {
          for (const ball of balls)
            if (!ball.sunk) {
              ball.position.addScaledVector(ball.velocity, micro);
              ball.velocity.multiplyScalar(Math.exp(-0.8 * micro));
              if (ball.velocity.lengthSq() < 0.006) ball.velocity.set(0, 0, 0);
              const toward = pockets.some(
                (pocket) =>
                  Math.hypot(
                    ball.position.x - pocket.x,
                    ball.position.z - pocket.z,
                  ) < pocketRadius,
              );
              if (toward) sink(ball);
              else
                rail(ball, width - radius * 0.65, length - radius * 0.55, 0.79);
            }
          for (let i = 0; i < balls.length; i++)
            for (let j = i + 1; j < balls.length; j++) {
              if (balls[i].sunk || balls[j].sunk) continue;
              const contact = bounceDiscs(balls[i], balls[j], radius * 2, 0.91);
              if (world.local && i === 0 && contact > 0 && !contacted) {
                contacted = true;
                if (allowed ? j !== 8 : !belongs(j)) foul = true;
              }
              if (contact > 3.5) world.sound("hit");
            }
        }
      } else if (settle > 0 || cue.sunk) {
        settle -= dt;
        if (settle <= 0) {
          if (world.local) {
            if (!contacted) foul = true;
            if (black) {
              const winner = allowed && !foul ? seat : 1 - seat;
              finish(
                winner === 0,
                "P" +
                  (winner + 1) +
                  (allowed && !foul
                    ? " wins on the black."
                    : " wins by a foul on the black."),
              );
              return;
            }
            if (!own || foul) seat = 1 - seat;
            message =
              (foul ? "Foul. " : "") +
              "P" +
              (seat + 1) +
              (remaining()
                ? seat
                  ? " · blue"
                  : " · gold"
                : " · sink the black");
          } else if (strokes >= maxShots) {
            finish(false, "The shot limit expired with balls on the table.");
            return;
          }
          if (cue.sunk) {
            cue.position.set(0, 0, 5.35);
            for (let i = 0; i < 32; i++) {
              if (
                !balls
                  .slice(1)
                  .some(
                    (ball) =>
                      !ball.sunk &&
                      ball.position.distanceTo(cue.position) < 0.65,
                  )
              )
                break;
              cue.position.set(
                ((i % 8) - 3.5) * 0.92,
                0,
                4.3 - Math.floor(i / 8) * 1.4,
              );
            }
            cue.sunk = false;
            cue.mesh.visible = true;
          }
        }
      } else {
        theta += axis(input, "right", "left") * dt * 1.7;
        if (input.clicked) {
          const at = world.aim(input, 1.33);
          if (at)
            theta = Math.atan2(at.x - cue.position.x, cue.position.z - at.z);
        }
        if (input.pressed.has("special")) aimHelp = !aimHelp;
        if (input.held.has("action")) power = Math.min(1, power + dt * 1.1);
        if (
          input.released.has("action") ||
          (input.pressed.has("action") && !input.held.has("action"))
        ) {
          cue.velocity
            .set(Math.sin(theta), 0, -Math.cos(theta))
            .multiplyScalar(4.9 + power * 14.1);
          power = 0;
          strokes++;
          contacted = own = foul = black = false;
          allowed = remaining() === 0;
          settle = 0.28;
          world.sound("hit");
        }
      }
      for (const ball of balls)
        ball.mesh.position.set(ball.position.x, height + 0.35, ball.position.z);
      guide.visible = aimHelp && !moving && settle <= 0 && !cue.sunk;
      stick.visible = !moving && settle <= 0 && !cue.sunk;
      if (stick.visible) {
        const start = cue.mesh.position.clone();
        const direction = v(Math.sin(theta), 0, -Math.cos(theta));
        line(
          guide,
          start.clone().addScaledVector(direction, 0.37),
          start.clone().addScaledVector(direction, 2.8),
          0.024,
        );
        line(
          stick,
          start.clone().addScaledVector(direction, -0.48 - power * 0.55),
          start.clone().addScaledVector(direction, -2.37 - power * 0.55),
          0.065,
        );
      }
    },
    frame: () => ({
      instruction: message,
      stats: [
        [
          world.local ? "P" + (seat + 1) + " left" : "Pocketed",
          world.local ? remaining() : sunk + " / 8",
        ],
        ["Shots", world.local ? strokes : strokes + " / " + maxShots],
        ["Power", Math.round(power * 100) + "%"],
        ["Aim", Math.round(((theta * 180) / Math.PI) % 360) + "°"],
      ],
      progress: sunk / (world.local ? 15 : 8),
    }),
  };
};
