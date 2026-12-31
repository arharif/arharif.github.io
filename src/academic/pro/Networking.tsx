import {save as download} from "../../lib/saveJson";
import { useState } from "react";
import {
  controls,
  modules,
  simulate,
  working,
  type Config,
} from "./officeModel";
import { safeStorage } from "@/lib/storage";
import { url } from "./shared";
const key = "x1:office:v1";
type Attempt = { module: number; config: Config };
type Session = {
  index: number;
  config: Config;
  passed: number[];
  events: Attempt[];
};
function initial(i: number) {
  const c = { ...working };
  for (const k of modules[i][3]) c[k] = 0;
  return c;
}
function restore(): Session & { damaged?: string } {
  const valid = (i: number, c: Config) =>
    Number.isInteger(i) &&
    !!modules[i] &&
    (Object.keys(controls) as (keyof Config)[]).every(
      (k) =>
        Number.isInteger(c[k]) && c[k] >= 0 && c[k] < controls[k].length - 1,
    );
  try {
    const s: Session = JSON.parse(safeStorage.get(key) || "");
    if (
      valid(s.index, s.config) &&
      s.events.length <= 40 &&
      s.events.every((e) => valid(e.module, e.config)) &&
      s.passed.length <= 10 &&
      s.passed.every((i) => Number.isInteger(i) && modules[i])
    )
      return s;
  } catch {
    /* An empty browser has no progress. */
  }
  const original = safeStorage.get(key);
  return { index: 0, config: initial(0), passed: [], events: [], ...(original===null?{}:{damaged:original}) };
}
export default function Networking() {
  const [undo,remember]=useState<Config[]>([]);
  const [s, set] = useState(restore),
    [show, result] = useState(false),
    [error, warn] = useState(false);
  const { index: i, config: c, passed, events } = s;
  const [title, goal, hint, keys] = modules[i],
    log = simulate(i, c),
    ok = log.every((l) => l.ok);
  function save(patch: Partial<Session>) {
    const next = { ...s, ...patch };
    set(next);
    const data = JSON.stringify(next);
    safeStorage.set(key, data);
    warn(safeStorage.get(key) !== data);
  }
  function go(index: number) {
    result(false);
    remember([]);save({ index, config: initial(index) });
  }
  if(s.damaged!==undefined)return <section id="networking" className="panel">
    <h2>Office network · Checkpoint recovery</h2>
    <p role="alert">This checkpoint cannot be read. The original is still saved. Export it before starting again.</p>
    <button onClick={()=>download("network-checkpoint",s.damaged)}>Export original</button>
    <button onClick={()=>{
      if(!window.confirm("Archive this checkpoint and start again?"))return;
      const backup="x1:journal:v1:network-"+Date.now()
      safeStorage.set(backup,s.damaged!)
      if(safeStorage.get(backup)!==s.damaged){warn(true);return}
      safeStorage.remove(key)
      set(restore())
    }}>Archive and restart</button>
    {error&&<p role="alert">Backup unavailable. No data was removed.</p>}
    </section>
  return (
    <section className="panel" id="networking" aria-label="Networking course">
      <div className="line spread">
        <h2>Office network · Configuration lab</h2>
        <b>{passed.length} / 10 complete</b>
      </div>
      <p>
        Browser simulation · No traffic leaves this lab · Allow 5–10 minutes per
        exercise
      </p>
      {error && (
        <p role="alert">
          Progress is in memory only. Enable local storage and retry.
        </p>
      )}
      <div className="office">
        <nav aria-label="Networking modules">
          {modules.map(([name], j) => (
            <button
              key={name}
              aria-current={i === j ? "step" : undefined}
              onClick={() => { if(i!==j) go(j) }}
            >
              {j + 1}. {name} {passed.includes(j) ? "✓" : ""}
            </button>
          ))}
        </nav>
        <div>
          <small>
            {i < 4 ? "Foundation" : i === 9 ? "Project" : "Practitioner"} ·
            Lesson {i + 1}
          </small>
          <h3>{title}</h3>
          <p>{goal}</p>
          <div className="net-path">
            <b>
              Staff · VLAN 10
              <br />
              Guest · VLAN {c.vlan ? 20 : 10}
            </b>
            <span>{c.link && c.device ? "→" : "×"}</span>
            <b>
              Gateway
              <br />
              192.0.2.1
            </b>
            <span>{c.route === 1 ? "→" : "×"}</span>
            <b>
              Portal
              <br />
              198.51.100.9
            </b>
          </div>
          <div className="formgrid">
            {keys.map((k) => (
              <label key={k}>
                {controls[k][0]}
                <select
                  value={c[k]}
                  onChange={(e) => {
                    result(false);
                    remember([...undo.slice(-19),c]);save({ config: { ...c, [k]: Number(e.target.value) } });
                  }}
                >
                  {controls[k].slice(1).map((name, j) => (
                    <option value={j} key={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <details key={i}>
            <summary>Hint</summary>
            {hint}
          </details>
          <div className="line">
            <button
              className="primary"
              onClick={() => {
                result(true);
                save({
                  events: [{ module: i, config: c }, ...events].slice(0, 40),
                  passed: ok ? [...new Set([...passed, i])] : passed,
                });
              }}
            >
              Validate configuration
            </button>
            <button disabled={!undo.length} onClick={()=>{save({config:undo.at(-1)!});remember(undo.slice(0,-1));result(false)}}>Undo setting</button>
            <button onClick={() => {if(window.confirm("Reset this configuration? Attempt history and completion will remain.")) go(i)}}>Reset configuration</button>
            {show && ok && i < 9 && (
              <button onClick={() => go(i + 1)}>Next lesson</button>
            )}
          </div>
          {show && (
            <>
              <p role="status">
                {ok
                  ? "Validated · All checks passed. " + hint
                  : "Retry · Check " +
                    log
                      .filter((l) => !l.ok)
                      .map((l) => l.name)
                      .join(", ") +
                    "."}
              </p>
              <div className="register-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Check</th>
                      <th>Expected</th>
                      <th>Observed</th>
                      <th>Result</th>
                    </tr>
                  </thead>
                  <tbody>
                    {log.map((l) => (
                      <tr key={l.name}>
                        <th>{l.name}</th>
                        <td>{l.expected}</td>
                        <td>{l.observed}</td>
                        <td>{l.ok ? "Pass" : "Review"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
          <details>
            <summary>Event log · {events.length} recent attempts</summary>
            {events.map(({ module, config }, j) => (
              <p key={j}>
                {modules[module][0]} ·{" "}
                {simulate(module, config)
                  .map((l) => l.name + " " + l.observed)
                  .join(" / ")}
              </p>
            ))}
          </details>
          <a className="external" href={url("learn", "pci-dss")}>
            Study payment network boundaries →
          </a>
        </div>
      </div>
    </section>
  );
}
