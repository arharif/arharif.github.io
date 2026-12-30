import { useState } from "react";
import { incidents, dimensions } from "../../experiences/industry";
import { z } from "../studio/schema";
import { Steps } from "./Practice";
import { checkpoint } from "./engine";
import { Title, Metrics, Field, num, save, useDesk } from "./shared";
import { Topology } from "./Topology";
import { Training } from "./Labs";
import { Play, Pause, History, Download } from "lucide-react";
const roles = [
  "Incident Commander",
  "CISO",
  "SOC Analyst",
  "Business Continuity Manager",
] as const;
const run = z.object({
  id: z
    .number()
    .int()
    .min(0)
    .max(incidents.length - 1),
  role: z.enum(roles),
  mode: z.enum(["Guided", "Independent"]),
  started: z.boolean(),
  paused: z.boolean(),
  decisions: z
    .array(
      z.object({
        choice: z.number().int().min(0).max(2),
        reason: z.string().max(900),
        message: z.string().max(900),
      }),
    )
    .max(3),
});
type Run = z.infer<typeof run>;
const empty: Run = {
  id: 0,
  role: roles[0],
  mode: "Guided",
  started: false,
  paused: false,
  decisions: [],
};
const key = "x1:pro:crisis:v1";
const store = z.object({ current: run, archive: z.array(run) });
function read() {
  try {
    return store.parse(JSON.parse(localStorage.getItem(key) || "null"));
  } catch {
    return { current: empty, archive: [] as Run[] };
  }
}
export function Crisis() {
  const { link } = useDesk(),
    [state, S] = useState(read),
    [error, E] = useState(""),
    [archive, A] = useState(-1),
    [index, I] = useState(-1),
    [choice, C] = useState(0),
    [reason, R] = useState(""),
    [message, M] = useState(""),
    [confirm, K] = useState(false);
  const x = state.archive[archive] ?? state.current,
    { id, role, mode, decisions, started, paused } = x,
    scene = incidents[id],
    replay = index >= 0,
    path = decisions.map((v) => v.choice),
    history = Array.from({ length: path.length + 1 }, (_, i) =>
      checkpoint(id, path.slice(0, i)),
    );
  const step = replay ? index : path.length,
    now = history[step],
    done = step === 3,
    action = now.actions[choice],
    preview =
      !replay && !done && started ? checkpoint(id, [...path, choice]) : null,
    m = now.model;
  function write(current: Run, old = state.archive) {
    const value = { current, archive: old };
    S(value);
    try {
      localStorage.setItem(key, JSON.stringify(value));
      localStorage.setItem("x1:last-lab", "crisis");
      E("");
    } catch {
      E("Storage unavailable. Export the history before leaving.");
    }
  }
  function patch(v: Partial<Run>) {
    write({ ...x, ...v });
  }
  function reset() {
    write({ ...empty, id, role, mode }, [...state.archive, state.current]);
    I(-1);
    A(-1);
    C(0);
    R("");
    M("");
    K(false);
  }
  function apply() {
    if (!confirm || paused || done || replay || !reason.trim()) return;
    patch({ decisions: [...decisions, { choice, reason, message }] });
    K(false);
    C(0);
    R("");
    M("");
  }
  const rolesText = [
    "Coordinate response and protect service continuity.",
    "Challenge risk acceptance and identify notification criteria.",
    "Preserve evidence and establish a reliable timeline.",
    "Track dependencies and verify recovery capacity.",
  ][roles.indexOf(role)];
  const recommendation = [...now.scores]
    .map((n, i) => ({ name: dimensions[i], score: n }))
    .sort((a, b) => a.score - b.score)[0].name;
  const report = {
    scenario: scene[2],
    fictional: true,
    ...x,
    history: history.map(
      ({ log, minutes, backlog, remaining, inject, graph }) => ({
        log,
        minutes,
        backlog,
        remaining,
        inject,
        nodes: graph.nodes,
      }),
    ),
    evaluation:
      path.length === 3
        ? {
            scores: history[3].scores,
            dimensions,
            recovery: history[3].inject,
            unresolved: m.caution,
            review:
              dimensions[
                history[3].scores.indexOf(Math.min(...history[3].scores))
              ],
          }
        : null,
  };
  const header = (
    <>
      <Title
        title={replay ? "Decision review & replay" : scene[2]}
        sub={"Crisis Room · Fictional exercise · " + m.name}
      >
        <a className="btn" href={link("labs")}>
          Back to labs
        </a>
        {started && (
          <>
            <button onClick={() => save("exercise", report)}>
              <Download /> {path.length === 3 ? "Export report" : "Export log"}
            </button>
            {!replay && <button onClick={reset}>Archive & restart</button>}
            {!replay && !paused && decisions.length>0 && <button onClick={()=>{
              const prior=decisions.at(-1)!;
              if(!window.confirm("Revisit this decision? The current run will remain in the archive."))return;
              write({...x,decisions:decisions.slice(0,-1)},[...state.archive,x]);
              K(false);C(prior.choice);R(prior.reason);M(prior.message);
            }}>Revisit last decision</button>}
          </>
        )}
      </Title>
      <Steps crisis step={!started ? 0 : done ? 3 : step === 0 ? 1 : 2} />
      {error && <p role="alert">{error}</p>}
      {!!state.archive.length && (
        <details>
          <summary>Archived exercises · {state.archive.length}</summary>
          {state.archive.map((a, i) => (
            <button
              key={i}
              onClick={() => {
                A(i);
                I(a.decisions.length);
                K(false);
              }}
            >
              {incidents[a.id][2]} · Run {i + 1} · {a.decisions.length}{" "}
              decisions
            </button>
          ))}
          <button onClick={() => save("all-exercises", state)}>
            Export all
          </button>
        </details>
      )}
    </>
  );
  if (!started && !replay)
    return (
      <>
        {header}
        <div className="grid wide command-grid">
          <div>
            <section className="panel">
              <label>
                Scenario
                <select
                  value={id}
                  onChange={(e) => patch({ id: +e.target.value })}
                >
                  {incidents.map((s, i) => (
                    <option key={i} value={i}>
                      {s[2]}
                    </option>
                  ))}
                </select>
              </label>
              <p>{scene[3]}</p>
              <Metrics
                data={[
                  [m.limit + " min", "Service deadline"],
                  [m.rate + "/min", "Incoming " + m.unit],
                  [0, "Initial queue"],
                ]}
              />
            </section>
            <Topology
              key={id}
              nodes={now.graph.nodes}
              edges={now.graph.links}
            />
            <div className="note">
              <b>Objective</b>
              <p>
                Limit disruption, coordinate a response and verify recovery
                before the deadline. {m.caution}
              </p>
              Opening state includes the disruption. Time advances only when
              decisions are committed. The queue assumes constant arrivals and
              the original scenario’s first-action throughput. It does not model
              subsequent clearance.
            </div>
          </div>
          <aside className="panel">
            <h2>Your role</h2>
            {roles.map((v) => (
              <button
                className="entry"
                key={v}
                aria-pressed={v === role}
                onClick={() => patch({ role: v })}
              >
                {v}
              </button>
            ))}
            <p>{rolesText}</p>
            <Field
              name="Exercise mode"
              value={mode}
              options={["Guided", "Independent"]}
              set={(v) => patch({ mode: v as Run["mode"] })}
            />
            <button
              className="primary full"
              onClick={() => patch({ started: true })}
            >
              <Play /> Start exercise
            </button>
            <a href="/crisis-room/?classic=1" className="external">
              Original timed exercise & 3D view →
            </a>
          </aside>
        </div>
      </>
    );
  const prior = step ? history[step - 1] : null;
  return (
    <>
      {header}
      <Metrics
        data={[
          [now.minutes + " min", "Elapsed"],
          [
            Math.abs(now.remaining) + " min",
            now.remaining < 0 ? "Over deadline" : "Remaining",
          ],
          [num(now.backlog), "Current queue"],
          [now.flow + "%", "Service flow"],
        ]}
      />
      <div className="line spread">
        <b>
          {role} · {mode}
        </b>
        <div className="line">
          {replay ? (
            <button
              onClick={() => {
                I(-1);
                A(-1);
              }}
            >
              Return to exercise
            </button>
          ) : (
            <>
              <button
                onClick={() => {
                  I(step);
                  K(false);
                }}
              >
                <History /> Review checkpoints
              </button>
              {!done && (
                <button
                  onClick={() => {
                    patch({ paused: !paused });
                    K(false);
                  }}
                >
                  <Pause />
                  {paused ? "Resume" : "Pause"}
                </button>
              )}
            </>
          )}
        </div>
      </div>
      {replay && (
        <section className="panel">
          <h2>Replay timeline · {scene[2]}</h2>
          <div className="segments">
            {history.map((h, i) => (
              <button key={i} aria-pressed={i === step} onClick={() => I(i)}>
                T+{h.minutes} · {i ? "Decision " + i : "Start"}
              </button>
            ))}
          </div>
          <p>
            Only committed actions appear here. {3 - path.length} decisions
            pending.
          </p>
        </section>
      )}
      <div className="grid wide command-grid">
        <div>
          <Topology key={id} nodes={now.graph.nodes} edges={now.graph.links} />
          {preview && (
            <section className="panel">
              <h2>Projected queue · next {action.minutes} minutes</h2>
              <svg
                viewBox="0 0 600 120"
                role="img"
                aria-label={
                  "Forecast from " + now.backlog + " to " + preview.backlog
                }
              >
                <path
                  d="M32 8V94H570"
                  stroke="currentColor"
                  fill="none"
                  opacity=".48"
                />
                <path
                  d={
                    "M32 " +
                    (94 - (73 * now.backlog) / preview.backlog) +
                    "L570 21V94H32Z"
                  }
                  fill="#34cdbb"
                  opacity=".12"
                />
                <path
                  d={
                    "M32 " +
                    (94 - (73 * now.backlog) / preview.backlog) +
                    "L570 21"
                  }
                  stroke="#57e4cf"
                  strokeWidth="3"
                />
                <text x="32" y="114" fill="currentColor">
                  Now · {num(now.backlog)}
                </text>
                <text textAnchor="end" x="570" y="114" fill="currentColor">
                  T+{preview.minutes} · {num(preview.backlog)}
                </text>
              </svg>
            </section>
          )}
          <section className="panel">
            <h2>Incident timeline</h2>
            {history.slice(0, step + 1).map((h, i) => (
              <details key={i} open={i === step}>
                <summary>
                  T+{h.minutes} · {h.log.at(-1)?.label || "Disruption reported"}
                </summary>
                <p>
                  {h.inject} · Queue {num(h.backlog)}
                </p>
                {i > 0 && (
                  <>
                    <p>Rationale · {decisions[i - 1].reason}</p>
                    <p>
                      Coordination ·{" "}
                      {decisions[i - 1].message || "No message recorded"}
                    </p>
                    <p>{h.log.at(-1)?.lesson}</p>
                  </>
                )}
              </details>
            ))}
          </section>
        </div>
        <aside>
          {replay && (
            <section className="panel">
              <h2>Checkpoint · {step} / 3</h2>
              <p>{now.inject}</p>
              {prior && (
                <>
                  <h3>{now.log.at(-1)?.label}</h3>
                  <p>{decisions[step - 1].reason}</p>
                  <h3>Alternatives · not executed</h3>
                  {prior.actions.map(
                    (a, i) =>
                      i !== path[step - 1] && (
                        <p key={i}>
                          {a.label} · {a.minutes} min
                        </p>
                      ),
                  )}
                </>
              )}
              {!done && <p>Final evaluation unavailable at this checkpoint.</p>}
            </section>
          )}
          {done ? (
            <section className="panel">
              <h2>After-action report</h2>
              <h3>{now.inject}</h3>
              <p>
                {now.remaining < 0
                  ? "Deadline exceeded."
                  : "Decisions completed within the time budget."}{" "}
                Queue remains {num(now.backlog)} {m.unit}. {m.caution}
              </p>
              <p>
                Communications recorded ·{" "}
                {decisions.filter((v) => v.message.trim()).length}/3
              </p>
              {dimensions.map((d, i) => (
                <div className="entry" key={d}>
                  {d} · {now.scores[i]}/6{" "}
                  <small>{now.log.map((l) => l.points[i]).join(" + ")}</small>
                </div>
              ))}
              <p>
                Illustrative rubric · 0–2 points per decision. Rehearse the
                lowest scoring dimension next, starting with{" "}
                {recommendation.toLowerCase()}. Verify the backlog and
                outstanding notifications before closure.
              </p>
              <Training
                suggest={scene[8]}
                log={
                  scene[2] +
                  " · " +
                  role +
                  " · " +
                  now.minutes +
                  " min · " +
                  now.backlog +
                  " queued · " +
                  now.log.map((a) => a.label).join(" / ")
                }
              />
            </section>
          ) : (
            !replay &&
            preview && (
              <section className="panel">
                <h2>
                  Decision {step + 1} of 3 ·{" "}
                  {["Stabilise", "Coordinate", "Recover"][step]}
                </h2>
                <p>{now.inject}</p>
                {paused ? (
                  <p>Exercise paused. Resume to respond.</p>
                ) : (
                  <>
                    {now.actions.map((a, i) => (
                      <button
                        key={a.label}
                        className="entry"
                        aria-pressed={i === choice}
                        onClick={() => {
                          C(i);
                          K(false);
                        }}
                      >
                        {a.label} · +{a.minutes} min
                      </button>
                    ))}
                    <div className="note" aria-live="polite">
                      <b>Forecast · not applied</b>
                      <p>
                        {num(preview.backlog)} {m.unit} waiting ·{" "}
                        {Math.abs(preview.remaining)} min{" "}
                        {preview.remaining < 0 ? "over" : "left"}
                      </p>
                      {mode === "Guided" && (
                        <small>
                          {action.lesson} {rolesText}
                        </small>
                      )}
                    </div>
                    <Field
                      name="Decision rationale"
                      value={reason}
                      set={(v) => {
                        R(v);
                        K(false);
                      }}
                      max={900}
                    />
                    <Field
                      name="Stakeholder update / evidence"
                      value={message}
                      set={(v) => {
                        M(v);
                        K(false);
                      }}
                      max={900}
                    />
                    <button
                      className="primary full"
                      disabled={!reason.trim()}
                      onClick={() => (confirm ? apply() : K(true))}
                    >
                      {confirm ? "Confirm decision" : "Apply decision"}
                    </button>
                    {confirm && (
                      <button onClick={() => K(false)}>Cancel</button>
                    )}
                  </>
                )}
              </section>
            )
          )}
        </aside>
      </div>
    </>
  );
}
