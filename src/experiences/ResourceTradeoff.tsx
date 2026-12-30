import { useState } from "react";
import { z } from "zod";
import { useLabDraft } from "./labDraft";
import { recovery, type Scenario } from "@/lib/recovery";
const units = z.number().int().min(0).max(6);
const schema = z.strictObject({
  routing: units,
  processing: units,
  checks: units,
});
export function ResourceTradeoff({ scenario: s }: { scenario: Scenario }) {
  const { data, edit, undo, reset, canUndo, warning } = useLabDraft(
    "queue",
    schema,
    { routing: 0, processing: 0, checks: 0 },
  );
  const [validated, run] = useState(false),
    [hint, reveal] = useState(0);
  const total = data.routing + data.processing + data.checks;
  const revised = {
    ...s,
    failover: Math.max(0, s.failover - 3 * data.routing),
    capacity: Math.min(800, s.capacity + 40 * data.processing),
  };
  const result = recovery(revised);
  const status =
    total > 6
      ? "Plan blocked. Reassign " + (total - 6) + " excess units."
      : data.checks < 2
        ? "Hold release. Independent reconciliation needs two staff units."
        : result.margin === null || result.margin < 0
          ? "Time objective missed. " + result.action
          : "Within the staffing and time limits. Confirm the rehearsal before releasing payments.";
  return (
    <section className="x1-inquiry" aria-label="Resource allocation">
      <h2>Allocate six response units</h2>
      <p>
        Use the current queue inputs above. Each fictional routing unit removes
        up to three minutes of failover. Processing adds 40 items per minute per
        unit up to 800. Reserve two people to reconcile transactions in parallel
        with validation.
      </p>
      {(["routing", "processing", "checks"] as const).map((k) => (
        <p key={k}>
          <label>
            Units for {k} · {data[k]}{" "}
            <input
              type="range"
              min={0}
              max={6}
              value={data[k]}
              onChange={(e) => {
                run(false);
                edit({ [k]: +e.target.value });
              }}
            />
          </label>
        </p>
      ))}
      <p aria-live="polite">
        {total} / 6 allocated ·{" "}
        {total > 6
          ? "Over capacity"
          : result.total === null
            ? "Unstable queue"
            : result.total + " min to clear"}{" "}
        · {data.checks < 2 ? "Unverified reconciliation" : "Review staffed"}
      </p>
      <div className="hx-actions">
        <button onClick={() => run(true)}>Evaluate allocation</button>
        <button onClick={() => reveal(hint + 1)}>Allocation hint</button>
        <button
          disabled={!canUndo}
          onClick={() => {
            undo();
            run(false);
          }}
        >
          Undo allocation
        </button>
        <button
          onClick={() => {
            reset();
            run(false);
            reveal(0);
          }}
        >
          Reset allocation
        </button>
      </div>
      {hint > 0 && (
        <p>
          {hint === 1
            ? "Reserve review capacity before spending the rest."
            : "Compare the minutes saved by faster routing and faster queue processing. Some inputs require a change in demand."}
        </p>
      )}
      {validated && <p role="status">{status}</p>}
      {warning && <p role="alert">{warning}</p>}
    </section>
  );
}
