import {CasePin} from "@/academic/campus/CasePin"
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowUpRight, Clock, TrendingUp, ArrowRight, TriangleAlert, Timer, RotateCcw } from "lucide-react";
import { industries, incidents, dimensions, options, outcome, disruption } from "./industry";
import { useFinish } from "./Progress";
import { download } from "./storage";
import { Picker, Metrics, indexOf } from "./ui";
import MapView from "@/academic/hybrid/Map";
import { artwork, assessment } from "@/academic/hybrid/Desk";
import { Lever, Trend } from "@/academic/hybrid/Widgets";
import { topology } from "@/academic/hybrid/topology";

export function Twins() {
  const [query, change] = useSearchParams();
  const id = indexOf(query.get("id"), industries.length);
  const [node, interrupt] = useState(indexOf(query.get("node") ?? "2", 4)),
    [selected, inspect] = useState(node);
  const [demand, load] = useState(100),
    [delay, wait] = useState(5),
    [backup, route] = useState(true);
  const m = industries[id],
    repair = disruption(id, node, demand, delay, false),
    alternate = disruption(id, node, demand, delay, true);
  const current = backup ? alternate : repair;
  function select(n: number) {
    inspect(n);
    if (n < 4) interrupt(n);
  }
  function set(i: number) {
    const p = new URLSearchParams(query);
    p.set("id", String(i));
    p.set("node", String(node));
    change(p);
    inspect(node);
  }
  useEffect(() => {
    const n = indexOf(query.get("node") ?? "2", 4);
    interrupt(n);
    inspect(n);
  }, [query]);
  const state = {
    sector: id,
    demand,
    fault: node,
    flow: current.available,
    alternate: backup && !current.safety,
    restored: false,
    hold: current.safety,
  };
  return (
    <>
      <CasePin step={3} sector={id} body={[m.name,m.systems[node],demand+"% demand",delay+" min delay","Repair "+repair.total+" min","Alternate "+alternate.total+" min",current.safety?"Safety hold":backup?"Alternate selected":"Repair selected"].join(" · ")}/>
      <Picker
        label="Industry"
        items={industries.map((m, i) => (i === 2 ? "Manufacturing · Industrial OT" : m.name))}
        value={id}
        set={set}
      />
      <div className="hx-sectors">
        {["Banking", "Oil & gas", "Manufacturing", "Telecom", "Healthcare", "Cloud"].map((label, i) => (
          <button key={label} aria-pressed={id === i} onClick={() => set(i)}>
            <img width="320" height="320" src={artwork(i, true)} alt="" />
            {label}
          </button>
        ))}
      </div>
      <div className="xp-split hx-console">
        <div className="hx-stack">
          <MapView state={state} selected={selected} select={select} />
          <div className="hx-box hx-pad">
            <h2>Interrupt a component</h2>
            <p>
              Select one of the four primary services to interrupt it. Select a reserve to inspect its role.
              The map shows capacity after the switch window.
            </p>
            <Lever label="Incoming demand" value={demand} set={load} min={50} max={150} step={5} unit="%" />
            <Lever label="Response delay" value={delay} set={wait} max={40} unit="min" />
            <button
              onClick={() => {
                load(100);
                wait(5);
                select(2);
                route(true);
              }}
            >
              Reset comparison
            </button>
          </div>
        </div>
        <aside className="hx-stack">
          <div className="hx-box hx-pad">
            <h2>Recovery comparison</h2>
            <p>
              Fictional service · {(m.rate * demand) / 100} {m.unit}/min · {m.limit} min to restore capacity
            </p>
            <p className="hx-caution">{m.caution}</p>
            {[repair, alternate].map((r, i) => (
              <button key={i} className="hx-option" aria-pressed={backup === !!i} onClick={() => route(!!i)}>
                <strong>{i ? "Alternate path" : "Repair in place"}</strong>
                <span>
                  {r.available}% capacity · {r.missed.toLocaleString("en-US")} waiting
                </span>
                <progress aria-label="Minutes to clear" max={repair.total} value={r.total} />
                <span>
                  Repair {r.repair} + drain {r.drain} = {r.total} min
                </span>
                {r.safety && <span>Safety hold overrides both routes.</span>}
              </button>
            ))}
            <p role="status">
              {repair.repair <= m.limit ? "Within" : "Outside"} the restoration objective.{" "}
              {repair.total === alternate.total
                ? "No time saved by switching."
                : "Switching clears the queue " + (repair.total - alternate.total) + " min sooner."}
            </p>
            <Link to={"/crisis-room?id=" + incidents.findIndex((c) => c[0] === id)}>
              Practise this industry →
            </Link>
          </div>
          <details className="hx-box hx-pad">
            <summary>How the queue grows</summary>
            <p>
              {m.rate} {m.unit}/min at full demand. Allow {delay} min delay plus {m.times[node]} min repair.
              The primary path handles {repair.available}% of demand. A safe alternate takes 10 minutes after
              response to reach 70%. Unserved work accumulates, rounded up. After repair, spare capacity is
              half the nominal rate. Reserve links illustrate dependencies and share the same alternate
              capacity.
            </p>
          </details>
        </aside>
      </div>
    </>
  );
}

