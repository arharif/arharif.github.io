import { Steps, useModels } from "./Practice";
import { useState } from "react";
import { industries, disruption } from "../../experiences/industry";
import { topology } from "../hybrid/topology";
import { Topology } from "./Topology";
import { Title, Field, Metrics, save, useDesk } from "./shared";
import { Training } from "./Labs";
import { safeStorage } from "@/lib/storage";
import { today } from "../studio/model";
const start = { sector: 0, fault: 2, demand: 100, delay: 0, backup: false };
function simulate(config: typeof start) {
  const { sector, fault, demand, delay, backup } = config;
  const model = industries[sector],
    run = (alternate: boolean) =>
      disruption(sector, fault, demand, delay, alternate);
  const primary = run(false),
    reserve = run(true),
    result = backup ? reserve : primary;
  return {
    config,
    primary,
    reserve,
    result,
    within: result.total <= model.limit,
    limit: model.limit,
    unit: model.unit,
  };
}
export function Twins() {
  const { link } = useDesk(),
    { history, append, warning } = useModels(),
    runs = history.map(simulate),
    [config, C] = useState(history.at(-1) ?? start),
    [observed, O] = useState(!!runs.length);
  const { sector, fault, demand, delay, backup } = config,
    m = industries[sector],
    last = observed ? runs.at(-1) : undefined;
  const graph = topology({
    sector,
    fault,
    flow: last?.result.available ?? 0,
    alternate: !!last && backup && !last.result.safety,
    restored: !last,
    hold: last?.result.safety ?? false,
  });
  const [undo,remember]=useState<(typeof start)[]>([]);
  const patch = (v: Partial<typeof start>) => {
    remember([...undo.slice(-19),config]);C({ ...config, ...v });
    O(false);
  };
  return (
    <>
      <Title
        title="Industry dependency analysis"
        sub="Compare repair and failover on the same fictional service."
      >
        <a className="btn" href="/industry-twins/">
          Full industry twin · 3D
        </a>
        <button disabled={!undo.length} onClick={()=>{C(undo.at(-1)!);remember(undo.slice(0,-1));O(false)}}>Undo configuration</button>
        <button onClick={() => patch(start)}>Reset</button>
        <button
          className="primary"
          onClick={() => {
            const r = simulate(config);
            append(config);
            O(true);
            if (r.within) safeStorage.set("x1:pro:pass:twins", today());
          }}
        >
          Run scenario
        </button>
      </Title>
      <Steps step={last ? 3 : 1} />
      {warning && <p role="alert">{warning}</p>}
      <div className="grid wide">
        <div>
          <Topology key={sector} nodes={graph.nodes} edges={graph.links} />
          <section className="panel">
            <h2>Comparison · {last ? "Simulated outcomes" : "Not run"}</h2>
            <p>
              Objective · Clear the backlog within {m.limit} min. {m.caution}
            </p>
            {last && (
              <>
                <Metrics
                  data={[
                    [last.result.missed, m.unit + " queued"],
                    [last.result.total + " min", "Repair + drain"],
                    [last.within ? "Met" : "Missed", "Objective"],
                  ]}
                />
                <div className="scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>Path</th>
                        <th>Available</th>
                        <th>Repair</th>
                        <th>Drain</th>
                        <th>Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[last.primary, last.reserve].map((r, i) => (
                        <tr key={i} className={i === +backup ? "selected" : ""}>
                          <td>{i ? "Reserve" : "Primary"}</td>
                          <td>{r.available}%</td>
                          <td>{r.repair} min</td>
                          <td>{r.drain} min</td>
                          <td>{r.total} min</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <h3>Debrief</h3>
                <p>
                  {last.result.safety
                    ? "A safety dependency blocks failover. Review clearance with the responsible operator."
                    : (last.primary.total >= last.reserve.total
                        ? "Failover saves "
                        : "Failover adds ") +
                      Math.abs(last.primary.total - last.reserve.total) +
                      " minutes in this run. Review the assumed switching delay and verify available capacity."}
                </p>
                <Training
                  suggest="PR.IR-04"
                  log={
                    "Industry Twins · " + m.name + " · " + JSON.stringify(last)
                  }
                />
              </>
            )}
          </section>
        </div>
        <aside className="panel">
          <h2>Service model</h2>
          <Field
            name="Industry"
            value={m.name}
            options={industries.map((a) => a.name)}
            set={(v) =>
              patch({ sector: industries.findIndex((a) => a.name === v) })
            }
          />
          <Field
            name="Interrupt component"
            options={m.systems}
            value={m.systems[fault]}
            set={(v) => patch({ fault: m.systems.findIndex((a) => a === v) })}
          />
          <label>
            Demand · {demand}% of {m.rate} {m.unit}/min
            <input
              type="range"
              min={50}
              max={150}
              step={5}
              value={demand}
              onChange={(e) => patch({ demand: +e.target.value })}
            />
          </label>
          <label>
            Response delay · {delay} min
            <input
              type="range"
              min={0}
              max={60}
              value={delay}
              onChange={(e) => patch({ delay: +e.target.value })}
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={backup}
              onChange={(e) => patch({ backup: e.target.checked })}
            />{" "}
            Request failover
          </label>
          <details>
            <summary>Model assumptions</summary>Serial path. Demand is scaled
            from the nominal rate. Reserve throughput is 70% after 10 minutes
            plus delay when permitted. Drain capacity is 50% of nominal
            throughput after repair. Times round up to whole minutes.
          </details>
          <h3>Activity</h3>
          {runs.map((r, i) => (
            <button className="entry" key={i} onClick={() => patch(r.config)}>
              Restore {i + 1} · {industries[r.config.sector].name} ·{" "}
              {r.result.total} min
            </button>
          ))}
          <button disabled={!runs.length} onClick={() => save("twins", runs)}>
            Export runs
          </button>
          <a href={link("crisis")} className="external">
            Continue to Crisis Room →
          </a>
        </aside>
      </div>
    </>
  );
}
