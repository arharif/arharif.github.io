// Illustrative service assumptions, not measured outage statistics.
export const industries = [
  {
    name: "Banking and payments",
    unit: "transfers",
    rate: 120,
    limit: 45,
    systems: ["Merchant gateway", "Fraud checks", "Clearing queue", "Settlement ledger"],
    roles: [
      "Receives merchant instructions",
      "Screens unusual transfers",
      "Holds authorised batches",
      "Posts the final balance",
    ],
    times: [24, 42, 65, 90],
    caution: "Reconcile duplicate instructions before releasing queued funds.",
  },
  {
    name: "Oil and gas",
    unit: "dispatches",
    rate: 3,
    limit: 90,
    systems: ["Field sensors", "Safety console", "Dispatch desk", "Terminal log"],
    roles: ["Measures pressure", "Displays safe limits", "Approves movement", "Records dispatched loads"],
    times: [80, 115, 70, 35],
    caution: "A qualified operator must confirm safe conditions before a restart.",
  },
  {
    name: "Industrial OT",
    unit: "orders",
    rate: 8,
    limit: 60,
    systems: ["Line sensors", "Safety monitor", "Scheduler", "Quality record"],
    roles: [
      "Tracks line state",
      "Verifies safe operating limits",
      "Sequences production orders",
      "Certifies finished units",
    ],
    times: [85, 95, 45, 25],
    caution: "A manual log cannot substitute for a safety function.",
  },
  {
    name: "Telecommunications",
    unit: "sessions",
    rate: 480,
    limit: 30,
    systems: ["Access hub", "Subscriber registry", "Routing core", "Session records"],
    roles: [
      "Accepts connections",
      "Confirms subscriber entitlement",
      "Selects a path",
      "Tracks established sessions",
    ],
    times: [46, 55, 80, 35],
    caution: "Reserve capacity for priority calls and verify reachability across carriers.",
  },
  {
    name: "Healthcare",
    unit: "requests",
    rate: 6,
    limit: 40,
    systems: ["Intake", "Patient identity", "Clinical queue", "Care records"],
    roles: [
      "Collects requests",
      "Matches the patient",
      "Prioritises clinical review",
      "Records care decisions",
    ],
    times: [32, 62, 75, 90],
    caution: "Clinical staff must check identities and reconcile paper records.",
  },
  {
    name: "Cloud services",
    unit: "jobs",
    rate: 180,
    limit: 50,
    systems: ["Public endpoint", "Access service", "Worker pool", "Object store"],
    roles: [
      "Receives secure jobs",
      "Checks permitted actions",
      "Processes queued jobs",
      "Stores versioned results",
    ],
    times: [15, 65, 72, 110],
    caution: "Verify replica freshness and data location before routing traffic.",
  },
];
export const controls = [
  ["PR.IR-03", "Verify alternate paths under load.", "CP-8"],
  ["PR.AA-05", "Review authorisation and fallback privileges.", "AC-6"],
  ["PR.IR-04", "Exercise reserve processing capacity.", "CP-7"],
  ["RC.RP-03", "Check the integrity of recovery copies.", "CP-9"],
];
export function disruption(industry: number, node: number, demand: number, delay: number, backup: boolean) {
  const model = industries[industry];
  const repair = model.times[node] + delay,
    switchTime = 10 + delay;
  // One serial service path. Auxiliary systems can operate at reduced throughput.
  const safety = (industry === 1 || industry === 2) && node < 2;
  // Use integer percentages through the sum so ceil never creates a phantom waiting unit.
  const capacity = safety ? 0 : [0, 20, 10, 0][node];
  const available = backup && !safety ? 70 : capacity;
  const until = Math.min(switchTime, repair);
  const missed = Math.ceil(
    (model.rate * demand * (until * (100 - capacity) + (repair - until) * (100 - available))) / 10000,
  );
  const drain = Math.ceil(missed / (model.rate * 0.5));
  return { repair, missed, drain, total: repair + drain, available, safety };
}
export const incidents = [
  [
    0,
    2,
    "Payments at cutoff",
    "The clearing queue stalls before the evening cutoff. Merchants see pending debits.",
    "Store new instructions with unique receipts",
    "Release the waiting batch through a second gateway",
    "The receiving bank flags duplicate references.",
    "Balance the suspense ledger against receipts",
    "RC.RP-05",
  ],
  [
    4,
    3,
    "Ransomware recovery",
    "Care records become unreadable at a fictional hospital. Ward staff need a safe continuity plan.",
    "Separate affected records and start clinical downtime procedures",
    "Move immediately to a recent replica",
    "The latest copy contains unreadable entries.",
    "Test a clean restore and reconcile bedside notes",
    "RC.RP-03",
  ],
  [
    5,
    2,
    "Cloud region failure",
    "The primary region loses workers during a tenant import. Jobs can be replayed.",
    "Freeze new imports and preserve job identifiers",
    "Move all queues to a standby region",
    "A tenant reports inconsistent job counts.",
    "Reconcile the queue and test a staged return",
    "PR.IR-04",
  ],
  [
    1,
    2,
    "Supplier blackout",
    "An external dispatch operator loses its booking service. Tankers are waiting at two terminals.",
    "Hold new loads and activate the approved supplier fallback",
    "Accept provisional bookings by telephone",
    "Both terminals claim the same slot.",
    "Compare signed movements with terminal capacity",
    "GV.SC-08",
  ],
  [
    5,
    1,
    "Privileged access",
    "A contractor account still has elevated access after a handover. Support engineers need access too.",
    "Restrict the affected role and review active sessions",
    "Keep existing sessions while rotating credentials",
    "An old session appears in the event log.",
    "Recheck privileges and sample session logs",
    "PR.AA-05",
  ],
  [
    2,
    1,
    "Uncertain line state",
    "Two production monitors disagree during a shift change. Dispatch wants a restart.",
    "Ask the safety lead to hold the line and verify readings",
    "Prepare a parallel production schedule while checking sensors",
    "A second monitor reports stale data.",
    "Obtain a signed safety clearance and quality sample",
    "PR.IR-03",
  ],
  [
    3,
    2,
    "Regional interruption",
    "A routing interruption disconnects two towns. Priority calls are affected.",
    "Reserve emergency capacity and coordinate alternate carriers",
    "Distribute remaining capacity equally",
    "A local responder reports failed calls.",
    "Confirm priority calls across both carriers",
    "RC.RP-05",
  ],
  [
    4,
    1,
    "Record integrity",
    "A clinic receives misdirected records. Confidentiality and patient matching may both be affected.",
    "Suspend the affected exchange and retain access records",
    "Keep intake open and flag uncertain matches for review",
    "A second recipient questions a record.",
    "Validate identity matches and trace affected disclosures",
    "RS.AN-06",
  ],
] as const;
export const dimensions = [
  "Governance",
  "Technical judgement",
  "Risk management",
  "Communication",
  "Resilience",
  "Evidence quality",
];
export type Option = { label: string; minutes: number; points: number[]; lesson: string };
export function options(id: number, path: number[]): Option[] {
  const [, , , , hold, fast, , verify] = incidents[id];
  const option = (label: string, minutes: number, points: number[], lesson: string) => ({
    label,
    minutes,
    points,
    lesson,
  });
  const uncertain = path[0] !== 0;
  const safety = incidents[id][0] === 2;
  return (
    [
      [
        option(hold, 17, [1, 2, 2, 0, 1, 1], "Limits exposure but slows initial service."),
        option(
          fast,
          7,
          [1, 1, 0, 1, 2, 0],
          safety
            ? "Advance planning does not settle the safety discrepancy."
            : "Maintains throughput but leaves integrity uncertain.",
        ),
        option(
          safety
            ? "Keep the line stopped and document a simulated fallback"
            : "Run a limited fallback with an independent observer",
          12,
          [1, 1, 1, 0, 2, 2],
          "A small pilot improves traceability but leaves residual risk.",
        ),
      ],
      [
        option(
          "Brief the executive lead, assign an owner and log notification criteria",
          10,
          [2, 0, 2, 2, 1, 2],
          "Makes escalation and the next update accountable.",
        ),
        option(
          "Issue a short service notice and prioritise technical triage",
          5,
          [0, 2, 1, 2, 1, 0],
          "Prompt guidance helps users but the decision record is incomplete.",
        ),
        option(
          "Wait for confirmed scope and build an internal timeline",
          16,
          [1, 1, 1, 0, 0, 2],
          "The timeline is stronger but stakeholders remain uninformed.",
        ),
      ],
      [
        option(
          verify + " before full release",
          uncertain ? 28 : 15,
          [2, 2, 2, 1, 1, 2],
          "A documented recovery check limits repeat harm at a time cost.",
        ),
        option(
          safety
            ? "Hold production and rehearse a restricted restart offline"
            : "Restore a restricted cohort with monitoring and a rollback owner",
          uncertain ? 16 : 9,
          [2, 2, 1, 1, 2, 1],
          safety
            ? "A rehearsal reduces restart uncertainty. Safety clearance remains essential."
            : "Early service returns with a smaller evidence sample.",
        ),
        option(
          "Extend the hold and send a revised service estimate",
          35,
          [1, 1, 2, 2, 0, 1],
          "Defers release and manages expectations but grows the backlog.",
        ),
      ],
    ][path.length] ?? []
  );
}
export function outcome(id: number, path: number[]) {
  const [industry] = incidents[id],
    m = industries[industry];
  const log = path.map((c, i) => options(id, path.slice(0, i))[c]);
  const minutes = log.reduce((n, o) => n + o.minutes, 0);
  const scores = dimensions.map((_, i) => log.reduce((n, o) => n + o.points[i], 0));
  const backlog = Math.ceil(
    (m.rate * minutes * (industry === 2 ? 100 : ([100, 40, 65][path[0]] ?? 100))) / 100,
  );
  return { log, minutes, scores, backlog, model: m };
}
