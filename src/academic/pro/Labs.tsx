import { useLayoutEffect, useState, useRef } from "react";
import {
  ArrowRight,
  Network,
  ShieldCheck,
  GitFork,
  Bot,
  BrainCircuit,
  Database,
  Monitor,
  KeyRound,
  FileCheck,
  ScanLine,
  Server,
  Users,
  ScrollText,
} from "lucide-react";
import { safeStorage } from "@/lib/storage";
import { save, useDesk, url } from "./shared";
import Networking from "./Networking";
import { rooms, destination, type RoomId } from "./labIndex";
import { Incident } from "./Incident";
import {
  models,
  initial,
  decode,
  freshDrill,
  resolved,
  type Drill,
  type Session,
} from "./simulators";
import "./labs.css";
const symbols = [Bot, BrainCircuit, Network, GitFork];
const icons = {
  agent: [
    Users,
    ShieldCheck,
    Database,
    Bot,
    GitFork,
    KeyRound,
    Bot,
    FileCheck,
    ScrollText,
  ],
  model: [
    Database,
    KeyRound,
    BrainCircuit,
    ShieldCheck,
    ScanLine,
    Server,
    GitFork,
    Monitor,
    Database,
  ],
  network: [
    Network,
    ShieldCheck,
    Server,
    Monitor,
    Database,
    GitFork,
    ScrollText,
    ScanLine,
    ShieldCheck,
  ],
  pipeline: [
    GitFork,
    ScanLine,
    Database,
    Server,
    ShieldCheck,
    FileCheck,
    KeyRound,
    Monitor,
    GitFork,
  ],
};
export const labs = rooms.map(([id, name, skills]) => ({
  id,
  name,
  skills,
  href: "/x1-academic/?desk=labs&item=" + id,
}));
const key = (id: RoomId) => "x1:simulation:1:" + id;
function restore(id: RoomId) {
  const raw = safeStorage.get(key(id));
  if (raw === null) return initial();
  try {
    return decode(id, raw);
  } catch {
    return null;
  }
}
export function Labs() {
  const { item } = useDesk();
  const selected = destination(item);
  useLayoutEffect(() => {
    if (selected) safeStorage.set("x1:last-lab", selected);
  }, [selected]);
  return (
    <>
      <div className="line spread">
        <h1>Cyber Labs</h1>
        {selected && (
          <a href={url("labs")} className="external">
            All labs
          </a>
        )}
      </div>
      {selected ? (
        <Simulation key={selected} id={selected} />
      ) : (
        <>
          <p>
            Configure fictional systems, test the result and recover from an
            incident. Progress stays in this browser. Download earlier records
            in Workspaces.
          </p>
          <div className="lab-list flagship">
            {labs.map(({ id, name, skills, href }, i) => {
              const Icon = symbols[i],
                s = restore(id);
              return (
                <a key={id} className="panel" href={href}>
                  <div className="line spread lab-label">
                    <Icon aria-hidden />
                    <small>0{i + 1} / 04</small>
                  </div>
                  <h2>{name}</h2>
                  <p>{skills}</p>
                  <progress
                    aria-label={name + " progress"}
                    max="4"
                    value={s?.passed || 0}
                  />
                  <span className="external">
                    {!s
                      ? "Recover checkpoint"
                      : s.passed === 4
                        ? "Review report"
                        : s.passed
                          ? "Resume"
                          : "Open lab"}{" "}
                    <ArrowRight />
                  </span>
                </a>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}
const compact = [
  [16, 16],
  [50, 16],
  [84, 16],
  [16, 50],
  [50, 50],
  [84, 50],
  [16, 84],
  [50, 84],
  [84, 84],
];
const layouts = {
  agent: [[14,16],[50,14],[86,16],[14,50],[50,50],[86,50],[14,84],[50,86],[86,84]],
  model: [[14,14],[50,21],[86,14],[14,50],[50,54],[86,50],[14,86],[50,81],[86,86]],
  network: [[14,14],[50,14],[86,14],[14,48],[50,53],[86,48],[14,83],[50,86],[86,83]],
  pipeline: [[14,14],[50,14],[86,14],[14,50],[50,50],[86,50],[14,86],[50,86],[86,86]],
};
const missions = {
  agent:"An invoice contains an untrusted instruction. Keep the agent within its mandate and demonstrate how to revoke access.",
  model:"A candidate model performs unevenly across cohorts. Check its release criteria and return traffic to the stable model after an incident.",
  network:"A guest endpoint raised an alert. Contain it while keeping the staff portal available.",
  pipeline:"Release 42 has reached the canary environment. Verify the artifact and demonstrate a controlled rollback.",
};
function Simulation({ id }: { id: RoomId }) {
  const points = layouts[id], model = models[id],
    name = labs.find((l) => l.id === id)!.name;
  const steps =
    id === "model"
      ? [
          [0, 1],
          [2, 5, 4, 3],
          [6, 7, 8],
        ]
      : id === "pipeline"
        ? [
            [0, 1, 2],
            [5, 4, 3],
            [6, 7, 8],
          ]
        : [
            [0, 1, 2],
            [3, 4, 5],
            [6, 7, 8],
          ];
  const [s, set] = useState(() => restore(id)),
    [history, remember] = useState<Session[]>([]),
    [selected, pick] = useState(() => steps[s?.passed || 0]?.[0] ?? 8);
  const [message, say] = useState(""),
    [failed, warn] = useState(false),
    [hint, show] = useState(false);
  const original = useRef(safeStorage.get(key(id)));
  function write(next: Session, track = true) {
    if (track && s) remember((old) => [...old.slice(-19), s]);
    set(next);
    if (safeStorage.get(key(id)) !== original.current) {
      warn(true);
      return;
    }
    const raw = JSON.stringify(next);
    safeStorage.set(key(id), raw);
    const ok = safeStorage.get(key(id)) === raw;
    warn(!ok);
    if (ok) original.current = raw;
  }
  function reset() {
    if (!confirm("Reset this simulation and its progress on this browser?"))
      return;
    if (!s) {
      const archive = "x1:journal:v1:" + id + "-" + Date.now();
      safeStorage.set(archive, original.current ?? "");
      if (safeStorage.get(archive) !== original.current)
        return say("Cannot verify backup. Export the original first.");
    }
    write(initial(), false);
    remember([]);
    pick(0);
    show(false);
    say("Simulation reset.");
  }
  if (!s)
    return (
      <section role="alert">
        <h2>{name}</h2>Checkpoint cannot be read.{" "}
        <button onClick={() => save(id + "-original", original.current)}>
          Export original
        </button>
        <button onClick={reset}>Archive and restart</button>
        {message}
      </section>
    );
  const { values, passed, log, load } = s,
    stage = Math.min(passed, 3),
    targets = steps[stage] || [];
  const [objective, tip] = model.steps[stage],
    run = model.run(values, load);
  const append = (entry: string) => [entry, ...log].slice(0, 18);
  function configure(i: number, n: number) {
    const updated = values.map((v, j) => (j === i ? n : v)),
      next = model.run(updated, load);
    const issue = next.checks.slice(0, Math.min(3, passed)).indexOf(false);
    updated[9] = 0;
    write({
      ...s!,
      values: updated,
      drill: freshDrill(),
      passed: issue < 0 ? Math.min(passed, 3) : issue,
      log: append(
        (model.nodes[i]?.[0] || "Incident response") +
          " · " +
          (i === 9 ? model.incident[n] : model.nodes[i][1 + n]) +
          " · " +
          next.events[Math.min(stage, next.events.length - 1)],
      ),
    });
    say(
      issue < 0
        ? "Configuration changed. Validate to continue."
        : "Recheck step " + (issue + 1) + ".",
    );
  }
  function respond(event: string, patch: Partial<Drill>) {
    const drill = { ...s!.drill, ...patch };
    const updated = [...values];
    updated[9] = resolved(id, drill)
      ? { agent: 2, model: 1, network: 3, pipeline: 2 }[id]
      : 0;
    write(
      {
        ...s!,
        drill,
        values: updated,
        passed: updated[9] ? passed : 3,
        log: append(event),
      },
      !event.startsWith("Blocked"),
    );
    say(event);
  }
  function validate() {
    const issue = run.checks.slice(0, stage + 1).indexOf(false);
    const outcome =
      issue < 0
        ? "Validated · " + objective
        : "Retry · " + model.steps[issue][0];
    say(outcome);
    write(
      {
        ...s!,
        passed: issue < 0 ? stage + 1 : passed,
        log: append(outcome + " · " + run.events.join(" / ")),
      },
      issue < 0,
    );
    if (issue < 0) {
      show(false);
      pick(steps[stage + 1]?.[0] ?? 8);
    }
  }
  const node = model.nodes[selected];
  return (
    <>
      <section className="challenge simulator">
        <header>
          <small>Local simulation · no live connections</small>
          <h2>{name}</h2>
          <p>{missions[id]}</p>
          <ol className="mission-stages">
            {model.steps.map(([label], i)=><li key={label} aria-current={stage===i && passed<4?"step":undefined}>
              {i<passed?"✓ ":""}{label}
            </li>)}
          </ol>
          <div className="line spread">
            <strong>{passed} / 4 validated</strong>
            <progress aria-label="Validated steps" value={passed} max={4} />
            <button
              disabled={!history.length}
              onClick={() => {
                const prior = history.at(-1)!;
                write(prior, false);
                remember(history.slice(0, -1));
                say("Last change undone.");
              }}
            >
              Undo
            </button>
            <button onClick={reset}>Reset</button>
          </div>
        </header>
        {failed && (
          <p role="alert">
            Changes are in memory only. Save a copy before leaving.{" "}
            <button onClick={() => save(id + "-recovery", s)}>
              Download copy
            </button>
            <button onClick={() => write(s, false)}>Retry save</button>
          </p>
        )}
        <div className="scenario-space">
          <div>
            <div
              className="lab-diagram"
              data-lab={id}
              role="group"
              aria-label="Connected components"
            >
              {[points,compact].map((points,n)=><svg key={n} className={n?"compact":"expanded"} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
                {model.edges.map(([i, j]) => (
                  <line
                    key={i + "-" + j}
                    x1={points[i][0]}
                    x2={points[j][0]}
                    y1={points[i][1]}
                    y2={points[j][1]}
                    data-active={!!values[i] && !!values[j]}
                    data-selected={i===selected || j===selected}
                    vectorEffect="non-scaling-stroke"
                  />
                ))}
              </svg>)}
              {model.nodes.map(([title], i) => {
                const Icon = icons[id][i],
                  done = steps.slice(0, passed).flat().includes(i);
                return (
                  <button
                    key={i}
                    style={{left:points[i][0]+"%", top:points[i][1]+"%"}}
                    aria-pressed={i === selected}
                    data-task={targets.includes(i)}
                    onClick={() => pick(i)}
                  >
                    <Icon aria-hidden />
                    {title}
                    <small>
                      {done
                        ? "Verified"
                        : values[i]
                          ? "Set"
                          : targets.includes(i)
                            ? "Inspect"
                            : "Unset"}
                    </small>
                  </button>
                );
              })}
            </div>
            <p className="sim-links">
              Connected to{" "}
              {model.edges
                .filter((e) => e.includes(selected))
                .map((e) => model.nodes[e[0] === selected ? e[1] : e[0]][0])
                .join(", ")}
              .
            </p>
          </div>
          <div className="lab-control">
            <small>
              {passed === 4
                ? "Mission complete"
                : "Step " + (stage + 1) + " / 4"}
            </small>
            <h3>{objective}</h3>
            {targets.length > 0 ? (
              <p>{targets.map((i) => model.nodes[i][0]).join(" · ")}</p>
            ) : (
              <p>{model.incident[0]}</p>
            )}
            {passed >= 3 && (
              <Incident id={id} state={s.drill} count={load} update={respond} />
            )}
            <label>
              {node[0]}
              <span>{node[1]}</span>
              <select
                value={values[selected]}
                onChange={(e) => configure(selected, +e.target.value)}
              >
                <option value={0}>Unconfigured</option>
                {node.slice(2).map((x, i) => (
                  <option key={x} value={i + 1}>
                    {x}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Simulation batches · {load}
              <input
                type="range"
                min="1"
                max="10"
                value={load}
                onChange={(e) => {
                  write({
                    ...s,
                    load: +e.target.value,
                    drill: freshDrill(),
                    values: [...values.slice(0, 9), 0],
                    passed: Math.min(passed, 3),
                  });
                  say(
                    "Batch changed. Recheck the incident with the new volume.",
                  );
                }}
              />
            </label>
            <div className="line">
              <button className="primary" onClick={validate}>
                {passed === 4 ? "Revalidate" : "Validate step " + (stage + 1)}
              </button>
              <button aria-expanded={hint} onClick={() => show(!hint)}>
                Hint
              </button>
              {message.startsWith("Retry") && (
                <button
                  onClick={() => {
                    pick(targets[0] ?? 8);
                    say("Inspect settings and validate again.");
                  }}
                >
                  Retry
                </button>
              )}
            </div>
            <p role="status">{message}</p>
            {hint && <p className="note">{tip}</p>}
          </div>
        </div>
        <div className="sim-events">
          <h3>Simulated telemetry</h3>
          {run.events.map((event, i) => (
            <p key={i}><b>{String(i+1).padStart(2,"0")} · </b>{event}</p>
          ))}
        </div>
        {passed===4 && <section className="panel"><h3>Mission debrief</h3>
          <p>{run.events.join(". ")}.</p>
          <p>All four stages passed for {load} simulated batches. Change a setting to test a different outcome. The incident response must then be verified again.</p>
          <button onClick={()=>save(id+"-debrief",{simulation:id,load,steps:model.steps.map(([label])=>label),configuration:model.nodes.map(([label,...options],i)=>[label,options[values[i]]]),drill:s.drill,results:run.events,log})}>Export simulation record</button>
        </section>}
        <details>
          <summary>Event log · {log.length} recent changes and tests</summary>
          {log.map((event, i) => (
            <p key={i}><b>{String(i+1).padStart(2,"0")} · </b>{event}</p>
          ))}
        </details>
      </section>
      {id === "network" && (
        <details className="packet-practice">
          <summary>Packet delivery · ten office network exercises</summary>
          <Networking />
        </details>
      )}
    </>
  );
}
