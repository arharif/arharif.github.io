import { useState } from "react";
import { Field, Title, useDesk } from "./shared";
import { intelligence, limitNotice, type Report } from "./intelligence";
import { totals } from "./methods";
import { Diagram } from "./Library";
import { today } from "../studio/model";
import {
  ClipboardCheck,
  FileSearch,
  Flag,
  ScanLine,
  ShieldCheck,
} from "lucide-react";
type Rows = Report["rows"];
const ratio = (a: number, b: number) =>
  b ? Math.round((100 * a) / b) + "%" : "—";
const series = [
  "var(--positive)",
  "var(--negative)",
  "var(--warning)",
  "var(--blue)",
  "var(--muted)",
  "var(--x1-secondary)",
  "var(--line)",
];
function counts(rows: Rows, key: string) {
  const bins = new Map<string, number>();
  for (const { v } of rows) {
    const value = v[key] || "Unknown";
    bins.set(value, (bins.get(value) || 0) + 1);
  }
  return Array.from(bins);
}
function Profile({
  data,
  select,
}: {
  data: Report;
  select: (id: string) => void;
}) {
  const { groups, m, rows } = data;
  const axes = groups.map((g) => {
    const a = rows.filter((r) => r.group === g.id && r.tested);
    return {
      ...g,
      n: a.length,
      current: a.filter((x) => x.state === m.states[0]).length,
      target: a.filter((x) => x.v.target === m.states[0]).length,
      gaps: a.filter((x) => x.gap).length,
    };
  });
  function point(i: number, n: number) {
    const a = (Math.PI * i) / 3;
    return [160 + Math.sin(a) * n, 136 - Math.cos(a) * n].join(",");
  }
  return (
    <section className="panel">
      <h2>Six-function Profiles</h2>
      <p>
        Achieved outcomes and targets on the same assessed set. No Tier or
        maturity score.
      </p>
      {axes.every((g) => g.n > 0) && (
        <svg
          className="radar"
          viewBox="0 0 320 272"
          role="img"
          aria-label="Share achieved and targeting achievement, by function. Counts follow."
        >
          {[25, 50, 75, 100].map((n) => (
            <polygon
              key={n}
              points={axes.map((_, i) => point(i, n)).join(" ")}
              fill="none"
              stroke="var(--line)"
            />
          ))}
          {(["target", "current"] as const).map((k, i) => (
            <polygon
              key={k}
              points={axes
                .map((g, j) => point(j, (100 * g[k]) / g.n))
                .join(" ")}
              strokeWidth="2.5"
              strokeDasharray={i ? "" : "6 3"}
              stroke={i ? "var(--accent)" : "var(--warning)"}
              fill={i ? "var(--accent)" : "var(--warning)"}
              fillOpacity=".12"
            />
          ))}
          {axes.map((g, i) => {
            const [x, y] = point(i, 126).split(",");
            return (
              <text
                x={x}
                y={y}
                key={g.id}
                fontSize={12}
                fill="currentColor"
                dy="4"
                textAnchor="middle"
              >
                {g.title}
              </text>
            );
          })}
        </svg>
      )}
      <small>Current (solid) / target (dashed) · comparable outcomes</small>
      {axes.map((g) => (
        <button className="breakdown" key={g.id} onClick={() => select(g.id)}>
          <span>{g.title}</span>
          <span className="pairs">
            {[g.current, g.target].map((a, i) => (
              <i
                key={i}
                style={{
                  width: g.n ? ratio(a, g.n) : "0%",
                  background: i ? "var(--warning)" : "var(--accent)",
                }}
              />
            ))}
          </span>
          <b>
            {g.n ? g.current + " / " + g.target + " of " + g.n : "—"} · {g.gaps}{" "}
            gaps
          </b>
        </button>
      ))}
    </section>
  );
}
export function Roadmap() {
  const { p, link } = useDesk();
  return (
    <>
      <Title
        title="Strategic remediation"
        sub="Priorities, owners and re-verification"
      >
        <a className="btn" href={link("plan")}>
          Plan resources
        </a>
        <a className="btn" href={link("implement")}>
          Implementation
        </a>
      </Title>
      <Actions rows={intelligence(p).actions} />
    </>
  );
}
function Actions({ rows }: { rows: Rows }) {
  const { link } = useDesk();
  const [owner, set] = useState(""),
    [phase, stage] = useState("");
  const shown = rows.filter(
    (r) =>
      (!owner || owner === (r.v.owner || "Unassigned")) &&
      (!phase || phase === (r.open ? "Open" : "Closed")),
  );
  return (
    <section className="panel">
      <h2>Remediation roadmap</h2>
      <div className="line">
        <Field
          name="Filter action owner"
          options={["", ...new Set(rows.map((x) => x.v.owner || "Unassigned"))]}
          value={owner}
          set={set}
        />
        <Field
          name="Action filter"
          options={["", "Open", "Closed"]}
          value={phase}
          set={stage}
        />
      </div>
      {!shown.length && <p>No matching actions recorded.</p>}
      {shown.map(({ id, v, title, state, open }) => (
        <details className="milestone" key={id}>
          <summary>
            {v.due || "Undated"}{" "}
            {open && v.due && v.due < today() ? "· Overdue" : ""} · {id} ·{" "}
            {v.priority || "Unprioritised"} · {v.owner || "Unassigned"} ·{" "}
            {open
              ? v.progress === "Closed"
                ? "Closure pending"
                : v.progress || "Open"
              : "Closed"}
          </summary>
          <p>
            {title} · {state} · {v.action || "Action needed"}
          </p>
          <p>
            Risk {v.risk || "unlinked"} · Dependencies{" "}
            {v.dependency || "unspecified"}{" "}
            {v.effort ? "· " + v.effort + " hours" : ""}
          </p>
          <p>
            Evidence {v.reference || "missing"} · Criteria{" "}
            {v.criteria || "missing"} · Retest {v.retest || "pending"}
          </p>
          <a className="external" href={link("assess", id)}>
            Edit action and review evidence
          </a>
        </details>
      ))}
    </section>
  );
}
function Detail({ data, rows }: { data: Report; rows: Rows }) {
  const { link } = useDesk(),
    { m, f, l } = data,
    tests = rows.filter((x) => x.tested);
  return (
    <section className="panel">
      <h2>{m.title}</h2>
      {m.views.map((k, i) => {
        if (f === "soc-2" && k === "operation" && l.scope.type !== "Type 2")
          return null;
        const relevant =
          k === "progress"
            ? rows
                .filter((x) => x.open || x.v.action)
                .map((r) => ({
                  ...r,
                  v: {
                    ...r.v,
                    progress: r.open
                      ? r.v.progress === "Closed"
                        ? "Closure pending"
                        : r.v.progress || "Open"
                      : "Closed",
                  },
                }))
            : k === "implementation"
              ? tests.filter((x) => x.id.startsWith("A."))
              : tests;
        return (
          <div key={k}>
            <h3>
              {m.labels[i]} · {relevant.length}
            </h3>
            {counts(relevant, k).map(([value, n]) => (
              <details key={value}>
                <summary>
                  {value} · {n} / {relevant.length}{" "}
                  <meter
                    min="0"
                    max={relevant.length}
                    value={n}
                    aria-label={value}
                  />
                </summary>
                {relevant
                  .filter((r) => (r.v[k] || "Unknown") === value)
                  .map((x) => (
                    <a
                      className="external"
                      key={x.id}
                      href={link("assess", x.id)}
                    >
                      {x.id} · {x.state}
                    </a>
                  ))}
              </details>
            ))}
            {!relevant.length && <small>No recorded data</small>}
          </div>
        );
      })}
      {f === "iso-27001" && (
        <p>
          SoA ·{" "}
          {
            rows.filter((x) => x.id.startsWith("A.") && x.state === "Excluded")
              .length
          }{" "}
          excluded controls. Review justification for each exclusion.
        </p>
      )}
      {f === "pci-dss" && (
        <p className="note">
          Not Tested is unresolved. Any open failure requires remediation and
          retesting. Coverage cannot establish compliance or issue a ROC, SAQ or
          AOC.
        </p>
      )}
      {tests
        .slice()
        .sort((a, b) =>
          (a.v.deadline || "~").localeCompare(b.v.deadline || "~"),
        )
        .map(({ id, v }) => {
          const detail =
            f === "nist-ai-rmf"
              ? [
                  v.metric,
                  v.observed || "Unmeasured",
                  v.direction,
                  v.limit,
                  v.uncertainty,
                  v.treatment,
                ]
              : f === "iso-22301"
                ? [
                    v.service,
                    v.bia,
                    v.deadline || "Undated exercise",
                    "RTO " + v.rto + " / actual " + (v.restore || "—"),
                    "RPO " + v.rpo + " / actual " + (v.loss || "—") + " min",
                  ]
                : f === "itgc" || f === "soc-2"
                  ? [
                      v.assertion || v.mapping,
                      v.from,
                      v.through,
                      v.sample
                        ? "Sample " +
                          v.sample +
                          " / " +
                          v.population +
                          " · exceptions " +
                          v.exceptions
                        : "No operating sample",
                    ]
                  : f === "dora"
                    ? [
                        v.service,
                        v.supplier,
                        v.contract,
                        v.incident,
                        v.deadline || "Undated",
                      ]
                    : f === "gdpr"
                      ? [v.basis, v.rights, v.incident, v.deadline || "Undated"]
                      : f === "eu-ai-act"
                        ? [
                            v.role,
                            v.class,
                            v.deadline || "Effective date unknown",
                            v.oversight,
                          ]
                        : [];
          return detail.length ? (
            <a key={id} className="external record" href={link("assess", id)}>
              {id} · {detail.filter(Boolean).join(" · ")}
            </a>
          ) : null;
        })}
    </section>
  );
}
export function Intelligence({ data }: { data: Report }) {
  const { link, p, update } = useDesk(),
    { f, m, l, groups, rows, metrics: t } = data;
  const [domain, select] = useState(""),
    [status, filter] = useState(""),
    [person, owner] = useState("");
  const selected = rows.filter(
    (r) =>
      (!domain || r.group === domain) &&
      (!status || status === r.state) &&
      (!person || person === r.v.owner),
  );
  const x = totals(selected);
  const keys = Object.keys(data.distribution).filter(
    (s) => m.states.includes(s) || data.distribution[s],
  );
  const colour = (s: string) =>
    s === "Unassessed"
      ? "var(--line)"
      : s === "Not Applicable" || s === "Excluded"
        ? "var(--blue)"
        : s === "Not Tested" || s === "Draft"
          ? "var(--warning)"
          : series[keys.indexOf(s) % series.length];
  let offset = 0;
  const ring = keys
    .map((s) => {
      const a = offset;
      offset += selected.filter((x) => x.state === s).length;
      return (
        colour(s) +
        " " +
        (100 * a) / (selected.length || 1) +
        "% " +
        (100 * offset) / (selected.length || 1) +
        "%"
      );
    })
    .join(",");
  const cells = [
    ["Scope", t.total + " / " + data.indexed],
    ["Assessed", t.assessed + " / " + t.applicable],
    ["Evidence reviewed", t.reviewed + " / " + t.applicable],
    ["Second reviews", t.verified],
    ["Open actions", data.open],
  ];
  return (
    <>
      <details>
        <summary>
          Scope, method and export notes · {new Date(data.at).toLocaleString()}
        </summary>
        <p>{m.instruction}</p>
        <p>{data.scope.join(" · ")}</p>
        <small>
          {limitNotice} Exports cover all references and include owner and
          action metadata. Review before sharing.
        </small>
      </details>
      <div className="kpis">
        {cells.map(([label, value], i) => {
          const Icon = [
            ScanLine,
            ClipboardCheck,
            FileSearch,
            ShieldCheck,
            Flag,
          ][i];
          return (
            <div className="panel" key={label}>
              <Icon />
              <small>{label}</small>
              <strong>{value}</strong>
            </div>
          );
        })}
      </div>
      <div className="decision-note">
        <b>{data.recommendation}</b>
        <br />
        <small>
          Scope / indexed · Assessed and evidence-reviewed / confirmed
          applicable · {t.unknown} unresolved scope · {t.untouched} unassessed ·{" "}
          {t.draft} drafts · {t.na} N/A · {t.excluded} excluded · {t.untested}{" "}
          not tested. A second review is a recorded re-test by a different
          reviewer.
        </small>
      </div>
      <div className="filters intelligence-filters">
        <label>
          Domain
          <select value={domain} onChange={(e) => select(e.target.value)}>
            <option value="">All domains</option>
            {groups.map((g) => (
              <option value={g.id} key={g.id}>
                {g.title}
              </option>
            ))}
          </select>
        </label>
        <Field
          name="Finding status"
          value={status}
          set={filter}
          options={["", ...keys]}
        />
        <Field
          name="Owner"
          value={person}
          set={owner}
          options={["", ...new Set(rows.map((r) => r.v.owner).filter(Boolean))]}
        />
        <button
          onClick={() => {
            select("");
            filter("");
            owner("");
          }}
        >
          Clear filters
        </button>
      </div>
      <div className="insight-grid">
        <div>
          <section className="panel">
            <h2>
              {f === "nist-csf-2" ? "Evidence coverage" : "Findings by status"}
            </h2>
            <div className="ringrow">
              <div
                className="ring"
                aria-hidden="true"
                style={{
                  background: !selected.length
                    ? "var(--line)"
                    : f === "nist-csf-2"
                      ? "conic-gradient(var(--positive) " +
                        (x.applicable
                          ? ratio(x.reviewed, x.applicable)
                          : "0%") +
                        ",var(--line) 0)"
                      : "conic-gradient(" + ring + ")",
                }}
              >
                <strong>
                  {f === "nist-csf-2"
                    ? ratio(x.reviewed, x.applicable)
                    : selected.length}
                </strong>
              </div>
              <div>
                {keys.map((s) => (
                  <button
                    key={s}
                    className="key"
                    onClick={() => filter(s === status ? "" : s)}
                    aria-pressed={status === s}
                  >
                    <i style={{ background: colour(s) }} />
                    {s}
                    <b>{selected.filter((r) => r.state === s).length}</b>
                  </button>
                ))}
              </div>
            </div>
            <p>
              Selection · {selected.length} / {t.total} in scope. Reviewed
              evidence {x.reviewed} / {x.applicable} applicable (
              {ratio(x.reviewed, x.applicable)}).
            </p>
            <details>
              <summary>View filtered references and evidence</summary>
              {selected.map((r) => (
                <a
                  key={r.id}
                  className="external record"
                  href={link("assess", r.id)}
                >
                  {r.id} · {r.title} · {r.state} ·{" "}
                  {r.v.reference || "No reference"}
                </a>
              ))}
            </details>
          </section>
          {f === "nist-csf-2" ? (
            <Profile data={{ ...data, rows: selected }} select={select} />
          ) : (
            <Detail data={data} rows={selected} />
          )}
        </div>
        <div>
          <section className="panel">
            <h2>
              {f === "pci-dss"
                ? "Cardholder data environment"
                : "Framework architecture"}
            </h2>
            <div className="illustration large">
              <Diagram f={f} active={domain} select={select} />
            </div>
            <small>
              Choose a node to filter the figures. Architecture shows conceptual
              relationships.
            </small>
          </section>
          <section className="panel">
            <h2>
              {f === "pci-dss"
                ? "12 requirement groups"
                : f === "nist-800-53"
                  ? "Family assessment heatmap"
                  : f === "iso-27001"
                    ? "Clause and control coverage"
                    : "Domain coverage"}
            </h2>
            <small>
              Assessed / in selection · open a domain to inspect the underlying
              references.
            </small>
            {groups.map((g) => {
              const items = selected.filter((r) => r.group === g.id);
              const n = items.filter((x) => x.tested).length;
              return (
                <a
                  key={g.id}
                  className="breakdown"
                  href={link("assess", "", g.id)}
                >
                  <span>{g.title}</span>
                  <span className="stack">
                    {keys.map((s) => {
                      const count = items.filter((r) => r.state === s).length;
                      return count ? (
                        <i
                          key={s}
                          title={s + " · " + count}
                          style={{
                            background: colour(s),
                            width: (100 * count) / items.length + "%",
                          }}
                        >
                          <span className="sr-only">
                            {s} {count}
                          </span>
                        </i>
                      ) : null;
                    })}
                  </span>
                  <b
                    style={{
                      background:
                        "color-mix(in srgb,var(--accent) " +
                        (items.length ? (30 * n) / items.length : 0) +
                        "%, transparent)",
                    }}
                  >
                    {items.length ? n + " / " + items.length : "—"}
                  </b>
                </a>
              );
            })}
          </section>
        </div>
      </div>
      <Actions rows={data.actions.filter((r) => selected.includes(r))} />
      <section className="panel">
        <h2>Review history</h2>
        <button
          disabled={l.history.length >= 120}
          onClick={() =>
            update({
              findings: {
                ...l,
                history: [
                  ...l.history,
                  {
                    at: new Date().toISOString(),
                    total: t.total,
                    assessed: t.assessed,
                    open: data.open,
                    observations:
                      f === "nist-ai-rmf"
                        ? rows
                            .filter((r) => r.tested)
                            .map((r) =>
                              (
                                r.id +
                                " · " +
                                r.v.metric +
                                " · " +
                                r.v.observed
                              ).slice(0, 400),
                            )
                        : [],
                  },
                ],
              },
            })
          }
        >
          Capture snapshot
        </button>
        {!l.history.length && <p>No history recorded.</p>}
        {l.history.map((h, i) => (
          <p key={i}>
            {new Date(h.at).toLocaleString()} · {h.assessed} / {h.total}{" "}
            assessed · {h.open} open actions {h.observations.join(" · ")}
          </p>
        ))}
        <a className="external" href={link("monitor")}>
          Monitor the internal plan
        </a>
      </section>
    </>
  );
}
