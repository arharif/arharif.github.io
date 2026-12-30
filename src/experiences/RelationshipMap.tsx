import { useState } from "react";
import { z } from "zod";
import { useLabDraft } from "./labDraft";
const paths = [
  [
    "Payment queue",
    "Service restored with outstanding items",
    "Reconcile the backlog",
    "Timed settlement report",
  ],
  [
    "Administrator role",
    "Excess privileges after transfer",
    "Revoke inherited permissions",
    "Dated entitlement comparison",
  ],
  [
    "Incident queue",
    "Late escalation",
    "Page the duty lead",
    "Acknowledgement timeline",
  ],
  [
    "Decision model",
    "Unreviewed high-impact decision",
    "Require human release",
    "Override log and sampled decisions",
  ],
];
const columns = ["Asset", "Risk", "Safeguard", "Evidence"];
const model = z.strictObject({
  links: z.array(z.number().int().min(-1).max(3)).length(4),
});
export function RelationshipMap({ id }: { id: number }) {
  const { data, edit, undo, reset, canUndo, warning } = useLabDraft(
    "atlas:" + id,
    model,
    { links: [id, -1, -1, -1] },
  );
  const [show, check] = useState(false),
    [hint, reveal] = useState(0);
  const wrong = data.links.findIndex((n) => n !== id);
  return (
    <section className="x1-inquiry" aria-label="Relationship map">
      <h2>Build the evidence chain</h2>
      <p>
        Connect the selected asset to its exposure, a safeguard and a record
        that tests it. Each framework still needs its own assessment.
      </p>
      <div className="hx-actions">
        {columns.map((c, i) => (
          <label key={c}>
            {c}
            <select
              disabled={!i}
              value={data.links[i]}
              onChange={(e) => {
                check(false);
                edit({
                  links: data.links.map((n, j) =>
                    j === i ? +e.target.value : n,
                  ),
                });
              }}
            >
              <option value={-1}>Select a node</option>
              {paths
                .map((_, j) => (i * 3 + j) % 4)
                .map((k) => (
                  <option key={k} value={k}>
                    {paths[k][i]}
                  </option>
                ))}
            </select>
          </label>
        ))}
      </div>
      <p aria-live="polite">
        {data.links.map((n, j) => paths[n]?.[j] || "Unlinked").join(" → ")}
      </p>
      <div className="hx-actions">
        <button onClick={() => check(true)}>Validate chain</button>
        <button onClick={() => reveal(hint + 1)}>Mapping hint</button>
        <button
          disabled={!canUndo}
          onClick={() => {
            undo();
            check(false);
          }}
        >
          Undo connection
        </button>
        <button
          onClick={() => {
            reset();
            check(false);
            reveal(0);
          }}
        >
          Reset map
        </button>
      </div>
      {hint > 0 && (
        <p>
          {hint === 1
            ? "Start with how the asset could fail."
            : "Find a safeguard that addresses the failure directly. Then identify a record of its operation."}
        </p>
      )}
      {show && (
        <p role="status">
          {wrong < 0
            ? "Chain connected. Review the source and period before relying on this evidence."
            : columns[wrong] +
              " needs review. " +
              [
                "Choose the current asset.",
                "Check what could happen to this asset.",
                "Which safeguard interrupts this failure?",
                "Look for an observable result of this safeguard.",
              ][wrong]}
        </p>
      )}
      {warning && <p role="alert">{warning}</p>}
    </section>
  );
}
