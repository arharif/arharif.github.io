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
          }}
        />
        <Field
          name="Linked risk"
          options={["", ...risks.map((x) => x.id)]}
          value={risk}
          set={K}
        />
        <Field name="Decision owner" value={owner} set={O} />
        <div className="line">
          {q.slice(1, 3).map((v) => (
            <button
              key={v}
              className={"btn " + (option === v ? "primary" : "")}
              onClick={() => H(v)}
            >
              {v}
            </button>
          ))}
        </div>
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
            const score = option === q[1] ? 100 : 0;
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
            M(score + "/100 · " + q[3]);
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
