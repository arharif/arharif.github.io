import { useState } from "react";
import { safeStorage } from "@/lib/storage";
import { z } from "../studio/schema";
import { industries } from "../../experiences/industry";
import { evaluate } from "./engine";
const record = z
  .object({
    time: z.string().datetime(),
    rules: z.tuple([z.boolean(), z.boolean(), z.boolean()]),
  })
  .strict();
const model = z
  .object({
    sector: z
      .number()
      .int()
      .min(0)
      .max(industries.length - 1),
    fault: z.number().int().min(0),
    demand: z.number().int().min(50).max(150).multipleOf(5),
    delay: z.number().int().min(0).max(60),
    backup: z.boolean(),
  })
  .strict()
  .refine((v) => !!industries[v.sector]?.systems[v.fault]);
export function useJournal<T>(desk: string, schema: z.ZodType<T>) {
  const key = "x1:journal:v1:" + desk;
  const [raw, set] = useState(() => safeStorage.get(key));
  const [warning, warn] = useState("");
  const [initial] = useState(() => {
    try {
      return z
        .array(schema)
        .max(50)
        .parse(JSON.parse(raw ?? "[]"));
    } catch {
      return null;
    }
  });
  const [history, save] = useState<T[]>(initial ?? []);
  function append(entry: T) {
    const next = [...history, entry].slice(-50);
    save(next);
    if (!initial || safeStorage.get(key) !== raw) {
      warn(
        "Local history changed or could not be read. Export this session before reloading.",
      );
      return;
    }
    const payload = JSON.stringify(next);
    safeStorage.set(key, payload);
    if (safeStorage.get(key) !== payload)
      warn("Unable to save locally. Export this session before leaving.");
    else {
      set(payload);
      safeStorage.set("x1:last-lab", desk==="control-bench"?"basics":desk);
      warn("");
    }
  }
  return {
    history,
    append,
    warning:
      warning ||
      (!initial
        ? "Unreadable local history preserved. New runs are temporary."
        : ""),
  };
}
export function useValidation(desk: string) {
  const journal = useJournal(desk, record);
  return {
    ...journal,
    runs: journal.history.map((r) => ({ ...r, result: evaluate(...r.rules) })),
  };
}
export const useModels = () => useJournal("twins", model);
export function Steps({
  step,
  crisis = false,
}: {
  step: number;
  crisis?: boolean;
}) {
  return (
    <ol className="practice-steps" aria-label="Practice stages">
      {[
        "Briefing",
        crisis ? "Investigate" : "Configure",
        crisis ? "Respond" : "Test",
        "Review",
      ].map((s, i) => (
        <li
          key={s}
          aria-current={step === i ? "step" : undefined}
          data-reached={step >= i}
        >
          <b>{i + 1}</b>
          {s}
        </li>
      ))}
    </ol>
  );
}
