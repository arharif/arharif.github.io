import { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { industries, controls, incidents, dimensions, options, outcome, disruption } from "./industry";
import { useFinish } from "./Progress";
import { download } from "./storage";
import { Picker, Metrics, Slider, indexOf } from "./ui";

function MapView({
  industry,
  node,
  choose,
}: {
  industry: number;
  node: number;
  choose?: (i: number) => void;
}) {
  const m = industries[industry];
  return (
    <div className="xp-map">
      <svg viewBox="0 0 480 154" aria-hidden="true">
        <defs>
          <pattern id="mesh" width="24" height="14" patternUnits="userSpaceOnUse">
            <path d="M0 7 12 0 24 7 12 14Z" fill="none" stroke="#35556d" opacity=".52" />
          </pattern>
        </defs>
        <rect width="480" height="154" fill="url(#mesh)" />
        <path
          d="M60 101L180 64 300 101 420 64"
          fill="none"
          stroke="#68e8db"
          strokeWidth="3"
          strokeDasharray="7 4"
        />
        {m.systems.map((s, i) => (
          <g
            key={s}
            transform={"translate(" + (60 + i * 120) + " " + (i % 2 ? 57 : 94) + ")"}
            fill={node === i ? "#ff976e" : i > node ? "#b2a5ee" : "#63e8e0"}
          >
            <ellipse rx="53" ry="27" fill="none" stroke="currentColor" opacity=".28" />
            {[10, -3, -16].map((y) => (
              <g key={y} transform={"translate(0 " + y + ")"}>
                <path d="M-35 0 0 18 35 0V9L0 27 -35 9Z" opacity=".55" />
                <path d="M-35 0 0 -18 35 0 0 18Z" stroke="#102c46" />
              </g>
            ))}
            <text fill="#081e34" fontWeight="bold" textAnchor="middle" y="-10">
              {i + 1}
            </text>
          </g>
        ))}
      </svg>
      <div className="xp-nodes">
        {m.systems.map((s, i) =>
          choose ? (
            <button key={s} aria-pressed={i === node} onClick={() => choose(i)}>
              {i + 1}. {s}
            </button>
          ) : (
            <span key={s}>
              {i + 1}. {s}
            </span>
          ),
        )}
      </div>
      <p>
        Incident at {m.systems[node]}. {m.roles[node]}.{" "}
        {node < 3
          ? "Downstream dependencies at risk include " + m.systems.slice(node + 1).join(", ") + "."
          : "Completion of the service is at risk."}
      </p>
    </div>
  );
}
export function Twins() {
  const [query] = useSearchParams();
  const [id, set] = useState(indexOf(query.get("id"), industries.length)),
    [node, pick] = useState(indexOf(query.get("node") ?? "2", 4)),
    [demand, load] = useState(100),
    [delay, wait] = useState(5);
  const m = industries[id],
    c = controls[node];
  return (
    <>
      <Picker label="Industry" items={industries.map((i) => i.name)} value={id} set={set} />
      <div className="xp-split">
        <section>
          <h2>Interrupt a component</h2>
          <MapView industry={id} node={node} choose={pick} />
          <p>{m.caution}</p>
          <Slider label="Incoming demand" value={demand} set={load} min={50} max={150} step={5} unit="%" />
          <Slider label="Response delay" value={delay} set={wait} max={40} unit=" min" />
        </section>
        <aside>
          <h2>Recovery comparison</h2>
          <p>
            Fictional service · {m.rate} {m.unit}/min at full demand · {m.limit} min full-capacity objective
          </p>
          {[false, true].map((backup) => {
            const r = disruption(id, node, demand, delay, backup);
            return (
              <section key={String(backup)} className="xp-panel">
                <h3>{backup ? "Alternate path" : "Repair in place"}</h3>
                <Metrics
                  items={[
                    ["Capacity", r.available + "%"],
                    ["Waiting", r.missed],
                    ["Clear by", r.total + " min"],
                  ]}
                />
                <p>
                  Full service at {r.repair} min ·{" "}
                  {r.repair <= m.limit ? "Within objective" : "Objective missed"}. {r.drain} min more to
                  drain.
                </p>
                {r.safety && <p>Safety hold overrides both routes.</p>}
              </section>
            );
          })}
        </aside>
      </div>
      <details>
        <summary>How the queue grows</summary>
        <p>
          Response delay plus {m.times[node]} minutes of repair. Initial throughput is {[0, 20, 10, 0][node]}%
          of incoming demand, or zero during a safety hold. The alternate reaches 70% after delay plus ten
          minutes when safe. Waiting units accumulate at the unmet rate, rounded up. After repair, spare
          capacity is half the nominal rate. Clearance time includes both intervals.
        </p>
      </details>
      <p>
        Control prompt · NIST CSF 2.0 {c[0]} / SP 800-53 Rev. 5 {c[2]}. {c[1]}{" "}
        <Link to="/evidence-passport">Inspect evidence →</Link>
      </p>
    </>
  );
}
export function Crisis() {
  const [params, change] = useSearchParams();
  const id = indexOf(params.get("id"), incidents.length);
  function set(i: number) {
    const p = new URLSearchParams(params);
    p.set("id", String(i));
    change(p);
  }
  return (
    <>
      <Picker label="Fictional scenario" items={incidents.map((c) => c[2])} value={id} set={set} />
      <Round key={id} id={id} />
    </>
  );
}

function Round({ id }: { id: number }) {
  const [path, change] = useState<number[]>([]),
    [timed, toggle] = useState(false),
    [left, tick] = useState(90);
  const { finish, notice } = useFinish("Master", id);
  const [industry, node, title, context, , , event, , ref] = incidents[id];
  const { log, minutes, scores, backlog, model } = outcome(id, path);
  const done = path.length === 3;
  useEffect(() => {
    if (!timed || done) return;
    const timer = setInterval(() => tick((v) => Math.max(0, v - 1)), 1000);
    return () => clearInterval(timer);
  }, [timed, done, path.length]);
  const prompts = [
    context,
    path[0] === 0 ? "Containment is holding. Management asks how long the interruption can last." : event,
    (path[1] === 0
      ? "The incident lead requests your release criteria. "
      : "The board has no formal decision log yet. ") + model.caution,
  ];
  function choose(i: number) {
    const next = [...path, i];
    change(next);
    tick(90);
    if (next.length === 3) finish();
  }
  return (
    <>
      <div className="xp-split">
        <section>
          <h2>{title}</h2>
          <p>{context}</p>
          <MapView industry={industry} node={node} />
          <Metrics
            items={[
              ["Elapsed", minutes + " min"],
              ["Queued " + model.unit, backlog],
              ["Time budget", model.limit - minutes + " min"],
            ]}
          />
          <small>
            Fictional exercise · NIST CSF 2.0 {ref} ·{" "}
            <Link to={"/industry-twins?id=" + industry + "&node=" + node}>Explore dependencies</Link>
          </small>
        </section>
        <section className="xp-panel" aria-live="polite">
          {!done ? (
            <>
              <div className="xp-label">Decision {path.length + 1} / 3</div>
              <h2>{["Stabilise operations", "Communicate impact", "Authorise recovery"][path.length]}</h2>
              {path.length > 0 && (
                <p>
                  {log[path.length - 1].lesson} {prompts[path.length]}
                </p>
              )}
              <label>
                <input
                  type="checkbox"
                  checked={timed}
                  onChange={(e) => {
                    toggle(e.target.checked);
                    tick(90);
                  }}
                />{" "}
                Practice clock · optional
              </label>
              {timed && (
                <span aria-live="off">
                  {left ? left + " s remaining" : "Time elapsed. Continue at your pace."}
                </span>
              )}
              {options(id, path).map((o, i) => (
                <button key={o.label} onClick={() => choose(i)}>
                  {o.label} · {o.minutes} min
                </button>
              ))}
            </>
          ) : (
            <>
              <h2>Performance debrief</h2>
              <p>
                {minutes <= model.limit ? "Within the time budget." : "Beyond the service objective."}{" "}
                {industry === 2 && path[2] !== 0
                  ? "Safety hold remains until signed clearance."
                  : path[2] === 2
                    ? "The service remains on hold."
                    : path[2] === 1
                      ? "Limited service only. Confirm complete recovery separately."
                      : "Recovery authorised subject to verification."}
              </p>
              {dimensions.map((d, i) => (
                <label key={d}>
                  {d} · {scores[i]}/6
                  <progress value={scores[i]} max="6" />
                </label>
              ))}
              <p>
                Revisit {dimensions[scores.indexOf(Math.min(...scores))].toLowerCase()} first. Compare another
                strategy.
              </p>
              <button
                onClick={() =>
                  download(
                    "exercise.txt",
                    [
                      "Fictional X1 exercise",
                      title,
                      context,
                      ...log.map((o) => o.label + " — " + o.lesson),
                      minutes + " min / " + backlog + " queued",
                      ...dimensions.map((d, i) => d + " " + scores[i] + "/6"),
                    ].join("\n"),
                  )
                }
              >
                Download debrief
              </button>
              <button
                onClick={() => {
                  change([]);
                  tick(90);
                }}
              >
                Replay scenario
              </button>
              {notice}
            </>
          )}
        </section>
      </div>
      <h2>Decision history</h2>
      {!log.length && <p>Choose your first response to begin.</p>}
      {log.map((o, i) => (
        <p key={i}>
          <b>
            {i + 1}. {o.label}
          </b>{" "}
          · {o.minutes} min. {o.lesson} <small>Points {o.points.join(" / ")}</small>
        </p>
      ))}
      <details>
        <summary>Scoring and business assumptions</summary>
        <p>
          Each choice earns 0 (omitted), 1 (partial) or 2 (explicit) for each dimension in this order:{" "}
          {dimensions.join(", ")}. This is an X1 exercise rubric. The first response sets the unserved share
          for this decision window at 100%, 40% or 65% respectively. A production safety hold always queues
          100%. Queue = {model.rate} {model.unit} per minute × that share × decision minutes, rounded up. Time
          budget starts at {model.limit} minutes. The optional clock never changes scores.
        </p>
      </details>
    </>
  );
}
