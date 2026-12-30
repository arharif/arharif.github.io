import { useState } from "react";
import { useDesk } from "./shared";
import { intelligence } from "./intelligence";
import { referenceDay } from "./referenceDay";
import {
  isOpenRisk,
  band,
  residualScore,
  type RiskRecord,
} from "../workspace/risk";

export function RiskSummary() {
  const { p, link, pro } = useDesk();
  const [by, group] = useState("Residual severity"),
    [key, pick] = useState("");
  const report = intelligence(p),
    now = referenceDay(p);
  const open = p.risks
    .filter(isOpenRisk)
    .sort((a, b) => residualScore(b) - residualScore(a));
  const overdue = report.actions.filter(
    (a) => a.open && a.v.due && a.v.due < now,
  );
  const refs = (r: RiskRecord) =>
    report.rows.filter(
      (a) =>
        a.v.risk === r.id ||
        r.controls
          .split(",")
          .map((c) => c.trim())
          .includes(a.id),
    );
  const dimension = (r: RiskRecord) =>
    (by === "Service"
      ? r.asset
      : by === "Accountability"
        ? r.owner
        : by === "Treatment"
          ? r.status
          : by === "Framework group"
            ? refs(r)[0]?.group
            : band(residualScore(r))) || "Unassigned";
  const groups = Array.from(new Set(open.map(dimension)));
  let angle = 0;
  const bands = ["Critical", "High", "Medium", "Low"];
  const arcs = bands.map((b, i) => {
    const start = angle;
    angle +=
      (360 * open.filter((r) => band(residualScore(r)) === b).length) /
      (open.length || 1);
    return (
      ["#ad3047", "#c35d14", "#dbad32", "#288067"][i] +
      " " +
      start +
      "deg " +
      angle +
      "deg"
    );
  });
  const samples = report.l.history
    .filter((h) => h.exposure)
    .slice()
    .sort((a, b) => a.at.localeCompare(b.at));
  const max = Math.max(
    1,
    ...samples.map((h) => Math.max(h.exposure!.open, h.exposure!.closed)),
  );
  return (
    <section className="panel" aria-label="Risk intelligence">
      <h2>
        Residual exposure · {p.demo ? "simulation" : "as of"} {now}
      </h2>
      <div className="v7-summary">
        <strong>
          {open.length} open ·{" "}
          {open.filter((r) => band(residualScore(r)) === "Critical").length}{" "}
          critical
        </strong>
        <strong>
          {open.filter((r) => residualScore(r) >= pro.threshold).length} at or
          above {pro.threshold} · {open.filter((r) => !r.owner.trim()).length}{" "}
          unassigned
        </strong>
        <strong>
          {p.risks.filter((r) => r.status === "Accepted").length} accepted
        </strong>
        <a href={link("roadmap")}>
          {overdue.length} overdue corrective actions
        </a>
      </div>
      {open.length > 0 && (
        <div className="x1-tracking">
          <div
            aria-hidden="true"
            className="x1-ring"
            style={{ background: "conic-gradient(" + arcs.join(",") + ")" }}
          >
            <b>{open.length}</b>
          </div>
          <div>
            <p>
              Open residual severity ·{" "}
              {bands
                .map(
                  (b) =>
                    b +
                    " " +
                    open.filter((r) => band(residualScore(r)) === b).length,
                )
                .join(" · ")}
            </p>
            <label>
              Break down open risks by{" "}
              <select
                value={by}
                onChange={(e) => {
                  group(e.target.value);
                  pick("");
                }}
              >
                {[
                  "Residual severity",
                  "Service",
                  "Accountability",
                  "Treatment",
                  "Framework group",
                ].map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
            {by === "Framework group" && (
              <p>
                First linked {report.m.title} group in register order. Unlinked
                risks are unassigned.
              </p>
            )}
            <div className="line">
              {groups.map((g) => (
                <button
                  key={g}
                  aria-pressed={key === g}
                  onClick={() => pick(key === g ? "" : g)}
                >
                  {g} · {open.filter((r) => dimension(r) === g).length}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      <details open={!!key}>
        <summary>
          Priorities by residual score · {key || "All open risks"}
        </summary>
        {open
          .filter((r) => !key || dimension(r) === key)
          .map((r) => (
            <div key={r.id} className="entry">
              <a className="external" href={link("risks", r.id)}>
                {residualScore(r)} / 25 · {r.threat} · {r.owner || "Unassigned"}
              </a>
              <p>
                {r.treatment || "No treatment recorded"} ·{" "}
                {r.evidence || "No evidence reference"}
              </p>
              {refs(r).map((a) => (
                <a key={a.id} className="external" href={link("assess", a.id)}>
                  {a.id} · {a.v.reference || "Missing reference"} ·{" "}
                  {a.v.action || "No action recorded"}
                </a>
              ))}
            </div>
          ))}
      </details>
      {samples.length > 0 && (
        <details>
          <summary>
            Open and closed risks over time ·{" "}
            {p.demo ? "fictional snapshots" : "saved snapshots"}
          </summary>
          {samples.map(({ at, exposure: e }, i) => (
            <div key={i} className="line">
              <time>{at.slice(0, 10)}</time>
              <label>
                Open {e!.open} <progress max={max} value={e!.open} />
              </label>
              <label>
                Closed {e!.closed} <progress max={max} value={e!.closed} />
              </label>
            </div>
          ))}
        </details>
      )}
    </section>
  );
}
