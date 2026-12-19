import type { Framework } from "../academic/console/editions.ts";
type MapItem = { title: string; need: string; limit: string; links: [Framework, string, string][] };
export const records: MapItem[] = [
  {
    title: "Identity · access review",
    need: "Compare dated approvals to actual entitlements for a defined account population.",
    limit: "A single team cannot establish organisation-wide coverage.",
    links: [
      ["nist-csf-2", "PR.AA-05", "Exception decisions can show how entitlements are reviewed."],
      ["nist-800-53", "AC-2", "A roster and review dates support account lifecycle checks."],
      ["iso-27001", "A.5.18", "Tracing a revoked entitlement tests removal of access rights."],
    ],
  },
  {
    title: "Resilience · exercise log",
    need: "Capture the objective, participants, timed restoration and signed exceptions.",
    limit: "A tabletop rehearsal alone cannot prove a recovery time.",
    links: [
      ["nist-csf-2", "RC.RP-05", "Restoration checks can show how service integrity was verified."],
      ["nist-800-53", "CP-4", "The test record can support assessment of contingency plan exercises."],
      ["iso-27001", "A.5.30", "Comparing actual recovery with targets tests ICT readiness."],
      ["iso-22301", "8.5", "Exercise outcomes and follow-up can inform review of the exercise programme."],
    ],
  },
  {
    title: "Response · incident timeline",
    need: "Retain a time-ordered decision trail with sources, classification and approval.",
    limit: "Entries require corroboration against original records and clock settings.",
    links: [
      ["nist-csf-2", "RS.AN-06", "An attributable timeline can support review of investigative records."],
      ["nist-800-53", "IR-4", "Time-stamped actions can demonstrate incident handling steps."],
      ["iso-27001", "A.5.25", "Classification decisions help explain escalation from event to incident."],
    ],
  },
  {
    title: "Data · backup test",
    need: "Compare a dated backup manifest, integrity check and sampled restore against the source.",
    limit: "Successful restoration of a sample leaves untested data and retention periods open.",
    links: [
      ["nist-csf-2", "PR.DS-11", "A restore test can show that a backup is usable."],
      ["nist-800-53", "CP-9", "The manifest supports comparison with system backup scope."],
      ["iso-27001", "A.8.13", "Test results and protected copies support backup review."],
    ],
  },
];
export function freshness(review: string, due: string, today: string) {
  if (!review || !due) return "Missing";
  if (review > today || due <= review) return "Invalid dates";
  if (due <= today) return "Review due";
  return "In date";
}
