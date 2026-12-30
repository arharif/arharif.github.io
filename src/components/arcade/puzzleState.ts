import { z } from "zod";

export const slot = "x1:arcade:2048:v1";
const score = z.number().int().nonnegative();
const tile = z.object({
  position: z.object({ x: score.max(3), y: score.max(3) }),
  value: score.min(2).refine((v) => Number.isInteger(Math.log2(v))),
});
const grid = z
  .object({
    size: z.literal(4),
    cells: z.array(z.array(tile.nullable()).length(4)).length(4),
  })
  .refine((g) =>
    g.cells.every((col, x) =>
      col.every((t, y) => !t || (t.position.x === x && t.position.y === y)),
    ),
  );
export const schema = z.object({
  best: score,
  state: z
    .object({
      score,
      won: z.boolean(),
      over: z.boolean(),
      keepPlaying: z.boolean(),
      grid,
    })
    .nullable(),
});
