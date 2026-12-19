import type { Assessment } from "./project";
import type { Task } from "../studio/model";

// Dates are ISO calendar days, inclusive in UTC. Historical status-only claims
// remain visible but do not establish that a test passed or is still current.
export function reviewState(record: Assessment, day: string) {
  if (record.applicability === "Excluded") return "Excluded";
  if (record.evidence === "Missing" || record.evidence === "Requested") return record.evidence;
  if (record.outcome === "Failed") return "Failed";
  if (!record.note.trim() || !record.reviewer?.trim() || !record.reviewedOn || !record.validUntil)
    return "Incomplete";
  if (record.reviewedOn > day || record.validUntil < record.reviewedOn) return "Check dates";
  if (record.validUntil < day) return "Expired";
  if (record.evidence === "Reviewed") return "Document review";
  return record.outcome === "Passed" && record.procedure?.trim() ? "Current pass" : "Incomplete";
}

export function taskValidated(task: Task) {
  return (
    task.progress === 100 &&
    task.status === "Validated" &&
    task.validation === "Passed" &&
    Boolean(task.reviewer.trim() && task.evidence.trim())
  );
}

export function decisionState(row: Assessment, day: string) {
  if (!row.decision || row.decision === "Pending") return "Pending";
  return row.decisionBy?.trim() && row.decisionNote?.trim() && row.decisionDate && row.decisionDate <= day
    ? row.decision
    : "Incomplete";
}
