import * as T from "three";
import { panel } from "./tableArt";
import { clamp, v, type Setup } from "./world";

const order = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24,
  16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
];
const reds = new Set([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
]);
const choices = ["Red", "Black", "Odd", "Even", "Number"];
const tau = Math.PI * 2,
  pocket = tau / 37;
const hue = (number: number) =>
  number === 0 ? "#298869" : reds.has(number) ? "#c3355b" : "#322245";
function wins(choice: number, wanted: number, drawn: number) {
  if (choice === 4) return wanted === drawn;
  if (drawn === 0) return false;
  return choice === 0
    ? reds.has(drawn)
    : choice === 1
      ? !reds.has(drawn)
      : drawn % 2 === (choice === 2 ? 1 : 0);
}

export const setupRoulette: Setup = (world, game, level) => {
  world.light("#201126", "#40224d", "#ffddc5", 0.016, 1.95);
  world.box(0, -0.22, 0, 55, 0.34, 49, "#1e142b");
  world.cylinder(0, 0.63, 0, 5.85, 0.98, "#523063");
  world.cylinder(0, 1.2, 0, 5.72, 0.31, "#c5844b", 0.14);
  const wheel = world.group(0, 1.39, 0);
  world.cylinder(0, 0, 0, 5.5, 0.23, "#3a2135", 0, wheel);
  for (const [i, number] of order.entries()) {
    const start = i * pocket;
    const slot = new T.Mesh(
      new T.RingGeometry(3.25, 5.22, 4, 1, start, pocket - 0.014),
      world.material(hue(number), 0.2),
    );
    slot.rotation.x = -Math.PI / 2;
    slot.position.y = 0.14;
    wheel.add(slot);
    const center = start + pocket / 2;
    const numberPlate = panel(
      world,
      String(number),
      0.52,
      0.28,
      "#fff4d7",
      hue(number),
      wheel,
    );
    numberPlate.rotation.x = -Math.PI / 2;
    numberPlate.position.set(
      Math.cos(center) * 4.66,
      0.15,
      -Math.sin(center) * 4.66,
    );
  }
  for (const radius of [3.19, 5.31, 5.61]) {
    const ring = world.ring(0, 0.18, 0, radius, "#ffcd79", wheel);
    ring.rotation.x = -Math.PI / 2;
    ring.scale.z = 0.3;
  }
  world.cylinder(0, 0.15, 0, 2.95, 0.33, "#663b70", 0, wheel);
  world.cylinder(0, 0.51, 0, 0.64, 0.66, "#e7b66a", 0.18, wheel);
  world.ball(0, 0.89, 0, 0.22, "#ffdb8a", 0.66, wheel);
  const ball = world.ball(4.96, 1.9, 0, 0.17, "#fff7dd", 0.7);
  const sign = panel(world, "GOLDEN ROULETTE", 7.6, 1.3, "#ffcd79", "#2d1839");
  sign.position.set(0, 2.88, -6.4);
  for (const x of [-7, -5, 5, 7]) {
    world.cylinder(x, 2.5, -9, 0.28, 5.06, "#4c284e");
    world.ball(x, 5.1, -9, 0.26, x > 0 ? "#ef83cb" : "#ae9aff", 1.2);
  }
  world.view(v(0, 13.4, 13.4), v(0, 0.8, -0.7));
  const length = 6 + 2 * level,
    reward = 10;
  let selection = 0,
    number = 17,
    round = 0,
    points = 0,
    time = 0,
    drawn = 0,
    spinning = false;
  let initial = 0,
    aim = 0,
    wheelStart = 0,
    latest = "—",
    message =
      "Predict at least half correctly. A match adds 10 points. Zero is green and counts only on a number pick.";
  const duration = world.reducedMotion ? 0.83 : 3.35;
  return {
    update(dt, input) {
      if (spinning) {
        time = Math.min(duration, time + dt);
        const t = time / duration;
        const ease = 1 - (1 - t) ** 3;
        wheel.rotation.y = wheelStart + (world.reducedMotion ? 0 : 1.6 * ease);
        const angle =
          initial + (aim - initial) * ease + wheel.rotation.y - wheelStart;
        const radius = 5.14 - ease * 0.99;
        ball.position.set(
          Math.cos(angle) * radius,
          1.75 + Math.sin(t * Math.PI * 4) * 0.13 * (1 - t),
          -Math.sin(angle) * radius,
        );
        if (time < duration) return;
        spinning = false;
        const hit = wins(selection, number, drawn);
        points += hit ? reward : 0;
        round++;
        latest =
          drawn + (drawn ? (reds.has(drawn) ? " Red" : " Black") : " Green");
        message = latest + (hit ? " · match!" : " · pick again.");
        world.sound(hit ? "collect" : "miss");
        if (round === length)
          world.end({
            won: points >= length * 5,
            score: Math.round(clamp((points * 10) / length, 0, 100)),
            detail:
              latest + ". You finished with " + points + " fictional points.",
          });
        return;
      }
      selection =
        (selection +
          Number(input.pressed.has("right")) -
          Number(input.pressed.has("left")) +
          choices.length) %
        choices.length;
      const step =
        Number(input.pressed.has("up")) - Number(input.pressed.has("down"));
      if (step) {
        selection = 4;
        number = (number + step + 37) % 37;
      }
      if (input.pressed.has("special")) {
        let hits = 0;
        for (let i = 0; i < 370; i++)
          if (wins(selection, number, order[Math.floor(Math.random() * 37)]))
            hits++;
        message =
          choices[selection] +
          (selection === 4 ? " " + number : "") +
          " · " +
          hits +
          " matches in 370 independent trials. Expected " +
          (selection === 4 ? 10 : 180) +
          ". No points used.";
      }
      if (input.clicked) {
        const at = world.aim(input, 1.5);
        if (
          at &&
          Math.hypot(at.x, at.z) > 3.15 &&
          Math.hypot(at.x, at.z) < 5.6
        ) {
          const local =
            (((Math.atan2(-at.z, at.x) - wheel.rotation.y) % tau) + tau) % tau;
          selection = 4;
          number = order[Math.floor(local / pocket)];
        }
      }
      if (input.pressed.has("action")) {
        time = 0;
        spinning = true;
        drawn = order[Math.floor(Math.random() * 37)];
        wheelStart = wheel.rotation.y;
        initial = Math.atan2(-ball.position.z, ball.position.x);
        const target =
          ((order.indexOf(drawn) + 0.5) * pocket +
            wheelStart -
            initial +
            tau * 2) %
          tau;
        aim = initial + target + (world.reducedMotion ? 0 : 3 * tau);
        message = "The wheel is spinning.";
        world.sound("hit");
      }
    },
    frame: () => ({
      instruction:
        message +
        " " +
        (spinning
          ? ""
          : choices
              .map((label, i) => (i === selection ? "[" + label + "]" : label))
              .join(" · ")),
      stats: [
        ["Pick", choices[selection] + (selection === 4 ? " " + number : "")],
        ["Fictional points", points],
        ["Chance", selection === 4 ? "1 / 37" : "18 / 37"],
        ["Last pocket", latest],
        ["Spins", round + " / " + length],
      ],
      progress: round / length,
    }),
  };
};
