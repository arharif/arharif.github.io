import { z } from "../academic/studio/schema.ts";
import { records, freshness } from "./evidence.ts";
export const today = (days = 0) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
const field = z.string().trim().min(1).max(90);
const dates = { review: z.iso.date(), due: z.iso.date() };
const old = z.object({ reference: field, owner: field, scope: field, ...dates });
export const legacy = z.array(old.nullable()).length(records.length);
export const reviewSchema = z
  .object({
    id: z.string().regex(/^EV-[A-Z0-9-]{1,45}$/),
    title: field,
    reference: field,
    owner: z.string().trim().max(90),
    scope: field,
    kind: field,
    source: field,
    notes: z.string().trim().max(1500),
    ...dates,
    confidence: z.enum(["Low", "Medium", "High"]),
    finding: z.enum(["Unreviewed", "Reviewed", "Conflicting", "Missing"]),
    category: z
      .number()
      .int()
      .min(0)
      .max(records.length - 1),
    mapped: z.array(z.number().int().nonnegative()).max(4),
  })
  .strict()
  .refine(
    (v) =>
      v.review <= today() &&
      v.review < v.due &&
      v.mapped.every((i) => !!records[v.category]?.links[i]) &&
      new Set(v.mapped).size === v.mapped.length,
  );
export type Review = z.infer<typeof reviewSchema>;
export const inventory = z
  .object({ version: z.literal(2), items: z.array(reviewSchema).max(250) })
  .strict()
  .refine((v) => new Set(v.items.map((r) => r.id)).size === v.items.length);
export function empty(category: number, id = "EV-0" + (category + 1)): Review {
  return {
    id,
    category,
    title: records[category].title,
    reference: "",
    owner: "",
    scope: "",
    kind: ["Access review", "Exercise log", "Timeline", "Restore test"][category],
    source: "",
    notes: "",
    review: "",
    due: "",
    confidence: "Low",
    finding: "Unreviewed",
    mapped: records[category].links.map((_, i) => i),
  };
}
export function migrate(old: z.infer<typeof legacy>) {
  return {
    version: 2 as const,
    items: old.flatMap((row, i) => (row ? [{ ...empty(i), ...row, source: "Previous local record" }] : [])),
  };
}
export function state(v: Review) {
  if (v.finding === "Conflicting" || v.finding === "Missing") return v.finding;
  return freshness(v.review, v.due, today());
}
