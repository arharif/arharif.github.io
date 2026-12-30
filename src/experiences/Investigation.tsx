import { useState } from "react";
import { z } from "zod";
import { useLabDraft } from "./labDraft";

const cases = [
  [
    "Settlement delay",
    "How long did payments remain unavailable after the infrastructure recovered?",
    [
      "08:10 · Gateway · First successful health check",
      "08:12 · Support · Operator believes the queue is clear",
      "08:22 · Ledger · First successful end-to-end reconciliation",
      "08:09 · Facilities · Generator available",
    ],
    0,
    2,
    12,
    "Ledger reconciliation proves the end-to-end path worked at that time. It cannot establish that every prior transaction succeeded.",
  ],
  [
    "Expired access",
    "How long could the contractor retain a session after the approved cutoff?",
    [
      "14:00 · HR · Change request opened",
      "14:05 · Access policy · Approved access window ends",
      "14:08 · Ticket · Closure reported by email",
      "14:24 · Session manager · Last active session revoked",
    ],
    1,
    3,
    19,
    "Compare the authorised window with session invalidation. This bounds exposure without claiming misuse.",
  ],
  [
    "Alert delivery",
    "How long between loss of telemetry and the first responder acknowledgement?",
    [
      "16:32 · Monitor · Last expected heartbeat missed",
      "16:35 · Reports · Weekly digest sent",
      "16:42 · Pager · On-call responder acknowledges the gap",
      "16:45 · Collector · Signal restored",
    ],
    0,
    2,
    10,
    "Acknowledgement and restoration measure different intervals. A digest is not a response receipt.",
  ],
] as const;
const schema = z.strictObject({
  selected: z.array(z.number().int().min(0).max(3)).max(4),
  minutes: z.string().regex(/^\d{0,3}$/),
  note: z.string().max(600),
});
export default function Investigation({ week }: { week: number }) {
  const [id, change] = useState(0);
  return (
    <section className="xp-panel" aria-label="Investigation workbench">
      <h2>Investigate a service record</h2>
      <label>
        Fictional case
        <select value={id} onChange={(e) => change(+e.target.value)}>
          {cases.map(([title], i) => (
            <option value={i} key={title}>
              {title}
            </option>
          ))}
        </select>
      </label>
      <FileReview id={id} key={week + "-" + id} week={week} />
    </section>
  );
}
function FileReview({ week, id }: { week: number; id: number }) {
  const [, question, events, start, end, duration, interpretation] = cases[id];
  const { data, edit, undo, reset, canUndo, warning } = useLabDraft(
    "file:" + week + ":" + id,
    schema,
    { selected: [], minutes: "", note: "" },
  );
  const [tested, run] = useState(false),
    [hint, reveal] = useState(0);
  const chain = data.selected;
  const result =
    chain.length !== 2
      ? "Select the two records that establish the interval."
      : chain[0] !== start || chain[1] !== end
        ? "Check the start event and the source that can confirm the end. Keep them in chronological order."
        : +data.minutes !== duration
          ? "The records are relevant. Recalculate elapsed minutes."
          : data.note.trim().length < 20
            ? "Draft a finding with the effect and one limitation."
            : "Interval and records verified. Compare your finding with the analyst note. " +
              interpretation +
              " Your narrative needs human review.";
  return (
    <div onChangeCapture={() => run(false)}>
      <p>{question}</p>
      <p>
        Select source records in order. All times use the same fictional clock.
      </p>
      {events.map((s, i) => (
        <p key={s}>
          <button
            className="hx-btn"
            aria-pressed={chain.includes(i)}
            onClick={() => {
              run(false);
              edit({
                selected: chain.includes(i)
                  ? chain.filter((j) => j !== i)
                  : [...chain, i],
              });
            }}
          >
            {s}
          </button>
        </p>
      ))}
      <ol>
        {chain.map((i) => (
          <li key={i}>{events[i]}</li>
        ))}
      </ol>
      <label>
        Elapsed minutes
        <input
          inputMode="numeric"
          maxLength={3}
          value={data.minutes}
          onChange={(e) => edit({ minutes: e.target.value })}
        />
      </label>
      <label>
        Finding and limitation
        <textarea
          rows={3}
          maxLength={600}
          value={data.note}
          onChange={(e) => edit({ note: e.target.value })}
        />
      </label>
      <p>Fictional notes only. Stored on this browser by case and week.</p>
      <div className="hx-actions">
        <button onClick={() => run(true)}>Check finding</button>
        <button onClick={() => reveal(hint + 1)}>Investigation hint</button>
        <button
          disabled={!canUndo}
          onClick={() => {
            undo();
            run(false);
          }}
        >
          Undo evidence edit
        </button>
        <button
          onClick={() => {
            reset();
            run(false);
            reveal(0);
          }}
        >
          Reset case file
        </button>
      </div>
      {hint > 0 && (
        <p>
          {hint === 1
            ? "Identify what starts the clock."
            : "Distinguish system records from an operator’s assumptions. Subtract the timestamps."}
        </p>
      )}
      {tested && <p role="status">{result}</p>}
      {warning && <p role="alert">{warning}</p>}
    </div>
  );
}
