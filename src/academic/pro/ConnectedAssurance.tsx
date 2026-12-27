import { useState } from "react";
import { catalogue } from "../console/catalogue";
import {
  editions,
  frameworkIds,
  names,
  type Framework,
} from "../console/editions";
import { today } from "../studio/model";
import { intelligence } from "./intelligence";
import { useDesk } from "./shared";

export function ConnectedAssurance() {
  const { p, f, link, update, item } = useDesk();
  const report = intelligence(p);
  const [origin, select] = useState(item);
  const [target, choose] = useState<Framework>(
    frameworkIds.find((x) => x !== f)!,
  );
  const [destination, pick] = useState("");
  const [reason, explain] = useState("");
  const [limitations, limit] = useState("");
  const [boundary, scope] = useState("");
  const [reviewer, review] = useState("");
  const [confidence, grade] = useState<"Low" | "Moderate" | "High">("Low");
  const [relation, relate] = useState<"Supports" | "Related" | "Partial">(
    "Partial",
  );
  const row =
    report.evidence.find((r) => r.id === origin) ?? report.evidence[0];
  const duplicate = report.mappings.some(
    (m) =>
      m.origin === row?.id &&
      m.target === target &&
      m.destination === destination,
  );
  const choices = catalogue(target).items.filter((r) => !r.withdrawn);
  const ready =
    row?.tested &&
    !duplicate &&
    choices.some((r) => r.id === destination) &&
    [reason, limitations, reviewer, boundary].every((s) => s.trim()) &&
    report.mappings.length < 250;
  function record() {
    if (!ready) return;
    update({
      mappings: [
        ...report.mappings,
        {
          origin: row.id,
          sourceEdition: editions[f].edition,
          target,
          targetEdition: editions[target].edition,
          destination,
          reason,
          reviewer,
          date: today(),
          relation,
          confidence,
          boundary,
          limitations,
          evidence: row.v.reference,
        },
      ],
    });
    pick("");
    explain("");
    limit("");
  }
  return (
    <section className="panel connected-register">
      <h2>Evidence intelligence centre</h2>
      <p>
        {report.metrics.assessed
          ? report.supported +
            " of " +
            report.metrics.assessed +
            " assessed references have complete metadata."
          : "Evidence coverage unavailable until testing begins."}{" "}
        Reviews are {p.demo ? "simulated" : "self-reported"}. Independent
        verification is unavailable.
      </p>
      <details>
        <summary>
          Evidence register · {report.evidence.length} references
        </summary>
        {report.evidence.map(({ id, state, v, support }) => (
          <details key={id}>
            <summary>
              {id} · {v.reference} · {state}
            </summary>
            <p>
              Evidence ID {report.identity?.id ?? "Legacy"}/{f}/{id}
            </p>
            <p>
              {support} · {v.source || "Source missing"} ·{" "}
              {v.custodian || "Owner missing"}
            </p>
            <p>
              {v.observation || "Undated"} · {v.procedure || "Method missing"} ·{" "}
              {v.basisSample || "Sample unknown"}
            </p>
            <p>
              {v.test || "Result missing"} · {v.review || "Unreviewed"} ·{" "}
              {v.reviewer || "Reviewer unknown"} · {v.reviewed || "Undated"}
            </p>
            <p>
              Expiry {v.expires || "unknown"} · Retention{" "}
              {v.retention || "unknown"} · Dependencies{" "}
              {v.dependency || "unknown"} ·{" "}
              {v.limitations || "Limitations missing"}
            </p>
            <a className="external" href={link("assess", id)}>
              Inspect test and remediation →
            </a>
          </details>
        ))}
      </details>
      <details>
        <summary>Previous findings · {report.l.revisions?.length ?? 0}</summary>
        {report.l.revisions?.map(({ at, id, record, scope }, i) => (
          <details key={i}>
            <summary>
              {id} · {at} · {record.finding}
            </summary>
            <p>
              {scope.boundary} · {record.reference} · {record.test} ·{" "}
              {record.review} · {record.reviewer} · {record.progress}
            </p>
          </details>
        ))}
      </details>
      <h3>X1 Connected Assurance</h3>
      <p>
        Map a shared control to another edition. Evidence stays with this
        engagement. Every target needs its own applicability decision, test and
        retest. Links never change another project's findings.
      </p>
      {report.mappings.map((m) => {
        const source = report.evidence.find((r) => r.id === m.origin);
        const stale =
          !source?.tested ||
          m.evidence !== source.v.reference ||
          m.sourceEdition !== editions[f].edition ||
          m.targetEdition !== editions[m.target].edition ||
          m.date < source.v.reviewed;
        return (
          <details key={[m.origin, m.target, m.destination].join("|")}>
            <summary>
              {m.origin} → {names[m.target]} · {m.destination} ·{" "}
              {stale ? "Review needed" : m.relation}
            </summary>
            <p>
              {m.sourceEdition} → {m.targetEdition} · {m.boundary} ·{" "}
              {m.evidence}
            </p>
            <p>
              {m.reason} · {m.limitations} · {m.confidence} confidence
            </p>
            <p>
              {m.reviewer} · {m.date} · self-recorded
            </p>
            <a className="external" href={link("assess", m.origin)}>
              Review source control
            </a>
          </details>
        );
      })}
      {row ? (
        <details>
          <summary>Link a control and its evidence</summary>
          <div className="formgrid">
            <label>
              Source control
              <select value={row.id} onChange={(e) => select(e.target.value)}>
                {report.evidence.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.id} · {r.v.reference}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Target edition
              <select
                value={target}
                onChange={(e) => {
                  choose(e.target.value as Framework);
                  pick("");
                }}
              >
                {frameworkIds
                  .filter((x) => x !== f)
                  .map((x) => (
                    <option key={x} value={x}>
                      {editions[x].edition}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              Target reference
              <select
                value={destination}
                onChange={(e) => pick(e.target.value)}
              >
                <option value="">Choose reference</option>
                {choices.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.id} · {r.title}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Relationship
              <select
                value={relation}
                onChange={(e) => relate(e.target.value as typeof relation)}
              >
                <option>Partial</option>
                <option>Supports</option>
                <option>Related</option>
              </select>
            </label>
            <label>
              Confidence
              <select
                value={confidence}
                onChange={(e) => grade(e.target.value as typeof confidence)}
              >
                <option>Low</option>
                <option>Moderate</option>
                <option>High</option>
              </select>
            </label>
            <label>
              Shared service and scope
              <input
                value={boundary}
                maxLength={240}
                onChange={(e) => scope(e.target.value)}
              />
            </label>
            <label>
              Mapping rationale
              <input
                value={reason}
                maxLength={1200}
                onChange={(e) => explain(e.target.value)}
              />
            </label>
            <label>
              Mapping limitations
              <input
                value={limitations}
                maxLength={240}
                onChange={(e) => limit(e.target.value)}
              />
            </label>
            <label>
              Mapping reviewer
              <input
                value={reviewer}
                maxLength={240}
                onChange={(e) => review(e.target.value)}
              />
            </label>
          </div>
          {!row.tested && <p>Choose a completed test to link evidence.</p>}
          {duplicate && <p>This relationship is already recorded.</p>}
          <button className="btn" disabled={!ready} onClick={record}>
            Record link
          </button>
        </details>
      ) : (
        <a className="external" href={link("assess")}>
          Record a source assessment
        </a>
      )}
    </section>
  );
}
