import { today } from "../studio/model.ts";
import type { Project } from "../console/project.ts";
// Editable practice and its immutable baseline share the same scenario clock.
export function referenceDay(p: Project) {
  return (
    p.caseDate ?? p.outlook?.asOf ?? (p.demo && p.start === "2026-08-24" ? "2026-09-30" : today())
  );
}