export function Crisis() {
  const [params, change] = useSearchParams();
  const id = indexOf(params.get("id"), incidents.length);
  return (
    <Round
      key={id}
      id={id}
      set={(n) => {
        const p = new URLSearchParams(params);
        p.set("id", String(n));
        change(p);
      }}
    />
  );
}
const objectives = [
  "Keep payments moving and settle before cutoff.",
  "Restore readable care records for ward teams.",
  "Recover every import without duplicate jobs.",
  "Keep terminal bookings consistent and safe.",
  "Contain excess privileges and maintain support.",
  "Verify safe line conditions before any restart.",
  "Maintain priority calls across both towns.",
  "Stop misdirected records and verify identities.",
];
function Round({ id, set }: { id: number; set: (n: number) => void }) {
  const [sector, fault, title, context, , , event, , ref] = incidents[id];
  const [path, change] = useState<number[]>([]),
    [choice, choose] = useState(0),
    [timed, toggle] = useState(false),
    [left, tick] = useState(90);
  const [selected, inspect] = useState<number>(fault),
    [previous, pin] = useState<number[]>();
  const { finish, notice } = useFinish("Master", id);
  const { log, minutes, scores, backlog, model: m } = outcome(id, path);
  const done = path.length === 3,
    step = path.length,
    old = previous && outcome(id, previous);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!timed || done) return;
    const timer = setInterval(() => tick((t) => Math.max(0, t - 1)), 1000);
    return () => clearInterval(timer);
  }, [timed, done, step]);
  function apply() {
    if (done) return;
    change([...path, choice]);
    choose(0);
    tick(90);
    if (step === 2) finish();
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true });
      if (matchMedia("(max-width:950px)").matches)
        heading.current?.closest("section")?.scrollIntoView({ block: "start" });
    });
  }
  function reset() {
    if (done) pin(path);
    change([]);
    choose(0);
    tick(90);
    inspect(fault);
    requestAnimationFrame(() => heading.current?.focus());
  }
  const actions = options(id, path);
  const hold = (sector === 2 && path[2] !== 0) || path[2] === 2;
  const restored = path[2] === 0;
  const alternate = !hold && !restored && ((!done && path[0] === 2) || path[2] === 1);
  const flow = hold ? 0 : restored ? 100 : path[2] === 1 ? 35 : ([0, 60, 35][path[0]] ?? 0);
  const state = { sector, fault, flow, alternate, restored, hold };
  const timeline = Array.from({ length: step + 1 }, (_, i) => outcome(id, path.slice(0, i)));
  const result = hold
    ? sector === 2
      ? "Safety hold remains until signed clearance."
      : "The service remains on hold."
    : restored
      ? "Recovery authorised subject to verification."
      : "Limited service only. Confirm full recovery separately.";
  const prompts = [
    context,
    path[0] === 0 ? "Containment is holding. Management asks how long the interruption can last." : event,
    (path[1] === 0
      ? "The incident lead requests release criteria. "
      : "The board has no formal decision log yet. ") + m.caution,
  ];
  const projected = actions.map((_, i) => outcome(id, [...path, i]));
  const chart = step ? timeline : [timeline[0], projected[choice]];
  const debrief = [
    "Fictional X1 exercise",
    title,
    context,
    objectives[id],
    result,
    "NIST CSF 2.0 · " + ref,
    "Initially 0 min / 0 queued · budget " + m.limit + " min",
    ...log.map(
      (o, i) => o.label + " · " + o.minutes + " min · " + o.lesson + " · queue " + timeline[i + 1].backlog,
    ),
    minutes + " min / " + backlog + " queued",
    ...dimensions.map((d, i) => d + " " + scores[i] + "/6"),
    "Constant arrivals. Simulated exposure only. Check the queue separately after release.",
  ].join("\n");
  return (
    <>
      <CasePin sector={sector} step={2} body={done?[title,...log.map(o=>o.label+" · "+o.minutes+" min"),minutes+" min total · "+backlog+" waiting",result].join("\n"):""}/>
      <label className="xp-picker hx-scenario">
        Scenario
        <select
          aria-label="Fictional scenario"
          value={id}
          onChange={(e) => {
            if (!step || done || confirm("Leave the current run and start another scenario?"))
              set(Number(e.target.value));
          }}
        >
          {incidents.map((item, i) => (
            <option key={i} value={i}>
              {item[2]}
            </option>
          ))}
        </select>
        <span>
          <strong>Objective</strong> {objectives[id]} <b>{m.limit} min</b>
        </span>
      </label>
      <div className="xp-split hx-console">
        <div className="hx-stack hx-observe">
          <MapView state={state} selected={selected} select={inspect} />
          <div className="hx-lower">
            <section className="hx-box hx-pad">
              <h2>
                <Clock />
                Incident timeline
              </h2>
              <ol className="hx-log">
                <li>
                  <b>T+0</b> {context}
                </li>
                {log.map((o, i) => (
                  <li key={i}>
                    <b>T+{timeline[i + 1].minutes}</b> {o.lesson}{" "}
                    {timeline[i + 1].backlog.toLocaleString("en-US")} waiting.
                  </li>
                ))}
                <li>
                  <b>{minutes > m.limit ? "Deadline passed" : "T+" + m.limit}</b> Service objective
                  {minutes > m.limit ? " · T+" + m.limit : ""}
                </li>
              </ol>
            </section>
            <section className="hx-box hx-pad">
              <h2>
                <TrendingUp />
                {step ? "Queue history" : "Queue forecast"}
              </h2>
              <Trend
                amber
                values={chart.map((v) => v.backlog)}
                labels={chart.map((v, i) => (!step && i ? "If applied" : "T+" + v.minutes))}
                unit={m.unit}
              />
              <Metrics
                items={[
                  ["Elapsed", minutes + " min"],
                  ["Queued", backlog.toLocaleString("en-US")],
                  [minutes > m.limit ? "Over by" : "Remaining", Math.abs(m.limit - minutes) + " min"],
                ]}
              />
              <small>
                {m.unit} · {m.rate}/min · fictional exercise
              </small>
            </section>
          </div>
        </div>
        <section className="xp-panel hx-decide">
          <div className="hx-step">
            <b>{done ? "Exercise complete" : "Decision " + (step + 1) + " of 3"}</b>
            <span>
              {[0, 1, 2].map((i) => (
                <i key={i} data-on={i <= step} />
              ))}
            </span>
          </div>
          <h2 tabIndex={-1} ref={heading}>
            {
              ["Stabilise operations", "Communicate impact", "Authorise recovery", "Performance debrief"][
                step
              ]
            }
          </h2>
          {!done ? (
            <>
              <p aria-live="polite">
                {step > 0 && log[step - 1].lesson + " "}
                {prompts[step]}
              </p>
              <div className="hx-caution" role="status">
                <TriangleAlert />
                <div>
                  <strong>
                    {projected[choice].minutes > m.limit ? "Time budget exceeded" : "With this action"}
                  </strong>
                  <br />
                  {projected[choice].backlog.toLocaleString("en-US")} {m.unit} waiting ·{" "}
                  {Math.abs(m.limit - projected[choice].minutes)} min{" "}
                  {projected[choice].minutes > m.limit ? "over budget" : "left"}
                </div>
              </div>
              <fieldset>
                <legend>Choose an action</legend>
                {actions.map((o, i) => (
                  <label className="hx-choice" key={o.label}>
                    <input type="radio" name="decision" checked={choice === i} onChange={() => choose(i)} />
                    <span>
                      {o.label}
                      <small>+{o.minutes} min</small>
                    </span>
                  </label>
                ))}
              </fieldset>
              <label className="hx-clock">
                <input
                  type="checkbox"
                  checked={timed}
                  onChange={(e) => {
                    toggle(e.target.checked);
                    tick(90);
                  }}
                />
                <Timer /> Practice clock{" "}
                {timed ? (left ? left + "s" : "· Continue at your pace") : "· optional"}
              </label>
              <button className="hx-btn primary" onClick={apply}>
                {step === 2 ? "Apply and debrief" : "Apply decision and continue"} <ArrowRight />
              </button>
            </>
          ) : (
            <>
              <p>
                {minutes <= m.limit ? "Within the time budget." : "Beyond the service objective."} {result}
              </p>
              <p>
                From zero to {backlog} queued in {minutes} minutes. Clearance still needs testing.
              </p>
              {dimensions.map((d, i) => (
                <label key={d}>
                  {d} · {scores[i]}/6
                  <progress value={scores[i]} max="6" />
                </label>
              ))}
              <p>Revisit {dimensions[scores.indexOf(Math.min(...scores))].toLowerCase()} first.</p>
              {old && (
                <p>
                  Previous run · {old.minutes} min / {old.backlog} waiting. Change of {minutes - old.minutes}{" "}
                  min and {backlog - old.backlog} {m.unit}.
                </p>
              )}
              <button className="hx-btn primary" onClick={() => download("exercise.txt", debrief)}>
                Download debrief
              </button>
              <button
                onClick={() =>
                  download(
                    "exercise.json",
                    JSON.stringify(
                      {
                        title,
                        ref,
                        path,
                        log,
                        timeline: timeline.map(({ minutes, backlog }) => ({ minutes, backlog })),
                        scores,
                        dimensions,
                        result,
                        nodes: topology(state).nodes,
                      },
                      null,
                      2,
                    ),
                    "application/json",
                  )
                }
              >
                Export structured log
              </button>
              <button onClick={reset}>Replay scenario</button>
              {notice}
            </>
          )}
        </section>
      </div>
      <div className="hx-actions">
        {step > 0 && !done && (
          <button
            onClick={() => {
              if (confirm("Discard this run?")) reset();
            }}
          >
            <RotateCcw /> Restart scenario
          </button>
        )}
        <Link to={"/industry-twins?id=" + sector + "&node=" + fault}>
          Explore dependencies <ArrowUpRight />
        </Link>
        <Link to={assessment("nist-csf-2", ref)}>NIST CSF 2.0 · {ref}</Link>
        <Link to="/evidence-passport?category=2">Review incident evidence →</Link>
      </div>
      <section className="hx-box hx-pad">
        <h2>Decision history</h2>
        {!step && <p>Choose your first response to begin.</p>}
        {log.map((o, i) => (
          <p key={i}>
            <strong>
              {i + 1}. {o.label}
            </strong>{" "}
            · {o.minutes} min. {o.lesson} <small>Points {o.points.join(" / ")}</small>
          </p>
        ))}
        <details>
          <summary>Scoring and business assumptions</summary>
          <p>
            Each choice earns 0 (omitted), 1 (partial) or 2 (explicit) for {dimensions.join(", ")}. This
            exercise uses constant arrivals at {m.rate} {m.unit}/min. The first response queues 100%, 40% or
            65% of arrivals throughout the decision period, rounded up. Manufacturing holds queue 100%. Flow
            shows service capacity at the decision boundary. A restricted release enables a 35% pilot. A
            recovery decision changes the release state without clearing the backlog. Reserve links illustrate
            a limited fallback. No external service is connected. The optional clock never changes scores.
          </p>
        </details>
      </section>
    </>
  );
}
