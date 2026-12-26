import { allocation } from "./investment";
import { useState } from "react";
import { stats, resources } from "../console/project";
import { editions } from "../console/editions";
import { residualScore } from "../workspace/risk";
import { today } from "../studio/model";
import { Title, useDesk, Field } from "./shared";
import "./academy.css";
const challenges = [
  [
    "Select an initiative",
    "Address the highest supported exposure",
    "Select the easiest gap",
    "Compare service impact and residual risk before counting closed items.",
  ],
  [
    "Allocate 100 fictional units",
    "60 continuity and 40 assurance",
    "90 continuity and 30 assurance",
    "Exceeding the cap requires a revised proposal. Assurance capacity still has to be funded.",
  ],
  [
    "Approve a treatment",
    "Require named risk authority and expiry",
    "Accept indefinitely on a project lead’s word",
    "A time-bound decision identifies who may accept risk and when to revisit it.",
  ],
  [
    "Supplier service has failed",
    "Invoke a tested fallback and escalate",
    "Wait for the supplier’s next report",
    "Continuity depends on an exercised alternate route and timely escalation.",
  ],
  [
    "Defend an uncertain rating",
    "Report the evidence gap separately",
    "Treat every rating as independently tested",
    "Implementation and tested evidence have different denominators.",
  ],
];
export default function Board() {
  const { p, f, pro, link, status, update } = useDesk(),
    s = stats(p);
  const g = p.governance ?? {
    industry: "",
    objective: "",
    rubric: "",
    decisions: [],
    snapshots: [],
  };
  const risks = p.risks
    .filter((r) => r.status !== "Closed")
    .sort((a, b) => residualScore(b) - residualScore(a));
  const supported = s.scored.filter((x) => status(x.id) === "Supported").length;
  const current = s.scored.length ? +s.current.toFixed(2) : null,
    target = s.scored.length
      ? +(s.scored.reduce((n, v) => n + v.target, 0) / s.scored.length).toFixed(
          2,
        )
      : null;
  const snapshot = {
    date: today(),
    rated: s.scored.length,
    total: s.applicable.length,
    mean: current,
    supported,
  };
  const conclusion = risks.some((r) => residualScore(r) >= pro.threshold)
    ? "Escalate risks at or above tolerance"
    : supported < s.scored.length
      ? "Resolve evidence gaps before relying on ratings"
      : s.scored.length < s.applicable.length
        ? "Complete the assessment before prioritising investment"
        : "Review residual risk and confirm next actions";
  const [i, pick] = useState(0),
    [owner, O] = useState(pro.owner),
    [reason, R] = useState(""),
    [option, H] = useState(""),
    [risk, K] = useState(""),
    [message, M] = useState("");
  const tasks = p.tasks.map((t) => ({
      ...t,
      rate: resources.find((x) => x.id === t.resourceId)?.rate ?? 0,
    })),
    cost = tasks.reduce((n, t) => n + t.effort * t.rate, 0);
  const data = {
    name: p.name,
    framework: editions[f].edition,
    conclusion,
    current,
    target,
    snapshot,
    risks,
    governance: g,
    controls: s.rows.map((r) => ({ ...r, confidence: status(r.id) })),
    tasks,
    proofs: pro.proofs,
    cost,
    budget: pro.settings.budget,
  };
  async function output(type: "xlsx" | "pptx") {
    try {
      M("Preparing local export…");
      await (await import("./boardExports"))[type](data);
      M("Export prepared. Check your downloads.");
    } catch {
      M("Could not create the file. Keep a JSON backup and retry.");
    }
  }
  const q = challenges[i];
  const urgent = risks.some((x) => residualScore(x) >= pro.threshold);
  const [continuity, setContinuity] = useState(urgent ? 60 : 40);
  const [assurance, setAssurance] = useState(urgent ? 40 : 60);
  const plan = allocation(continuity, assurance, urgent);
  const consequences = [
    [
      "Prioritise the highest supported exposure. Verify the residual score after treatment.",
      "The easiest gap closes first. The largest supported exposure remains in the queue.",
    ],
    [plan.outcome, allocation(90, 30, urgent).outcome],
    [
      "The exception has a review point. Escalate it if the treatment misses its deadline.",
      "No authorised end date exists. Return the exception to the accountable risk owner.",
    ],
    [
      "The tested fallback gives the service owner a recovery route. Check transaction integrity before returning.",
      "The outage continues while the team waits. The service owner must now decide when to invoke recovery.",
    ],
    [
      "The board can distinguish the observed rating from the unverified portion.",
      "The brief overstates confidence. Withdraw the claim and reconcile evidence before resubmission.",
    ],
  ];
  const choices =
    i === 1 ? [plan.label, "Submit the 90 / 30 proposal"] : q.slice(1, 3);
  const position = choices.indexOf(option);
  const points = position !== 0 ? 0 : i === 1 ? plan.score : 100;
  const impact = position < 0 ? "" : consequences[i][position];
  const last = g.snapshots[g.snapshots.length - 1];
  const [band, selectBand] = useState<number | null>(null);
  const matrix = [5, 4, 3, 2, 1].map((impact) =>
    [1, 2, 3, 4, 5].map((likelihood) =>
      risks.filter(
        (r) =>
          r.residualImpact === impact && r.residualLikelihood === likelihood,
      ),
    ),
  );
  return (
    <div className="academy">
      <Title
        title="Executive Boardroom"
        sub={p.name + " · " + editions[f].edition}
      >
        <button className="btn" onClick={() => output("xlsx")}>
          Excel workpapers
        </button>
        <button className="btn" onClick={() => output("pptx")}>
          PowerPoint brief
        </button>
      </Title>
      <section className="panel">
        <h2>{conclusion}</h2>
        <p>
          {snapshot.rated} / {snapshot.total} applicable items rated ·{" "}
          {supported} supported by current evidence · {risks.length} open risks
        </p>
        {(
          [
            ["Current", current],
            ["Target", target],
          ] as const
        ).map(([title, v]) => (
          <label key={title}>
            {title} · {v ?? "Unrated"}{" "}
            {v !== null && <meter min="0" max="4" value={v} />}
          </label>
        ))}
        <small>
          Simple means on the same rated items, 0–4. Exclusions and unrated
          items are omitted from both means. These are internal ratings.
        </small>
        <p>
          Evidence coverage · {supported} of {s.scored.length} rated items
          supported
          {s.scored.length
            ? " (" + Math.round((100 * supported) / s.scored.length) + "%)"
            : " · no rated sample"}
          . {s.applicable.length - s.scored.length} applicable items await a
          rating.
        </p>
        {last && (
          <p>
            Since {last.date} · {snapshot.rated - last.rated} change in rated
            count · {snapshot.supported - last.supported} change in supported
            count.{" "}
            {current !== null &&
            last.mean !== null &&
            last.total === snapshot.total &&
            last.rated === snapshot.rated
              ? "Mean change " +
                (current - last.mean).toFixed(2) +
                ". Check that scope and samples match before interpreting this change."
              : "Mean comparison withheld because coverage changed or a rating is missing."}
          </p>
        )}
        <details>
          <summary>Review domain gaps</summary>
          {s.profiles.map((h) => (
            <p key={h.id}>
              {h.title} · {h.assessed}/{h.total} rated · current{" "}
              {h.assessed ? h.current.toFixed(2) : "—"} · all applicable targets{" "}
              {h.total ? h.target.toFixed(2) : "—"}
            </p>
          ))}
        </details>
      </section>
      <div className="grid wide">
        <section className="panel">
          <h2>Priority risks</h2>
          <p>Residual likelihood × impact · escalate at {pro.threshold}/25</p>
          {risks.length ? (
            <div className="risk-map">
              <table>
                <caption>
                  Open risks by residual impact ↓ and likelihood →
                </caption>
                <thead>
                  <tr>
                    <th scope="col">I / L</th>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <th scope="col" key={n}>
                        {n}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {matrix.map((row, y) => (
                    <tr key={y}>
                      <th scope="row">{5 - y}</th>
                      {row.map((cell, x) => {
                        const n = y * 5 + x;
                        return (
                          <td key={x}>
                            {cell.length ? (
                              <button
                                className="btn"
                                data-high={(5 - y) * (x + 1) >= pro.threshold}
                                aria-pressed={band === n}
                                aria-label={
                                  "Impact " +
                                  (5 - y) +
                                  ", likelihood " +
                                  (x + 1) +
                                  ", " +
                                  cell.length +
                                  " open risks"
                                }
                                onClick={() =>
                                  selectBand(band === n ? null : n)
                                }
                              >
                                {cell.length}
                              </button>
                            ) : (
                              "–"
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
              <small>
                {risks.filter((r) => residualScore(r) >= pro.threshold).length}{" "}
                at or above tolerance. Select a count to inspect the underlying
                risks.
              </small>
              {band !== null && (
                <div role="status">
                  {matrix[Math.floor(band / 5)][band % 5].map((x) => (
                    <p key={x.id}>
                      {x.id} · {x.threat} · {x.owner} ·{" "}
                      {x.reviewDate || "Review date missing"}
                    </p>
                  ))}
                  <button className="btn" onClick={() => selectBand(null)}>
                    Clear selection
                  </button>
                </div>
              )}
            </div>
          ) : (
            <p>
              No open risks recorded. Check completeness before relying on this
              result.
            </p>
          )}
          {risks.slice(0, 5).map((r) => (
            <details key={r.id}>
              <summary>
                {residualScore(r)}/25 · {r.threat}
              </summary>
              <p>
                {r.businessImpact} · {r.treatment} · {r.owner} · {r.reviewDate}
              </p>
              <p>
                {r.controls} · {r.evidence}
              </p>
              <a
                className="external"
                href={link("evidence", r.controls.split(";")[0])}
              >
                Inspect evidence
              </a>
            </details>
          ))}
          <a className="external" href={link("risks")}>
            Manage risks & findings
          </a>
          <h3>Investment scenario</h3>
          <p>
            {cost.toLocaleString()} of {pro.settings.budget.toLocaleString()}{" "}
            budget units · effort hours × role rates.{" "}
            {cost > pro.settings.budget
              ? "Reprioritise over-budget actions."
              : "Within the modelled cap."}
          </p>
          {tasks.slice(0, 5).map((t) => (
            <p key={t.id}>
              {t.title} · {t.owner} · {t.deadline || "No deadline"} · {t.status}{" "}
              · {t.effort}h × {t.rate}
            </p>
          ))}
          <a className="external" href={link("plan")}>
            Compare plans
          </a>
        </section>
        <section className="panel">
          <h2>Engagement terms</h2>
          {(["industry", "objective", "rubric"] as const).map((k) => (
            <Field
              key={k}
              name={
                {
                  industry: "Industry",
                  objective: "Scope objective",
                  rubric: "Rating guidance for the 0–4 scale",
                }[k]
              }
              value={g[k]}
              set={(v) => update({ governance: { ...g, [k]: v } })}
            />
          ))}
          <button
            className="btn"
            disabled={g.snapshots.length >= 120}
            onClick={() =>
              update({
                governance: { ...g, snapshots: [...g.snapshots, snapshot] },
              })
            }
          >
            Capture snapshot
          </button>
          {g.snapshots.map((v, j) => (
            <p key={j}>
              {v.date} · {v.rated}/{v.total} rated · {v.mean ?? "Unrated"} ·{" "}
              {v.supported} supported
            </p>
          ))}
        </section>
      </div>
      <section className="panel">
        <h2>Management decisions</h2>
        <p>
          Simulated governance challenge. Record the decision maker and
          rationale for the selected risk.
        </p>
        <Field
          name="Challenge"
          options={challenges.map((x) => x[0])}
          value={q[0]}
          set={(v) => {
            pick(challenges.findIndex((x) => x[0] === v));
            H("");
            M("");
          }}
        />
        <Field
          name="Linked risk"
          options={["", ...risks.map((x) => x.id)]}
          value={risk}
          set={K}
        />
        <Field name="Decision owner" value={owner} set={O} />
        {i === 1 && (
          <fieldset className="allocation">
            <legend>Investment rehearsal · 100 fictional units</legend>
            <p>
              {urgent
                ? "A risk exceeds or meets tolerance. Prioritise continuity."
                : "No risk currently meets tolerance. Prioritise evidence review."}{" "}
              The rehearsal needs {plan.minimum} units and the retest needs{" "}
              {100 - plan.minimum}. Each funded unit up to each need earns one
              point. Exceeding the cap voids the proposal.
            </p>
            <label>
              Continuity · {continuity}
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                value={continuity}
                onChange={(e) => {
                  setContinuity(+e.target.value);
                  H("");
                  M("");
                }}
              />
            </label>
            <label>
              Assurance · {assurance}
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                value={assurance}
                onChange={(e) => {
                  setAssurance(+e.target.value);
                  H("");
                  M("");
                }}
              />
            </label>
            <p aria-live="polite">
              {plan.remaining < 0
                ? -plan.remaining + " over budget"
                : plan.remaining + " units unallocated"}{" "}
              · {plan.outcome}
            </p>
          </fieldset>
        )}
        <div className="line">
          {choices.map((v) => (
            <button
              key={v}
              className={"btn " + (option === v ? "primary" : "")}
              aria-pressed={option === v}
              onClick={() => {
                H(v);
                M("");
              }}
            >
              {v}
            </button>
          ))}
        </div>
        {option && <p aria-live="polite">{impact}</p>}
        <Field
          name="Decision rationale and review conditions"
          type="area"
          value={reason}
          set={R}
          max={2000}
        />
        <button
          className="btn primary"
          disabled={
            !option ||
            !owner.trim() ||
            reason.trim().length < 12 ||
            g.decisions.length >= 250
          }
          onClick={() => {
            const score = points;
            update({
              governance: {
                ...g,
                decisions: [
                  ...g.decisions,
                  {
                    challenge: q[0],
                    option,
                    owner,
                    reason,
                    date: today(),
                    score,
                    risk,
                  },
                ],
              },
            });
            M(score + "/100 · " + impact + " " + q[3]);
            R("");
            H("");
          }}
        >
          Record decision
        </button>
        {g.decisions.map((v, j) => (
          <details key={j}>
            <summary>
              {v.date} · {v.challenge} · {v.score}/100
            </summary>
            {v.risk} {v.option} · {v.owner} · {v.reason}
          </details>
        ))}
      </section>
      <p role="status">{message}</p>
    </div>
  );
}
