import * as T from "three";
import { panel } from "./tableArt";
import { v, type Setup } from "./world";

const symbols = [
  { name: "Star", glyph: "✦", ink: "#fed585", value: 32 },
  { name: "Crown", glyph: "♛", ink: "#f6a8e8", value: 24 },
  { name: "Diamond", glyph: "◆", ink: "#9af6ef", value: 18 },
  { name: "Moon", glyph: "☾", ink: "#d2aaff", value: 14 },
  { name: "Sun", glyph: "☀", ink: "#ffab79", value: 10 },
];
export const setupReels: Setup = (world, game, level) => {
  world.light("#24102f", "#21143f", "#e4c9ff", 0.016, 1.75);
  world.box(0, -0.2, 0, 45, 0.24, 36, "#251635");
  world.box(0, 3.9, -1.1, 9.45, 8.35, 2.65, "#473060");
  world.box(0, 3.94, 0.28, 8.55, 6.5, 0.48, "#171330");
  world.box(0, 0.72, 0.85, 9.3, 1.37, 2.23, "#4c3973");
  const sign = panel(world, "LUCKY ARCADE", 8.18, 1.21, "#fcafeb", "#32154b");
  sign.position.set(0, 7.18, 0.66);
  for (const x of [-4.44, 4.44]) {
    world.box(x, 4.07, 0.6, 0.12, 7.35, 0.15, "#f193dc", 1.1);
    for (let y = 2; y <= 7; y++) world.ball(x, y, 0.82, 0.115, "#f7aeed", 0.95);
  }
  for (const x of [-8, -6, 6, 8]) {
    world.cylinder(x, 3, -5, 0.46, 6, "#322644");
    world.ball(x, 5.89, -5, 0.28, x < 0 ? "#a98bfe" : "#f1a5db", 1.4);
  }
  const textures = symbols.map(({ glyph, ink }) =>
    world.illustrated(192, 192, (ctx) => {
      const glow = ctx.createRadialGradient(96, 96, 8, 96, 96, 130);
      glow.addColorStop(0, "#533163");
      glow.addColorStop(1, "#22173b");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, 192, 192);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 4;
      ctx.strokeRect(9, 9, 174, 174);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "106px Georgia";
      ctx.fillStyle = ink;
      ctx.fillText(glyph, 96, 102);
    }),
  );
  const tiles = Array.from({ length: 9 }, (_, index) => {
    const face = new T.Mesh(
      new T.PlaneGeometry(2.28, 1.72),
      new T.MeshBasicMaterial({ map: textures[index % symbols.length] }),
    );
    face.position.set(
      ((index % 3) - 1) * 2.62,
      5.86 - Math.floor(index / 3) * 1.85,
      0.57,
    );
    world.scene.add(face);
    return face;
  });
  const marker = world.box(0, 4.02, 0.64, 8.1, 0.047, 0.043, "#ffdf8f", 0.8);
  world.view(v(0, 5.7, 14.5), v(0, 4.04, 0));
  let elapsed = 0,
    attempts = 0,
    correct = 0,
    notice = "Press when the target is in the centre.",
    reverse = false;
  const pattern = [0, 3, 1, 2, 4, 2, 1, 4, 0, 3];
  const focus = () => pattern[attempts % 10];
  const interval = [0.64, 0.49, 0.4][level];
  const current = () => Math.floor(elapsed / interval) % 5;
  const target = () =>
    level === 1 ? (focus() + 1) % 5 : level === 2 ? (focus() + 4) % 5 : focus();
  const update = () => {
    const index = current();
    tiles.forEach((tile, i) => {
      const n = i === 4 ? index : i === 1 ? focus() : (i + index) % 5;
      tile.material.map = textures[n];
      tile.scale.setScalar(i === 4 ? 1 : i === 1 ? 0.78 : 0.38);
    });
    marker.position.y = 3.22;
  };
  update();
  return {
    update(dt, input) {
      elapsed += dt;
      if (input.pressed.has("special")) reverse = !reverse;
      update();
      if (input.pressed.has("action")) {
        const hit = current() === target();
        if (hit) correct++;
        world.sound(hit ? "collect" : "miss");
        notice =
          (hit ? "Matched. " : "Missed " + symbols[target()].name + ". ") +
          (level === 0
            ? "Match the target."
            : level === 1
              ? "Choose the next symbol in the cycle."
              : "Choose the previous symbol in the cycle.");
        attempts++;
        if (attempts === 10)
          world.end({
            won: correct >= 7,
            score: 10 * correct,
            detail: correct + " correct out of 10. Target 7.",
          });
        else update();
      }
    },
    frame: () => ({
      instruction: reverse
        ? "Star → Crown → Diamond → Moon → Sun → Star"
        : notice,
      stats: [
        ["Attempts", attempts + " / 10"],
        ["Correct", correct],
        ["Target", symbols[focus()].name],
        ["Centre", symbols[current()].name],
      ],
      progress: attempts / 10,
    }),
  };
};
