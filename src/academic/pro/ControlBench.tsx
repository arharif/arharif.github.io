import { useState } from "react";
import { z } from "../studio/schema";
import { useJournal } from "./Practice";

const controls = ["Restore rehearsal", "Access expiry", "Source heartbeat"];
const slots = [
  [
    "Supplier portal",
    "Contractors retain access after the shift ends.",
    1,
    "Session lifetime in hours",
    8,
    "An unattended session can outlive the maintenance window.",
  ],
  [
    "Transaction archive",
    "Recover the order book within two hours.",
    0,
    "Time to restore in hours",
    2,
    "Order processing misses its recovery objective.",
  ],
  [
    "Event collector",
    "Detect an interrupted feed within five minutes.",
    2,
    "Missing signal alert in minutes",
    5,
    "The operations team cannot distinguish a quiet feed from a failed source.",
  ],
] as const;
const slot = z.object({
  control: z.number().int().min(-1).max(2),
  limit: z.number().int().min(1).max(60),
});
const model = z.array(slot).length(3);
const initial = slots.map(() => ({ control: -1, limit: 15 }));
type Config = typeof initial;

export function ControlBench() {
  const { history, append, warning } = useJournal("control-bench", model);
  const [selected, pick] = useState(0),
    [show, run] = useState(false),
    [hint, reveal] = useState(0);
  const [undo, record] = useState<Config[]>([]);
  const config = history.at(-1) || initial;
  const checks = slots.map(
    ([, , required, , limit], i) =>
      config[i].control === required && config[i].limit <= limit,
  );
  function apply(next: Config) {
    if (!model.safeParse(next).success) return;
    record([...undo.slice(-19), config]);
    append(next);
    run(false);
  }
  function change(i: number, changes: Partial<Config[number]>) {
    apply(config.map((v, j) => (j === i ? { ...v, ...changes } : v)));
  }
  return (
    <section className="panel control-bench">
      <h2>Safeguard assignment</h2>
      <p>
        A maintenance shift lasts eight hours. Keep access within the shift,
        recover orders on time and detect missing telemetry. Drag a safeguard
        onto an asset or select it and choose Assign.
      </p>
      <div className="line" role="group" aria-label="Safeguards">
        {controls.map((c, i) => (
          <button
            draggable
            key={c}
            aria-pressed={i === selected}
            onClick={() => pick(i)}
            onDragStart={(e) => {
              e.dataTransfer.setData("application/x-x1-safeguard", String(i));
              pick(i);
            }}
          >
            {c}
          </button>
        ))}
      </div>
      <div className="v7-summary">
        {slots.map(([asset, goal, required, label, , impact], i) => (
          <article
            key={asset}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const id = e.dataTransfer.getData("application/x-x1-safeguard");
              if (/^[012]$/.test(id)) change(i, { control: Number(id) });
            }}
          >
            <h3>{asset}</h3>
            <p>{goal}</p>
            <button
              aria-label={"Assign to " + asset}
              onClick={() => change(i, { control: selected })}
            >
              Assign · {controls[selected]}
            </button>
            <p>Assigned · {controls[config[i].control] || "None"}</p>
            <label>
              {label}
              <input
                type="range"
                min={1}
                max={60}
                value={config[i].limit}
                onChange={(e) => change(i, { limit: Number(e.target.value) })}
              />
              <output>{config[i].limit}</output>
            </label>
            {show && (
              <p>
                {checks[i]
                  ? "Objective met"
                  : (config[i].control === required
                      ? "Check the configured time. "
                      : "Check the safeguard. ") + impact}
              </p>
            )}
          </article>
        ))}
      </div>
      <div className="line">
        <button className="primary" onClick={() => run(true)}>
          Test safeguards
        </button>
        <button
          disabled={!undo.length}
          onClick={() => {
            append(undo.at(-1)!);
            record(undo.slice(0, -1));
            run(false);
          }}
        >
          Undo assignment or setting
        </button>
        <button
          onClick={() => {
            if (window.confirm("Reset these three safeguards?")) {
              apply(initial);
              reveal(0);
            }
          }}
        >
          Reset safeguards
        </button>
        <button onClick={() => reveal(Math.min(2, hint + 1))}>
          Assignment hint
        </button>
      </div>
      {hint > 0 && (
        <p>
          Consider whether each problem concerns access, recovery or visibility.{" "}
          {hint > 1 &&
            "Compare the configured interval with the business deadline, including the unit."}
        </p>
      )}
      <p role="status">
        {show &&
          checks.filter(Boolean).length +
            " of 3 objectives met. " +
            (checks.every(Boolean)
              ? "All three tests passed."
              : "Adjust the failed settings and retry.")}
      </p>
      {warning && <p role="alert">{warning}</p>}
    </section>
  );
}
