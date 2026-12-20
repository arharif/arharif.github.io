import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { safeStorage } from "@/lib/storage";
export const sectors = [
  "Payments",
  "Energy",
  "Manufacturing",
  "Telecom",
  "Healthcare",
  "Cloud",
];
export const namesOfSteps = [
  "Knowledge Atlas",
  "Control assessment",
  "Crisis Room",
  "Industry Twins",
  "Decision Lab",
  "Evidence Passport",
  "Assurance Studio",
  "Executive Boardroom",
];
export const casePath = (sector: number) =>
  "/x1-academic?area=cases&case=" + sector;
const key = (id: number) => "x1:academic:case:v1:" + id;
type Entry = { step: number; body: string; date: string };
export function loadCase(id: number): Entry[] {
  try {
    const raw = safeStorage.get(key(id));
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) &&
      arr.every(
        (x) =>
          x &&
          Number.isInteger(x.step) &&
          namesOfSteps[x.step] &&
          typeof x.body === "string" &&
          typeof x.date === "string",
      )
      ? arr
      : [];
  } catch {
    return [];
  }
}
export function saveCase(id: number, arr: Entry[]) {
  const raw = JSON.stringify(arr);
  safeStorage.set(key(id), raw);
  return safeStorage.get(key(id)) === raw;
}
export function CasePin({
  body,
  step,
  sector,
}: {
  body: string;
  step: number;
  sector?: number;
}) {
  const [params] = useSearchParams(),
    key = params.get("case");
  const [saved, mark] = useState("");
  if (!key || !/^([0-5])$/.test(key)) return null;
  const n = Number(key);
  return (
    <details className="a2-casepin" open>
      <summary>
        {sectors[n]} case · {namesOfSteps[step]}
      </summary>
      {sector !== undefined && n !== sector ? (
        <p>Return to the selected sector to attach its result.</p>
      ) : !body ? (
        <p>Finish this step to attach a result.</p>
      ) : (
        <>
          <p>{body}</p>
          <button
            onClick={() => {
              if (
                !confirm(
                  "Save this preview in the fictional case on this device? Any previous snapshot for this step will be replaced.",
                )
              )
                return;
              mark(
                saveCase(n, [
                  ...loadCase(n).filter((v) => v.step !== step),
                  { body, step, date: new Date().toISOString() },
                ])
                  ? body
                  : "failed",
              );
            }}
          >
            Attach snapshot
          </button>
          <span role="status">
            {saved === "failed"
              ? "Save failed. Try again."
              : saved === body
                ? "Snapshot saved."
                : ""}
          </span>
        </>
      )}
      <Link to={casePath(n)}>Return to case →</Link>
    </details>
  );
}
