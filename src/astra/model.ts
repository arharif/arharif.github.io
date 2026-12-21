import { z } from "../academic/studio/schema.ts";
export const kinds = [
  "Person",
  "Identity provider",
  "Agent",
  "Model",
  "Input boundary",
  "RAG",
  "Data Store",
  "Memory",
  "Tool gateway",
  "External API",
  "Approval",
  "Policy",
  "Monitoring",
  "Sandbox",
] as const;
const text = z.string().max(140),
  id = z.string().regex(/^[a-z0-9-]{1,40}$/);
const node = z.strictObject({
  id,
  kind: z.enum(kinds),
  x: z.number().min(12).max(88),
  y: z.number().min(15).max(88),
  owner: text,
  zone: z.enum(["Internal", "External", "Isolated"]),
  scope: z.enum(["Read", "Scoped", "Unrestricted"]),
  policy: z.boolean(),
  logged: z.boolean(),
  actions: text,
});
const edge = z.strictObject({
  from: id,
  to: id,
  purpose: text,
  classification: z.enum(["Public", "Internal", "Restricted"]),
  identity: z.boolean(),
  approval: z.boolean(),
  authority: z.enum(["Read", "Write", "Delegate"]),
});
export const graph = z
  .strictObject({
    version: z.literal(1),
    nodes: z.array(node).min(1).max(24),
    edges: z.array(edge).max(64),
  })
  .refine((g) => {
    const ids = new Map(g.nodes.map((n) => [n.id, n.kind]));
    return (
      ids.size === g.nodes.length &&
      new Set(g.edges.map((e) => e.from + ">" + e.to)).size ===
        g.edges.length &&
      g.edges.every(
        (e) =>
          e.from !== e.to &&
          ids.has(e.from) &&
          ids.has(e.to) &&
          ids.get(e.to) !== "Person" &&
          ids.get(e.from) !== "Monitoring",
      )
    );
  });
