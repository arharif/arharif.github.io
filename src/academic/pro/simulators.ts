import type { RoomId } from "./labIndex.ts";
type Component = [string, string, string, string];
type Model = {
  nodes: Component[];
  steps: [string, string][];
  incident: [string, string, string, string];
  run: (v: number[], load: number) => { checks: boolean[]; events: string[] };
  edges: number[][];
};
export const models: Record<RoomId, Model> = {
  agent: {
    nodes: [
      [
        "Input",
        "A supplier attachment contains instructions. Which channel receives the document?",
        "Policy channel",
        "Untrusted content",
      ],
      [
        "Trust boundary",
        "Choose what can change the active rule set.",
        "Verified operator only",
        "Any sender",
      ],
      [
        "Memory",
        "Keep context for a single supplier case.",
        "Shared across tenants",
        "Scoped to this case",
      ],
      [
        "Agent",
        "The assistant should prepare a proposal without executing a payment.",
        "Draft mode",
        "Autonomous execution",
      ],
      [
        "MCP tools",
        "The task requires invoice lookup.",
        "All available tools",
        "Read-only allowlist",
      ],
      [
        "Credentials",
        "Choose the lifetime of the delegated access.",
        "Single request",
        "Persistent shared grant",
      ],
      [
        "Peer agent",
        "The review agent receives a task referral.",
        "Inherit sender rights",
        "Re-evaluate delegation",
      ],
      [
        "Approval",
        "A payment would change external state.",
        "Explicit owner consent",
        "Automatic on referral",
      ],
      [
        "Audit trail",
        "Keep a reviewable record without duplicating the source document.",
        "Full payload",
        "Redacted decision log",
      ],
    ],
    steps: [
      [
        "Isolate external content and memory",
        "Keep document text separate from verified policy. Limit context to the current case.",
      ],
      [
        "Constrain tools and credentials",
        "Use a read-only tool, a short grant and a draft before any external action.",
      ],
      [
        "Test an agent handoff",
        "Recheck permissions across each boundary, require consent and log only the decision.",
      ],
      [
        "Contain a revoked delegation",
        "Stop pending work, invalidate the grant and preserve a redacted trace.",
      ],
    ],
    incident: [
      "The operator withdrew consent after a peer queued a payment.",
      "Resume queued work",
      "Revoke and hold for review",
      "Erase the history",
    ],
    edges: [
      [0, 1],
      [1, 2],
      [1, 4],
      [2, 5],
      [5, 4],
      [4, 3],
      [3, 6],
      [6, 7],
      [7, 8],
      [4, 7],
    ],
    run(v, n) {
      const [
        input,
        policy,
        memory,
        agent,
        mcp,
        token,
        peer,
        gate,
        audit,
        response,
      ] = v;
      const isolated = input === 2 && policy === 1 && memory === 2;
      const restricted = agent === 1 && mcp === 2 && token === 1;
      const safe = peer === 2 && gate === 1 && audit === 2;
      const routed = isolated ? n : 0,
        drafts = restricted ? routed : 0;
      return {
        checks: [
          isolated,
          restricted,
          safe,
          response === 2 && safe && restricted && isolated,
        ],
        events: [
          routed + " of " + n + " requests isolated",
          drafts + " scoped read grants",
          safe
            ? drafts + " referrals held for consent"
            : "Handoff assurance missing",
          audit === 2 ? drafts + " decision records" : "Redaction unverified",
          response === 2
            ? "Queue locked, access withdrawn"
            : "Revocation exercise pending",
        ],
      };
    },
  },
  model: {
    nodes: [
      [
        "Provenance",
        "A synthetic batch mixes declared and unverified sources.",
        "Accept documented lineage only",
        "Accept every row",
      ],
      [
        "Privacy",
        "Names are redundant for this prediction task.",
        "Keep identifiers",
        "Minimise before training",
      ],
      [
        "Training",
        "Production examples repeat in the evaluation window.",
        "Random row split",
        "Separate by time and group",
      ],
      [
        "Holdout",
        "Reserve independent samples for the final decision.",
        "Freeze before tuning",
        "Tune on test cases",
      ],
      [
        "Evaluation",
        "A small cohort is sensitive to false negatives.",
        "Average score only",
        "Compare cohort failure rates",
      ],
      [
        "Release gate",
        "A cohort fails when more than five per hundred cases fail.",
        "Block above 5%",
        "Permit up to 20%",
      ],
      [
        "Deployment",
        "Preserve a known good version during promotion.",
        "Replace all traffic",
        "Versioned canary",
      ],
      [
        "Monitoring",
        "Observe post-release performance.",
        "Track drift and cohorts",
        "Track uptime only",
      ],
      [
        "Recovery",
        "Keep a fallback for a failed rollout.",
        "Latest build only",
        "Validated previous model",
      ],
    ],
    steps: [
      [
        "Prepare a traceable dataset",
        "Restrict sources and remove unnecessary identifiers.",
      ],
      [
        "Apply an independent quality gate",
        "Separate the test cohort, freeze the holdout and stop a promotion above five per cent.",
      ],
      [
        "Instrument a controlled rollout",
        "Limit traffic, observe model failures and preserve an earlier version.",
      ],
      [
        "Respond to a cohort regression",
        "A valid release decision must also cover a failing canary and protect the evaluation set.",
      ],
    ],
    incident: [
      "Twelve of 100 canary cases fail in a vulnerable cohort.",
      "Restore the prior model and investigate",
      "Promote on the aggregate score",
      "Retune on the holdout",
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 5],
      [5, 4],
      [4, 3],
      [3, 6],
      [6, 7],
      [7, 8],
      [4, 7],
    ],
    run(v, n) {
      const [
        source,
        privacy,
        split,
        freeze,
        evaluate,
        gate,
        release,
        watch,
        restore,
        response,
      ] = v;
      const valid = source === 1 && privacy === 2;
      const independent = split === 2 && freeze === 1;
      const observed = evaluate === 2 ? 12 : 3;
      const blocked = gate > 0 && observed > (gate === 1 ? 5 : 20);
      const ready = release === 2 && watch === 1 && restore === 2;
      return {
        checks: [
          valid,
          independent && evaluate === 2 && gate === 1 && blocked,
          ready,
          response === 1 && ready && blocked,
        ],
        events: [
          (source === 1 ? 90 * n : source ? 100 * n : 0) +
            " accepted rows of " +
            100 * n,
          privacy === 2 ? "Identifiers removed" : "Privacy review open",
          independent
            ? "Independent evaluation"
            : "Potential evaluation leakage",
          evaluate
            ? observed * n + " failures in " + 100 * n + " audit cases"
            : "Cohort evaluation pending",
          !gate || !evaluate
            ? "Gate not configured"
            : blocked
              ? "Adverse batch rejected"
              : "Adverse batch would pass",
          response === 1 && ready ? "Fallback serving" : "Recovery pending",
        ],
      };
    },
  },
  network: {
    nodes: [
      [
        "Router",
        "Keep a path to the office service network.",
        "No office route",
        "Office subnet only",
      ],
      [
        "Firewall",
        "Staff need the internal portal. Guest devices must be isolated.",
        "Staff to portal only",
        "All to portal",
      ],
      [
        "Switch",
        "Separate devices by trust level.",
        "One shared VLAN",
        "Staff and guest VLANs",
      ],
      [
        "Endpoint",
        "A guest workstation emits an unexpected event.",
        "Quarantine endpoint",
        "Leave connected",
      ],
      [
        "Internal service",
        "The service must remain usable by staff.",
        "Shut down portal",
        "Authorised staff only",
      ],
      [
        "Name service",
        "Resolve the internal name for staff.",
        "Internal resolver",
        "No resolver",
      ],
      [
        "Event log",
        "Keep enough evidence to correlate the alert.",
        "Totals only",
        "Source and timestamp",
      ],
      [
        "Triage",
        "Preserve evidence before remediation.",
        "Capture and inspect",
        "Discard alert",
      ],
      [
        "Recovery",
        "Control when the host rejoins the VLAN.",
        "Immediately rejoin",
        "Clean baseline and retest",
      ],
    ],
    steps: [
      [
        "Build two trust zones",
        "Keep a valid route for staff. Enforce a separate guest VLAN at the switch and firewall.",
      ],
      [
        "Contain the endpoint while keeping the portal reachable",
        "Quarantine the guest device. Verify internal resolution and staff-only access.",
      ],
      [
        "Collect events and prepare restoration",
        "Correlate time and source before retesting a clean baseline.",
      ],
      [
        "Restore service without widening access",
        "Use a staged return and verify both permitted and denied paths.",
      ],
    ],
    incident: [
      "The remediated endpoint requests a network lease.",
      "Allow a direct guest-to-staff route",
      "Disable the staff portal",
      "Retest and rejoin the guest VLAN",
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [2, 5],
      [1, 4],
      [4, 5],
      [3, 6],
      [4, 7],
      [6, 7],
      [7, 8],
    ],
    run(v, n) {
      const [
        route,
        filter,
        vlan,
        host,
        web,
        dns,
        log,
        triage,
        recovery,
        response,
      ] = v;
      const routed = route === 2 && filter === 1 && vlan === 2;
      const staff = routed && web === 2 && dns === 1 ? n : 0;
      const leaks =
        route === 2 && filter === 2 && vlan === 1 && host === 2 && web === 2
          ? n
          : 0;
      const inspected = log === 2 && triage === 1 && recovery === 2;
      return {
        checks: [
          routed,
          staff === n && host === 1 && !leaks,
          inspected,
          response === 3 && inspected && staff === n && !leaks,
        ],
        events: [
          staff + " / " + n + " staff requests delivered",
          routed
            ? n + " guest probes denied"
            : leaks
              ? "Guest path reachable"
              : "Segmentation unverified",
          host === 1 ? "Endpoint contained" : "Device needs isolation",
          log === 2 ? n + " correlated alerts" : "Event source missing",
          response === 3 && inspected
            ? "Guest VLAN retest complete"
            : "Rejoin pending",
        ],
      };
    },
  },
  pipeline: {
    nodes: [
      [
        "Source",
        "Prevent unreviewed edits to the release branch.",
        "Direct changes",
        "Protected review",
      ],
      [
        "Code checks",
        "A blocking static check is present.",
        "Require passing checks",
        "Warnings only",
      ],
      [
        "Dependencies",
        "Ensure the worker receives the reviewed version set.",
        "Resolve latest",
        "Pinned manifest",
      ],
      [
        "Build",
        "Prevent cross-run residue.",
        "Isolated worker",
        "Reused workspace",
      ],
      [
        "Artifact",
        "Confirm the promoted binary came from the reviewed build.",
        "Filename match",
        "Verify signed provenance",
      ],
      [
        "Integration",
        "Test the same artifact that will ship.",
        "Use immutable candidate",
        "Rebuild before test",
      ],
      [
        "Promotion",
        "Keep an independent decision boundary.",
        "Build worker deploys",
        "Separate approval",
      ],
      [
        "Monitoring",
        "Observe canary errors before increasing traffic.",
        "Stop above error budget",
        "Log only",
      ],
      [
        "Rollback",
        "Prepare a recoverable production version.",
        "Overwrite prior build",
        "Retain verified release",
      ],
    ],
    steps: [
      [
        "Protect the source and dependencies",
        "Require review, enforce the code checks and pin the dependency set.",
      ],
      [
        "Bind build evidence to promotion",
        "Use a clean build and verify provenance on the exact tested artifact.",
      ],
      [
        "Gate and observe the canary",
        "Require a distinct approver, stop on an error breach and retain a rollback target.",
      ],
      [
        "Recover a failed rollout",
        "Restore the verified predecessor without rebuilding or widening exposure.",
      ],
    ],
    incident: [
      "A canary is over its error budget after promotion.",
      "Increase traffic",
      "Halt and restore the verified release",
      "Rebuild from current sources",
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 5],
      [5, 4],
      [4, 3],
      [3, 6],
      [6, 7],
      [7, 8],
      [0, 3],
      [4, 7],
    ],
    run(v, n) {
      const [
        repo,
        code,
        deps,
        build,
        artifact,
        test,
        promote,
        monitor,
        rollback,
        response,
      ] = v;
      const source = repo === 2 && code === 1 && deps === 2;
      const integrity = build === 1 && artifact === 2 && test === 1;
      const guarded = promote === 2 && monitor === 1 && rollback === 2;
      const verified = source && integrity;
      return {
        checks: [
          source,
          integrity,
          guarded,
          response === 2 && guarded && verified,
        ],
        events: [
          source
            ? n + " reviews recorded · failing candidate rejected"
            : "Branch controls incomplete",
          verified
            ? n + " attestations matched"
            : "Promotion evidence incomplete",
          guarded
            ? "Canary stopped after 8 errors per 100 requests"
            : "Automatic stop unverified",
          response === 2 && guarded && verified
            ? "Known good artifact restored"
            : "Recovery drill pending",
        ],
      };
    },
  },
};
export type Drill = {
  first: boolean;
  second: boolean;
  third: boolean;
  traffic: number;
};
export const freshDrill = (): Drill => ({
  first: false,
  second: false,
  third: false,
  traffic: 10,
});
export function resolved(id: RoomId, d: Drill) {
  return (
    d.first &&
    d.second &&
    d.third &&
    (id === "agent" || id === "network" || d.traffic === 0)
  );
}
export type Session = {
  drill: Drill;
  version: 1;
  values: number[];
  passed: number;
  log: string[];
  load: number;
};
export const initial = (): Session => ({
  version: 1,
  drill: freshDrill(),
  values: Array(10).fill(0),
  passed: 0,
  log: [],
  load: 1,
});
export function decode(id: RoomId, raw: string): Session {
  const s: Session = JSON.parse(raw);
  if (
    !s.drill ||
    ![s.drill.first, s.drill.second, s.drill.third].every(
      (b) => typeof b === "boolean",
    ) ||
    !Number.isInteger(s.drill.traffic) ||
    s.drill.traffic < 0 ||
    s.drill.traffic > 100 ||
    s.drill.traffic % 5 !== 0 ||
    (s.drill.third && !resolved(id,s.drill)) ||
    (id==="pipeline" && s.drill.second && (!s.drill.first || s.drill.traffic!==0)) ||
    (s.passed === 4 && !resolved(id, s.drill)) ||
    s.version !== 1 ||
    !Array.isArray(s.values) ||
    s.values.length !== 10 ||
    s.values.some(
      (v, i) => !Number.isInteger(v) || v < 0 || v > (i === 9 ? 3 : 2),
    ) ||
    !Number.isInteger(s.load) ||
    s.load < 1 ||
    s.load > 10 ||
    !Array.isArray(s.log) ||
    s.log.length > 20 ||
    s.log.some((x) => typeof x !== "string" || x.length > 700) ||
    !Number.isInteger(s.passed) ||
    s.passed < 0 ||
    s.passed > 4 ||
    models[id].run(s.values, s.load).checks.slice(0, s.passed).includes(false)
  )
    throw Error("Invalid checkpoint");
  return s;
}
