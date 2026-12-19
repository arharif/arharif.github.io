import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { baseline, readScenario, recovery, settings, type Lever, type Scenario } from "@/lib/recovery";

function minutes(value: number | null) {
  return value === null ? "Queue cannot stabilise" : value + " min";
}

export function RecoveryBench({ preview = false }: {preview?: boolean}) {
  const [params] = useSearchParams();
  const [s, change] = useState(() => preview ? baseline : readScenario(params));
  const [comparison, pin] = useState<Scenario | null>(null);
  const result = recovery(s);
  const keys = Object.keys(settings) as Lever[];
  const span = Math.max(s.tolerance, result.total ?? result.restart);
  return <section className="x1-bench" aria-label="Recovery simulation">
    <div>
      <span className="x1-kicker">{preview ? "X1 Decision Lab  /  Live preview" : "01   /   Scenario inputs"}</span>
      {preview && <><h2>Can a payment queue recover in an hour?</h2>
        <p>After a 30-minute outage, 3,600 payments are waiting. Another 200 arrive every minute. Adjust capacity to see when the queue clears.</p></>}
      {!preview && <div className="x1-compact-result" aria-hidden="true">
        <span>Full recovery</span><strong>{minutes(result.total)}</strong>
      </div>}
      {(preview ? keys.filter(k => k === "capacity") : keys).map(k => {
        const [name, unit, min, max, step] = settings[k];
        return <label className="x1-lever" key={k}>
          <span>{name}</span><strong>{s[k]} {unit}</strong>
          <input type="range" min={min} max={max} step={step} value={s[k]} aria-label={name}
            aria-valuetext={s[k] + " " + unit} onChange={e => change({...s, [k]: Number(e.target.value)})} />
        </label>;
      })}
      {preview ? <Link className="x1-link" to={"/decision-lab?capacity=" + s.capacity}>Open Decision Lab →</Link>
        : <div className="x1-actions"><button onClick={() => pin({...s})}>Pin for comparison</button>
          <button onClick={() => {change(baseline); pin(null);}}>Reset scenario</button></div>}
    </div>
    <div className="x1-readout">
      <span className="x1-kicker">Time to full recovery</span>
      <div role="status" aria-atomic="true"><strong>{minutes(result.total)}</strong>
        {result.margin !== null && <p>{Math.abs(result.margin)} min {result.margin < 0 ? "over limit" : "to spare"}</p>}</div>
      <div className="x1-bar" aria-hidden="true">
        <span style={{width: result.restart / span * 100 + "%"}}/>
        <span style={{width: (result.drain ?? 0) / span * 100 + "%"}}/>
        <i style={{left:s.tolerance / span * 100 + "%"}}/>
      </div>
      <dl>{[["Service restart", minutes(result.restart)], ["Queue clearance", minutes(result.drain)], ["Time limit", minutes(s.tolerance)]].map(([term, value]) =>
        <div key={term}><dt>{term}</dt><dd>{value}</dd></div>)}</dl>
      {!preview && <><h2>Decision brief</h2><p>{result.action}</p>
        {comparison && <div className="x1-comparison"><h3>Pinned scenario · {minutes(recovery(comparison).total)}</h3>
          <p>{keys.filter(k => comparison[k] !== s[k]).map(k => settings[k][0] + " " + comparison[k] + " → " + s[k] + " " + settings[k][1]).join(" · ") || "Change an input to compare outcomes."}</p>
          <button onClick={() => pin(null)}>Remove comparison</button></div>}
        <button onClick={() => window.print()}>Print brief / Save PDF</button></>}
    </div>
  </section>;
}

export default function DecisionLab() {
  return <article className="x1-study">
    <Link className="x1-kicker" to="/x1-academic">X1 Academic / Operational resilience</Link>
    <h1>X1 Decision Lab</h1>
    <p>How quickly can a payments team restore service and clear every queued item? Test a fictional outage and compare recovery plans.</p>
    <RecoveryBench />
    <h2>How the estimate works</h2>
    <p>Failover and validation run in sequence. The queue at restart already includes work received during the outage. Divide it by processing capacity minus ongoing arrivals and round up to whole minutes. Rates stay constant. A growing queue cannot recover.</p>
    <p>This exercise excludes retries, data loss and dependency delays. Confirm feasibility with a timed rehearsal before making a service commitment.</p>
    <nav className="x1-actions"><Link to="/knowledge-atlas?topic=recovery">Map recovery evidence</Link>
      <Link to="/x1-academic/implement-plan?standard=iso-22301">Plan an ISO 22301 exercise</Link>
            <Link to="/crisis-room">Crisis Room →</Link>
            <Link to="/industry-twins">Industry Digital Twins →</Link>
            <Link to="/boardroom">Executive Boardroom →</Link>
    </nav>
  </article>;
}
