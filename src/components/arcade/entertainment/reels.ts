import * as T from "three";
import { panel } from "./tableArt";
import { clamp, v, type Setup } from "./world";

const symbols = [
  { name: "Star", glyph: "✦", ink: "#fed585", value: 32 },
  { name: "Crown", glyph: "♛", ink: "#f6a8e8", value: 24 },
  { name: "Diamond", glyph: "◆", ink: "#9af6ef", value: 18 },
  { name: "Moon", glyph: "☾", ink: "#d2aaff", value: 14 },
  { name: "Sun", glyph: "☀", ink: "#ffab79", value: 10 },
];
const lines = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 4, 8],
  [6, 4, 2],
];
const drawSymbol = () => {
  const rolled = Math.random() * 100;
  return rolled < 8
    ? 0
    : rolled < 21
      ? 1
      : rolled < 42
        ? 2
        : rolled < 69
          ? 3
          : 4;
};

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
  const duration = world.reducedMotion ? 0.48 : 2.1,
    maxSpins = 7 + 2 * level;
  const payLines =
    level === 0 ? [lines[1]] : level === 1 ? lines.slice(0, 3) : lines;
  const goal = level === 0 ? 14 : level === 1 ? 32 : 64;
  let grid = tiles.map((_, i) => i % symbols.length),
    next = grid,
    spins = 0,
    points = 0,
    time = 0,
    sampleAt = 0;
  let spinning = false,
    showPay = false,
    last = "—",
    message = "Free spins. Match three symbols across an active line.";
  return {
    update(dt, input) {
      if (input.pressed.has("special")) showPay = !showPay;
      if (!spinning && input.pressed.has("action")) {
        spinning = true;
        showPay = false;
        time = 0;
        sampleAt = 0;
        marker.visible = false;
        next = grid.map(drawSymbol);
        world.sound("hit");
      }
      if (!spinning) return;
      time += dt;
      if (time >= sampleAt) {
        sampleAt = time + 0.12;
        for (let i = 0; i < 9; i++) {
          const stopped = time >= duration * (0.7 + (i % 3) * 0.15);
          if (stopped || !world.reducedMotion) {
            grid[i] = stopped
              ? next[i]
              : (grid[i] + 1 + (i % 2)) % symbols.length;
            tiles[i].material.map = textures[grid[i]];
          }
          tiles[i].rotation.x =
            stopped || world.reducedMotion
              ? 0
              : Math.sin(time * 14 + (i % 3)) * 0.14;
        }
      }
      if (time >= duration + 0.12) {
        spinning = false;
        spins++;
        const matches = payLines.filter((line) =>
          line.every((index) => next[index] === next[line[0]]),
        );
        const award = matches.reduce(
          (sum, line) => sum + symbols[next[line[0]]].value,
          0,
        );
        points += award;
        last = symbolRow(next.slice(3, 6));
        marker.visible = payLines.length === 1;
        message = matches.length
          ? matches.length +
            " matching " +
            (matches.length === 1 ? "line" : "lines") +
            " · +" +
            award +
            " points."
          : "Keep spinning to line up the symbols.";
        if (matches.length) world.sound("collect");
        if (spins === maxSpins)
          world.end({
            won: points >= goal,
            score: Math.round(clamp((points / goal) * 85, 0, 100)),
            detail: `You collected ${points} fictional points across ${spins} free spins.`,
          });
      }
    },
    frame: () => ({
      instruction: showPay
        ? payLines.length +
          " active paylines · " +
          symbols.map((s) => s.name + " " + s.value).join(" · ")
        : spinning
          ? "The reels are spinning."
          : message,
      stats: [
        ["Spins", spins + " / " + maxSpins],
        ["Fictional points", points],
        ["Target", goal],
        ["Center line", last],
      ],
      progress: spins / maxSpins,
    }),
  };
};
function symbolRow(values: number[]) {
  return values.map((symbol) => symbols[symbol].name).join(" · ");
}