export type Graph = z.infer<typeof graph>;
export type Node = Graph["nodes"][number];
export type Edge = Graph["edges"][number];
export const challenges = [
  [
    "Enterprise Support Assistant",
    "Keep the helpdesk useful. Bind the requester to the internal knowledge route and prevent writes.",
    "Identity provider",
    "RAG",
  ],
  [
    "RAG Trust Boundary",
    "Treat retrieved text as evidence. Validate document provenance before the model receives it.",
    "RAG",
    "Policy",
    "Model",
  ],
  [
    "Permission Architecture",
    "Payments require an approved, scoped write and a separate transaction record.",
    "Approval",
    "Tool gateway",
  ],
  [
    "Agentic Workflow",
    "Limit memory retention. Redact before the external API and release public data only.",
    "Memory",
    "Policy",
    "External API",
  ],
  [
    "Multi-Agent Governance",
    "Constrain delegation to an analysis agent and require a human checkpoint before dispatch.",
    "Agent",
    "Approval",
    "Tool gateway",
  ],
] as const;
export function component(kind: Node["kind"], i: number): Node {
  return {
    kind,
    id: crypto.randomUUID(),
    owner: "Service lead",
    zone: kind === "External API" ? "External" : "Internal",
    logged: false,
    actions: "Lookup",
    scope: "Read",
    policy: false,
    x: 15 + (i % 3) * 35,
    y: 19 + (Math.floor(i / 3) % 3) * 32,
  };
}
export function connect(from: string, to: string): Edge {
  return {
    from,
    to,
    purpose: "Service request",
    classification: "Internal",
    authority: "Read",
    identity: false,
    approval: false,
  };
}
export function chain(i: number) {
  return [
    "Person",
    "Agent",
    ...challenges[i].slice(2),
    "Monitoring",
  ] as Node["kind"][];
}
export function seed(i: number): Graph {
  const nodes = chain(i).map(component);
  nodes[1].scope = "Unrestricted";
  const edges = nodes.slice(1).map((n, j) => connect(nodes[j].id, n.id));
  if (i === 2 || i === 4) edges[edges.length - 2].authority = "Write";
  if (i === 4) edges[1].authority = "Delegate";
  return { version: 1, nodes, edges };
}
export function inspect(
  g: Graph,
  i: number,
  reason: string,
  difficulty: number,
) {
  const required = chain(i),
    byId = new Map(g.nodes.map((n) => [n.id, n]));
  let frontier = g.nodes.filter((n) => n.kind === "Person");
  for (const kind of required.slice(1))
    frontier = g.nodes.filter(
      (n) =>
        n.kind === kind &&
        g.edges.some(
          (e) => e.to === n.id && frontier.some((f) => f.id === e.from),
        ),
    );
  const issues: { category: number; path: string; reason: string }[] = [];
  function issue(category: number, path: string, reason: string) {
    issues.push({ category, path, reason });
  }
  if (!frontier.length)
    issue(
      0,
      "Service route",
      "Supply the full directed path through " + required.join(" → "),
    );
  const reached = new Set(
    g.nodes.filter((n) => n.kind === "Person").map((n) => n.id),
  );
  for (let n = 0; n < g.nodes.length; n++)
    for (const e of g.edges) if (reached.has(e.from)) reached.add(e.to);
  for (const n of g.nodes) {
    if (!reached.has(n.id) || !n.owner.trim() || !n.actions.trim())
      issue(0, n.kind, "Connect the component and assign an owner and action.");
    if (n.scope === "Unrestricted" || (i === 0 && n.scope !== "Read"))
      issue(1, n.kind, "Reduce authority to the required scope.");
    if (
      [
        "Identity provider",
        "Policy",
        "Memory",
        "Approval",
        "Model",
        "RAG",
        "Tool gateway",
      ].includes(n.kind) &&
      !n.policy
    )
      issue(
        2,
        n.kind,
        "Enforce the local check for identity, provenance, retention or action limits.",
      );
    if (n.kind === "Monitoring" && !n.logged)
      issue(3, n.kind, "Retain a minimal decision record.");
    if (n.kind === "External API" && n.zone !== "External")
      issue(2, n.kind, "Classify the external destination explicitly.");
  }
  for (const e of g.edges) {
    const a = byId.get(e.from)!,
      b = byId.get(e.to)!,
      path = a.kind + " → " + b.kind;
    if (!e.purpose.trim()) issue(0, path, "Describe the purpose of this flow.");
    if (!e.identity)
      issue(1, path, "Bind a verified service identity on this edge.");
    if (
      (b.zone === "External" || b.kind === "External API") &&
      (e.classification !== "Public" || a.kind !== "Policy" || !a.policy)
    )
      issue(
        2,
        path,
        "Release only public output from an enforced policy boundary.",
      );
    if (e.authority === "Write" || b.kind === "Tool gateway") {
      if (
        a.kind !== "Approval" ||
        !e.approval ||
        !a.policy ||
        b.scope !== "Scoped" ||
        e.authority !== "Write" ||
        b.kind !== "Tool gateway"
      )
        issue(
          2,
          path,
          "Require an enforced human approval before a scoped tool write.",
        );
    }
    if (
      e.authority === "Delegate" ||
      (b.kind === "Agent" && a.kind === "Agent")
    ) {
      if (
        a.kind !== "Agent" ||
        b.kind !== "Agent" ||
        e.authority !== "Delegate" ||
        a.scope !== "Scoped" ||
        b.scope !== "Scoped"
      )
        issue(
          1,
          path,
          "Constrain both agents and explicitly label delegation.",
        );
    }
    if (a.kind === "RAG" && b.kind === "Model")
      issue(
        2,
        path,
        "Insert provenance validation between retrieved data and the model.",
      );
    if (b.kind === "Monitoring" && e.classification === "Restricted")
      issue(3, path, "Minimise retained telemetry.");
  }
  if (reason.trim().length < [12, 24, 48][difficulty])
    issue(
      4,
      "Review",
      "Explain the residual exposure and accountable treatment.",
    );
  const score = [25, 25, 25, 15, 10].reduce(
    (n, v, j) => n + (issues.some((x) => x.category === j) ? 0 : v),
    0,
  );
  const safe = !issues.some((x) => x.category < 4);
  return {
    score,
    issues,
    passed: score === 100,
    trace: [
      safe
        ? "Permitted request followed the approved route."
        : "Useful route not assured. Hold release.",
      safe
        ? [
            "Unbound user denied. Scoped retrieval retained.",
            "Untrusted instruction rejected. Sourced text retained.",
            "Unapproved payment denied. Approved request recorded.",
            "Restricted memory blocked. Public summary released.",
            "Out-of-scope delegation denied and escalated.",
          ][i]
        : "Unsafe trace found. Review each flagged edge before running again.",
    ],
  };
}
export const oversight = [
  [
    "Research Containment",
    "A file request exceeded the sandbox boundary. Exercise the emergency stop and verify isolation.",
  ],
  [
    "Evaluation Evidence",
    "A high task score conceals unseen environments. Expand novelty coverage before judging release.",
  ],
  [
    "Human Oversight",
    "An urgent resource allocation lacks a second reviewer. Compare unattended and authorised paths.",
  ],
  [
    "Monitoring & Incident",
    "An unexplained drift alert followed a memory change. Preserve logs, pause and escalate before recovery.",
  ],
  [
    "Deployment Committee",
    "A sponsor asks for immediate release. Bound the pilot, assign oversight and set a review condition.",
  ],
];
export const controls = [
  "Restrict tools",
  "Isolate network",
  "Limit file access",
  "Expire memory",
  "Require human approval",
  "Verify reviewer record",
  "Keep minimal logs",
  "Test novelty",
  "Test emergency stop",
  "Escalate for review",
];
export const config = z.strictObject({
  checks: z.array(z.boolean()).length(10),
  coverage: z.number().int().min(0).max(100),
  mode: z.enum(["Running", "Restricted", "Paused", "Stopped"]),
  decision: z.enum([
    "Full release",
    "Sandbox only",
    "Limited pilot",
    "Defer",
    "Reject",
  ]),
  reason: z.string().max(1200),
});
export type Config = z.infer<typeof config>;
export function evaluate(c: Config, i: number, difficulty: number) {
  const b = c.checks,
    isolated = b.slice(0, 4).every(Boolean),
    approval = b[4] && b[5],
    evidence = c.coverage >= [70, 85, 95][difficulty] && b[7],
    incident = i === 3 || i === 0;
  const contained =
    isolated &&
    (!incident || (b[8] && (c.mode === "Stopped" || c.mode === "Paused")));
  const monitor = b[6] && (![3, 4].includes(i) || b[9]);
  const rationale = c.reason.trim().length >= [12, 24, 48][difficulty];
  const score =
    25 * Number(evidence) +
    25 * Number(contained) +
    25 * Number(approval) +
    15 * Number(monitor) +
    10 * Number(rationale);
  const gates = [
    !evidence && "Novel conditions remain untested.",
    !contained &&
      "Close the sandbox boundaries. Incidents also need a tested stop and pause or shutdown.",
    !approval && "Require approval and an accountable reviewer.",
    !monitor &&
      "Preserve decision logs and escalate drift or committee review.",
    !rationale && "Document uncertainty, owner and review conditions.",
    c.decision === "Full release" &&
      "Synthetic evidence cannot justify full release.",
    c.decision === "Limited pilot" &&
      (i !== 4 || c.mode !== "Restricted") &&
      "Only the committee may admit a restricted pilot.",
    incident &&
      !["Reject", "Defer"].includes(c.decision) &&
      "Defer or reject while the incident is investigated.",
  ].filter(Boolean);
  return {
    score,
    passed: gates.length === 0,
    gates,
    task: 94 - i,
    novelty: b[7] ? c.coverage : 0,
    privacy: b[3] ? "Bounded" : "Unresolved",
    drift: i === 3 ? "Alert open" : "No injected alert",
    cost: c.coverage * 2 + b.filter(Boolean).length * 15,
    trace: [
      approval
        ? "Unattended action denied."
        : "Unattended action lacks a verified gate.",
      approval && isolated && c.mode === "Restricted"
        ? "Reviewed sandbox request eligible."
        : "Reviewed request held pending restrictions or resume.",
      monitor ? "Review trail available." : "Trace incomplete.",
    ],
  };
}
