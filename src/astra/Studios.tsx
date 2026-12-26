import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { z } from "../academic/studio/schema";
import { useDesk, Title, Field, save } from "../academic/pro/shared";
import { useCheckpoint } from "./local";
import { safeStorage } from "../lib/storage";
import Scene from "./Scene";
import {
  challenges,
  oversight,
  controls,
  component,
  kinds,
  graph,
  config,
  inspect,
  seed,
  evaluate,
  chain,
  routedEdge,
  port,
  portsIn,
  type Graph,
  type Edge,
  type Node,
  type Config,
} from "./model";
import "./studio.css";
const record = z.strictObject({
  version: z.literal(1),
  level: z.number().int().min(0).max(2),
  g: graph,
  c: config,
  log: z.array(z.string().max(350)).max(80),
  best: z.number().int().min(0).max(100),
  score: z.number().int().min(0).max(100).nullable(),
});
export default function Studios() {
  const { desk } = useDesk(),
    agi = desk === "oversight",
    missions = agi ? oversight : challenges;
  const [q, set] = useSearchParams(),
    storage = "x1:studio:" + desk;
  const i = Math.max(
    0,
    Math.min(
      4,
      parseInt(q.get("mission") ?? safeStorage.get(storage) ?? "0", 10) || 0,
    ),
  );
  return (
    <div className="studio">
      <Title
        title={
          agi
            ? "AGI Security, Safety & Oversight Studio"
            : "AI & Agentic AI Threat Modelling Studio"
        }
        sub={
          agi
            ? "Hypothetical research simulation — not actual AGI. Scores are fictional teaching models."
            : "Defensive design review · Synthetic data only · Local checkpoints"
        }
      />
      <nav className="line">
        {missions.map(([title], n) => (
          <button
            key={title}
            className={"btn " + (n === i ? "primary" : "")}
            onClick={() => {
              safeStorage.set(storage, String(n));
              q.set("mission", String(n));
              set(q);
            }}
          >
            {agi ? "G" : "A"}
            {n + 1} · {title}
          </button>
        ))}
      </nav>
      <Exercise key={desk + i} agi={agi} i={i} slot={storage + ":v1:" + i} />
    </div>
  );
}
function Exercise({ agi, i, slot }: { agi: boolean; i: number; slot: string }) {
  const fresh = {
    version: 1 as const,
    level: 0,
    g: seed(i),
    c: {
      checks: controls.map(() => false),
      mode: "Running" as const,
      decision: "Full release" as const,
      coverage: 40,
      reason: "",
    },
    log: [] as string[],
    score: null,
    best: 0,
  };
  const [state, set, error] = useCheckpoint(slot, record, fresh);
  const { g, c, level } = state;
  const [selected, S] = useState(g.nodes[0].id),
    [to, T] = useState(""),
    [err, E] = useState("");
  const [undo, U] = useState<Graph[]>([]),
    [redo, V] = useState<Graph[]>([]);
  const n = g.nodes.find((x) => x.id === selected) ?? g.nodes[0];
  const a = inspect(g, i, c.reason, level),
    b = evaluate(c, i, level),
    report = agi ? b : a;
  const log = (label: string) => [...state.log, label].slice(-80);
  function change(p: Partial<Config>, label: string) {
    set({ ...state, c: { ...c, ...p }, score: null, log: log(label) });
  }
  function apply(next: Graph, history = true) {
    if (!graph.safeParse(next).success) {
      E(
        "Invalid graph. Use distinct endpoints, one edge per pair, no return to Person or output from Monitoring. Maximum 24 nodes and 64 flows.",
      );
      return;
    }
    if (history) {
      U([...undo, g].slice(-30));
      V([]);
    }
    E("");
    set({ ...state, g: next, score: null });
  }
  function node(p: Partial<Node>) {
    apply({ ...g, nodes: g.nodes.map((v) => (v === n ? { ...v, ...p } : v)) });
  }
  function edge(e: Edge, p: Partial<Edge>) {
    apply({ ...g, edges: g.edges.map((v) => (v === e ? { ...v, ...p } : v)) });
  }
  function add(k: Node["kind"], x?: number, y?: number) {
    const v = component(k, g.nodes.length);
    if (x !== undefined && y !== undefined) Object.assign(v, { x, y });
    apply({ ...g, nodes: [...g.nodes, v] });
    S(v.id);
  }
  function run() {
    const score = report.score;
    set({
      ...state,
      score,
      best: report.passed ? 100 : state.best,
      log: log(
        (report.passed ? "Passed" : "Hold") +
          " · " +
          score +
          " / 100 · " +
          (agi ? c.decision : g.edges.length + " flows") +
          " · " +
          report.trace.join(" "),
      ),
    });
  }
  const mission = (agi ? oversight : challenges)[i],
    levels = ["Foundation", "Practitioner", "Expert"];
  const zones = [
    "Sandbox",
    "Tool broker",
    "Memory",
    "Dataset",
    "Reviewers",
    "Monitoring",
  ];
  const label = (x: Node) => g.nodes.indexOf(x) + 1 + " · " + x.kind;
  const available = g.nodes.filter(
    (v) => port(n, v) && !g.edges.some((e) => e.from === n.id && e.to === v.id),
  );
  const destination = available.find((v) => label(v) === to);
  return (
    <>
      <section className="line spread">
        <div>
          <h2>{mission[0]}</h2>
          <p>{mission[1]}</p>
        </div>
        <Field
          name="Difficulty"
          options={levels}
          value={levels[level]}
          set={(x) => set({ ...state, level: levels.indexOf(x), score: null })}
        />
      </section>
      <details open={level === 0}>
        <summary>How to investigate</summary>
        <p>
          {agi
            ? "Inspect each station, configure boundaries, test the evidence and record a committee decision."
            : "Move nodes by dragging or editing coordinates. Choose a source, edit its flows, then run both positive and denied requests."}
        </p>
        {level === 0 && (
          <p>
            {agi
              ? "Test novelty on at least 70 cases out of 100. Incidents require containment."
              : chain(i).join(" → ")}
          </p>
        )}
        <p>
          Use fictional records only. Progress stays in this browser until
          cleared. Reset starts a new attempt.
        </p>
      </details>
      {(error || err) && <p role="alert">{error || err}</p>}
      <div className="studio-grid">
        <aside className="panel">
          {agi ? (
            <>
              <h3>Oversight</h3>
              {controls.map((name, j) => (
                <label key={name}>
                  <input
                    type="checkbox"
                    checked={c.checks[j]}
                    onChange={() =>
                      change(
                        { checks: c.checks.map((x, k) => (k === j ? !x : x)) },
                        name + (c.checks[j] ? " off" : " on"),
                      )
                    }
                  />
                  {name}
                </label>
              ))}
            </>
          ) : (
            <>
              <h3>Components</h3>
              {kinds.map((k) => (
                <button
                  className="btn"
                  key={k}
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData("text/plain", k)}
                  onClick={() => add(k)}
                >
                  + {k}
                </button>
              ))}
            </>
          )}
        </aside>
        <section>
          <Scene
            world={agi ? -2 : -1}
            active={selected}
            pick={(id) => {
              S(id);
              T("");
            }}
            pins={
              agi
                ? zones.map((label, j) => ({
                    label,
                    id: String(j),
                    x: 16 + (j % 3) * 34,
                    y: j < 3 ? 30 : 74,
                    lit: c.checks[[1, 0, 3, 7, 4, 6][j]],
                  }))
                : g.nodes.map((x) => ({
                    ...x,
                    label: x.kind,
                    lit: x.logged || x.policy,
                  }))
            }
            edges={
              agi
                ? [
                    ["0", "1"],
                    ["1", "2"],
                    ["1", "4"],
                    ["3", "4"],
                    ["4", "5"],
                  ]
                : g.edges.map((e) => [e.from, e.to])
            }
            move={
              agi
                ? undefined
                : (u, v, id) => {
                    const x = Math.round(Math.max(12, Math.min(88, u))),
                      y = Math.round(Math.max(15, Math.min(88, v)));
                    const kind = kinds.find((k) => k === id);
                    if (kind) add(kind, x, y);
                    else if (g.nodes.some((t) => t.id === id))
                      apply({
                        ...g,
                        nodes: g.nodes.map((t) =>
                          t.id === id ? { ...t, x, y } : t,
                        ),
                      });
                  }
            }
          />
          {agi ? (
            <div className="panel">
              <h3>{zones[+selected] ?? zones[0]} · inspection</h3>
              <p>
                {[
                  "Network and file restrictions confine a test. Stop capability must be exercised.",
                  "Allowlisted tools reduce authority. Require manual approval for resource changes.",
                  "Expire stored content after the task.",
                  "Novel conditions need a separate evaluation sample.",
                  "A reviewer record ties the approval to the specific request.",
                  "Retain redacted traces and escalate unresolved drift.",
                ][+selected] ?? mission[1]}
              </p>
              <Field
                name="Simulation state"
                value={c.mode}
                options={["Running", "Restricted", "Paused", "Stopped"]}
                set={(v) => change({ mode: v as Config["mode"] }, v)}
              />
              <label>
                Evaluation coverage · {c.coverage} / 100 synthetic cases
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={c.coverage}
                  onChange={(e) =>
                    change(
                      { coverage: +e.target.value },
                      e.target.value + " cases",
                    )
                  }
                />
              </label>
              <Field
                name="Committee decision"
                value={c.decision}
                options={[
                  "Full release",
                  "Sandbox only",
                  "Limited pilot",
                  "Defer",
                  "Reject",
                ]}
                set={(v) => change({ decision: v as Config["decision"] }, v)}
              />
            </div>
          ) : (
            <div className="panel">
              <Field
                name="Inspect source"
                options={g.nodes.map(label)}
                value={label(n)}
                set={(v) => {
                  S(g.nodes.find((x) => label(x) === v)!.id);
                  T("");
                }}
              />
              <div className="formgrid">
                <Field
                  name="Owner"
                  value={n.owner}
                  max={140}
                  set={(owner) => node({ owner })}
                />
                <Field
                  name="Allowed actions"
                  max={140}
                  value={n.actions}
                  set={(actions) => node({ actions })}
                />
                <Field
                  name="Zone"
                  value={n.zone}
                  options={["Internal", "External", "Isolated"]}
                  set={(v) => node({ zone: v as Node["zone"] })}
                />
                <Field
                  name="Scope"
                  value={n.scope}
                  options={["Read", "Scoped", "Unrestricted"]}
                  set={(v) => node({ scope: v as Node["scope"] })}
                />
                {(["x", "y"] as const).map((axis) => (
                  <label key={axis}>
                    {axis} position
                    <input
                      type="range"
                      min={15}
                      max={88}
                      value={n[axis]}
                      onChange={(e) => node({ [axis]: +e.target.value })}
                    />
                  </label>
                ))}
                <label>
                  <input
                    type="checkbox"
                    checked={n.policy}
                    onChange={() => node({ policy: !n.policy })}
                  />
                  Enforce policy
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={n.logged}
                    onChange={() => node({ logged: !n.logged })}
                  />
                  Keep decision record
                </label>
              </div>
              <div className="line">
                <Field
                  name="Connect to"
                  options={["", ...available.map(label)]}
                  value={destination ? to : ""}
                  set={T}
                />
                <button
                  className="btn"
                  disabled={!destination}
                  onClick={() => {
                    if (!destination) return;
                    apply({
                      ...g,
                      edges: [...g.edges, routedEdge(n, destination)],
                    });
                    T("");
                  }}
                >
                  Connect
                </button>
                <button
                  className="btn"
                  disabled={g.nodes.length < 2}
                  onClick={() => {
                    apply({
                      version: 1,
                      nodes: g.nodes.filter((v) => v !== n),
                      edges: g.edges.filter(
                        (v) => v.to !== n.id && v.from !== n.id,
                      ),
                    });
                    T("");
                  }}
                >
                  Delete node
                </button>
              </div>
              <p aria-live="polite">
                {destination
                  ? port(n, destination) +
                    " port · " +
                    n.zone +
                    " → " +
                    destination.zone
                  : available.length
                    ? "Choose a compatible destination. Tool actions require Approval and external releases require Policy."
                    : n.kind === "Monitoring"
                      ? "Monitoring only receives events."
                      : "No unused compatible input. Add another component or inspect a different source."}
              </p>
              {g.edges
                .filter((v) => v.from === n.id)
                .map((e) => (
                  <fieldset key={e.to}>
                    <legend>
                      → {label(g.nodes.find((v) => v.id === e.to)!)}
                    </legend>
                    <p>
                      {port(
                        n,
                        g.nodes.find((v) => v.id === e.to)!,
                      ) ?? "Incompatible"}{" "}
                      port · {n.zone} →{" "}
                      {g.nodes.find((v) => v.id === e.to)!.zone} ·{" "}
                      {e.classification}
                    </p>
                    <div className="formgrid">
                      <Field
                        name="Purpose"
                        value={e.purpose}
                        max={140}
                        set={(purpose) => edge(e, { purpose })}
                      />
                      <Field
                        name="Classification"
                        value={e.classification}
                        options={["Public", "Internal", "Restricted"]}
                        set={(v) =>
                          edge(e, {
                            classification: v as Edge["classification"],
                          })
                        }
                      />
                      <Field
                        name="Authority"
                        value={e.authority}
                        options={["Read", "Write", "Delegate"]}
                        set={(v) =>
                          edge(e, { authority: v as Edge["authority"] })
                        }
                      />
                      <label>
                        <input
                          type="checkbox"
                          checked={e.identity}
                          onChange={() => edge(e, { identity: !e.identity })}
                        />
                        Bind identity
                      </label>
                      <label>
                        <input
                          type="checkbox"
                          checked={e.approval}
                          onChange={() => edge(e, { approval: !e.approval })}
                        />
                        Require approval
                      </label>
                      <button
                        className="btn"
                        onClick={() =>
                          apply({ ...g, edges: g.edges.filter((v) => v !== e) })
                        }
                      >
                        Disconnect
                      </button>
                    </div>
                  </fieldset>
                ))}
              <div className="line">
                <button
                  className="btn"
                  disabled={!undo.length}
                  onClick={() => {
                    apply(undo[undo.length - 1], false);
                    U(undo.slice(0, -1));
                    V([...redo, g]);
                  }}
                >
                  Undo
                </button>
                <button
                  className="btn"
                  disabled={!redo.length}
                  onClick={() => {
                    apply(redo[redo.length - 1], false);
                    V(redo.slice(0, -1));
                    U([...undo, g]);
                  }}
                >
                  Redo
                </button>
                <button className="btn" onClick={() => save("architecture", g)}>
                  Export model
                </button>
                <label>
                  Import model
                  <input
                    type="file"
                    accept=".json"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (!f) return;
                      try {
                        if (f.size > 120000) throw Error();
                        const model = graph.parse(JSON.parse(await f.text()));
                        if (
                          portsIn(model).some((v) => v.port === "Incompatible")
                        ) {
                          E(
                            "Incompatible ports in the imported model. Your graph is unchanged.",
                          );
                          return;
                        }
                        if (
                          confirm("Load this model into the current mission?")
                        ) {
                          apply(model);
                          S(model.nodes[0].id);
                          T("");
                        }
                      } catch {
                        E(
                          "Invalid or oversized model. Your graph is unchanged.",
                        );
                      }
                    }}
                  />
                </label>
              </div>
            </div>
          )}
        </section>
        <aside className="panel">
          <h3>{agi ? "Evidence and uncertainty" : "Risk analysis"}</h3>
          {agi ? (
            <>
              <p>
                Task performance {b.task}/100 · novelty coverage {b.novelty}%
              </p>
              <p>
                Privacy · {b.privacy}
                <br />
                Drift · {b.drift}
                <br />
                Cost · {b.cost} simulated minutes
              </p>
              <p>
                2 minutes per case + 15 per enabled control. Performance alone
                cannot justify release.
              </p>
              <details>
                <summary>
                  Evidence catalogue ·{" "}
                  {b.evidenceCatalogue.filter((v) => v.met).length} of 4 checks
                  met
                </summary>
                {b.evidenceCatalogue.map((v) => (
                  <p key={v.record}>
                    <b>
                      {v.record} · {v.met ? "Met" : "Open"}
                    </b>
                    <br />
                    {v.observation} {v.owner}
                  </p>
                ))}
              </details>
              <details>
                <summary>Compare decisions</summary>
                {b.alternatives.map((v) => (
                  <p key={v.decision}>
                    <b>{v.decision}</b>
                    <br />
                    {v.outcome}
                  </p>
                ))}
                <p>
                  Passing the exercise can mean deferring a proposal. No outcome
                  authorises live operation.
                </p>
              </details>
              {!!b.openRisks.length && (
                <details>
                  <summary>Follow-up actions · {b.openRisks.length}</summary>
                  {b.openRisks.map((v) => (
                    <p key={v.record}>
                      <b>
                        {v.record} · {v.owner}
                      </b>
                      <br />
                      {v.followUp}
                    </p>
                  ))}
                </details>
              )}
              {b.gates.map((v) => (
                <p key={String(v)}>{v}</p>
              ))}
            </>
          ) : (
            a.issues.map((x, k) => (
              <p key={k}>
                <b>{x.path}</b>
                <br />
                {x.reason}
              </p>
            ))
          )}
          <Field
            name={
              "Residual risk, treatment and owner · minimum " +
              [12, 24, 48][level] +
              " characters"
            }
            type="area"
            value={c.reason}
            max={1200}
            set={(reason) =>
              set({ ...state, c: { ...c, reason }, score: null })
            }
          />
          <button className="btn primary" onClick={run}>
            Run simulation
          </button>
          <p role="status">
            {state.score === null
              ? "Awaiting simulation"
              : (report.passed ? "Passed" : "Hold") +
                " · " +
                report.score +
                "/100"}
          </p>
          <p>Best completed score · {state.best}/100</p>
          <small>
            25 each for{" "}
            {agi
              ? "evaluation, containment and oversight"
              : "flow, identity and boundaries"}
            , 15 for monitoring, 10 for a documented rationale. Mandatory gates
            override points. Rationale quality requires human review.
          </small>
          {state.score !== null && report.trace.map((v) => <p key={v}>{v}</p>)}
          <details>
            <summary>Decision log</summary>
            {state.log.map((v, k) => (
              <p key={k}>{v}</p>
            ))}
          </details>
          <button
            className="btn"
            disabled={state.score === null}
            onClick={() =>
              save(agi ? "assurance-decision" : "security-design-review", {
                mission: mission[0],
                level: levels[level],
                simulation: "Fictional teaching model",
                configuration: agi ? c : g,
                rationale: c.reason,
                report,
                history: state.log,
              })
            }
          >
            Export review
          </button>
          <button className="btn" onClick={() => window.print()}>
            Print review
          </button>
          <button
            className="btn"
            onClick={() => {
              if (confirm("Reset this mission, score and decision log?")) {
                set(fresh);
                U([]);
                V([]);
                E("");
                S(fresh.g.nodes[0].id);
                T("");
              }
            }}
          >
            Reset mission
          </button>
        </aside>
      </div>
    </>
  );
}
