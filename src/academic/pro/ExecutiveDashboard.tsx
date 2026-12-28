import { downloadTable } from "./Plan";
import { exposureSnapshot } from "../workspace/risk.ts";
import { Programme } from "./Programme";
import { pairedProfiles } from "./intelligence";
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
  b ? ((100 * a) / b).toFixed(1) + "%" : "Unavailable";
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
  const { groups, m, rows } = data,
    axes = pairedProfiles(data);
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
            {g.n
              ? g.current +
                " / " +
                g.target +
                " of " +
                g.n +
                " · " +
                g.gaps +
                " gaps"
              : "Gaps unknown · no paired outcomes"}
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
        <a className="btn" href={link("delivery")}>
          Delivery schedule
        </a>
        <a className="btn" href={link("implement")}>
          Implementation
        </a>
      </Title>
      <Programme />
      <Actions rows={intelligence(p).actions} />
    </>
  );
}
function Actions({ rows }: { rows: Rows }) {
  const { link, p } = useDesk();
  const [owner, set] = useState(""),
    [phase, stage] = useState(""),
    [cell, selectCell] = useState("");
  const urgency = (row: Rows[number]) =>
    !row.open
      ? "Closed"
      : !row.v.due
        ? "Undated"
        : row.v.due < (p.caseDate || today())
          ? "Overdue"
          : "Scheduled";
  const key = (r: Rows[number]) =>
    (r.v.priority || "Unprioritised") + " · " + urgency(r);
  const matches = rows.filter(
    (r) =>
      (!owner || owner === (r.v.owner || "Unassigned")) &&
      (!phase || phase === (r.open ? "Open" : "Closed")),
  );
  const shown = matches.filter((r) => !cell || key(r) === cell);
  return (
    <section className="panel">
      <h2>Remediation roadmap</h2>
      <div className="line">
        <Field
          name="Filter action owner"
          options={["", ...new Set(rows.map((x) => x.v.owner || "Unassigned"))]}
          value={owner}
          set={(value) => {
            set(value);
            selectCell("");
          }}
        />
        <Field
          name="Action filter"
          options={["", "Open", "Closed"]}
          value={phase}
          set={(value) => {
            stage(value);
            selectCell("");
          }}
        />
      </div>
      {!!matches.length && (
        <details open>
          <summary>
            Priority matrix · {shown.length} of {matches.length} actions
          </summary>
          <div className="priorities">
            {["Critical", "High", "Routine", "Unprioritised"].map(
              (priority) => (
                <div key={priority}>
                  <strong>{priority}</strong>
                  {["Overdue", "Scheduled", "Undated", "Closed"].map(
                    (label) => {
                      const choice = priority + " · " + label;
                      const count = matches.filter(
                        (r) => key(r) === choice,
                      ).length;
                      return (
                        <button
                          key={choice}
                          disabled={!count}
                          aria-label={choice + " · " + count}
                          aria-pressed={cell === choice}
                          onClick={() =>
                            selectCell(cell === choice ? "" : choice)
                          }
                        >
                          {label} <b>{count}</b>
                        </button>
                      );
                    },
                  )}
                </div>
              ),
            )}
          </div>
          {cell && (
            <button onClick={() => selectCell("")}>
              Clear priority filter
            </button>
          )}
        </details>
      )}
      {!shown.length && <p>No matching actions recorded.</p>}
      {shown.map(({ id, v, title, state, open }) => (
        <details className="milestone" key={id}>
          <summary>
            {v.due || "Undated"}{" "}
            {open && v.due && v.due < (p.caseDate || today())
              ? "· Overdue"
              : ""}{" "}
            · {id} · {v.priority || "Unprioritised"} · {v.owner || "Unassigned"}{" "}
            ·{" "}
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
function DecisionView({ data, rows }: { data: Report; rows: Rows }) {
  const { link, p } = useDesk();
  const { f, l } = data;
  const tests = rows.filter((r) => r.tested);
  if (!tests.length || f === "pci-dss") return null;
  const record = (id: string, body: React.ReactNode) => (
    <a
      key={id}
      className="external record observation"
      href={link("assess", id)}
    >
      <strong>{id}</strong>
      {body}
    </a>
  );
  const comparison = (
    label: string,
    actual: string,
    target: string,
    unit: string,
  ) => {
    const known = !!actual?.trim() && !!target?.trim();
    const min = known ? Math.min(0, +actual, +target) : 0;
    const max = known ? Math.max(0, +actual, +target) : 0;
    const range = max - min;
    return (
      <span className="compare">
        <span>
          {label} · {actual || "—"} / {target || "—"} {unit}
        </span>
        {known && Number.isFinite(range) && range > 0 && (
          <span className="pairs" aria-hidden="true">
            {[+actual, +target].map((n, i) => (
              <i
                key={i}
                style={{
                  background: i ? "var(--warning)" : "var(--accent)",
                  marginLeft: (100 * (Math.min(0, n) - min)) / range + "%",
                  width: (100 * Math.abs(n)) / range + "%",
                }}
              />
            ))}
          </span>
        )}
      </span>
    );
  };
  if (f === "iso-27001") {
    return (
      <>
        <h3>Statement of Applicability</h3>
        {["Management clauses", "Annex A controls"].map((name, i) => {
          const a = rows.filter((r) => Number(r.id.startsWith("A.")) === i);
          const covered = a.filter((r) => r.tested).length;
          return (
            <details key={name}>
              <summary>
                {name} · {covered} / {a.length} assessed
              </summary>
              {a.map(({ id, v, state }) =>
                record(
                  id,
                  <span>
                    {state} · {v.rationale || "No justification"}{" "}
                    {v.treatment && state !== "Excluded" && " · " + v.treatment}
                  </span>,
                ),
              )}
            </details>
          );
        })}
      </>
    );
  }
  if (f === "nist-800-53") {
    return (
      <>
        <h3>POA&amp;M · recorded actions</h3>
        <small>Entire workspace · snapshots use the scope at capture.</small>
        {!l.history.length && (
          <p>No history recorded. Capture a snapshot below.</p>
        )}
        {l.history.length > 1 &&
          l.history.map((h, i) => (
            <div className="breakdown" key={i}>
              <span>{new Date(h.at).toLocaleDateString()}</span>
              <meter
                aria-label="Open actions"
                min={0}
                max={Math.max(1, ...l.history.map((s) => s.open))}
                value={h.open}
              />
              <b>{h.open} open</b>
            </div>
          ))}
        <details>
          <summary>Determination statements and objects</summary>
          {tests.map(({ id, v }) =>
            record(
              id,
              <span>
                {v.objective} · {v.method} · {v.objects}
              </span>,
            ),
          )}
        </details>
      </>
    );
  }
  if (f === "dora")
    return (
      <>
        <h3>Critical function dependencies</h3>
        {tests
          .filter((r) => r.v.rto && r.v.restore)
          .map((r) =>
            record(
              r.id,
              comparison("Exercise RTO", r.v.restore, r.v.rto, "min"),
            ),
          )}
        {counts(tests, "service").map(([service, n]) => {
          const dependencies = tests.filter((r) => r.v.service === service);
          return (
            <details key={service} open>
              <summary>
                {service} · {counts(dependencies, "supplier").length}{" "}
                dependencies across {n} duties
              </summary>
              {dependencies.map(({ id, v }) =>
                record(
                  id,
                  <span>
                    ↳ {v.supplier} · {v.contract} · {v.incident} ·{" "}
                    {v.deadline || "Undated"}
                  </span>,
                ),
              )}
            </details>
          );
        })}
      </>
    );
  if (f === "gdpr" || f === "eu-ai-act") {
    const ai = f === "eu-ai-act";
    return (
      <>
        <h3>
          {ai
            ? "Operator duties by effective date"
            : "Rights and breach deadlines"}
        </h3>
        {tests
          .slice()
          .sort((a, b) =>
            (a.v.deadline || "~").localeCompare(b.v.deadline || "~"),
          )
          .map(({ id, v, state }) =>
            record(
              id,
              <>
                <strong>
                  {v.deadline || (ai ? "Verify date" : "Undated")}
                </strong>
                <span>
                  {ai
                    ? [v.role, v.class, v.oversight + " oversight"].join(" · ")
                    : [v.basis, v.rights, v.incident].join(" · ")}{" "}
                  · {state}
                </span>
              </>,
            ),
          )}
      </>
    );
  }
  if (f === "soc-2" || f === "itgc") {
    const point = f === "soc-2" && l.scope.type !== "Type 2";
    return (
      <>
        <h3>
          {point
            ? "Design at the examination date"
            : "Test samples and exceptions"}
        </h3>
        {!point && (
          <small>
            Items tested / population. Each control has its own population.
          </small>
        )}
        {tests.map(({ id, v }) =>
          record(
            id,
            <>
              <span>{v.assertion || v.mapping}</span>
              {v.from && (
                <span>
                  {v.from}
                  {!point && " – " + (v.through || "Unconfirmed")}
                </span>
              )}
              {point ? (
                <span>{v.design}</span>
              ) : (
                <>
                  {comparison("Sample", v.sample, v.population, "items")}
                  <span>
                    {v.operation} · {v.exceptions || "—"} exceptions
                  </span>
                </>
              )}
            </>,
          ),
        )}
      </>
    );
  }
  if (f === "iso-22301")
    return (
      <>
        <h3>Recovery exercises · actual / objective</h3>
        {tests
          .slice()
          .sort((a, b) =>
            (a.v.deadline || "~").localeCompare(b.v.deadline || "~"),
          )
          .map(({ id, v }) =>
            record(
              id,
              <>
                <span>
                  {v.deadline || "Undated"} · {v.service} → {v.bia}
                </span>
                {comparison("RTO", v.restore, v.rto, "min")}
                {comparison("RPO", v.loss, v.rpo, "min")}
              </>,
            ),
          )}
      </>
    );
  if (f === "nist-ai-rmf")
    return (
      <>
        <h3>Observed measures / thresholds</h3>
        {tests.map(({ id, v }) =>
          record(
            id,
            <>
              <span>{v.metric}</span>
              {comparison(v.direction, v.observed, v.limit, "")}
              <span>
                {v.uncertainty} · {v.treatment}
              </span>
            </>,
          ),
        )}
      </>
    );
  return null;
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
          Not Tested means applicable with testing outstanding. Any open failure
          requires remediation and retesting. Coverage cannot establish
          compliance or issue a ROC, SAQ or AOC.
        </p>
      )}
      <DecisionView data={data} rows={rows} />
    </section>
  );
}
export function Intelligence({ data }: { data: Report }) {
  const { link, p, pro, update } = useDesk(),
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
          : s === "Unknown"
            ? "var(--muted)"
            : s === m.states[0]
              ? "var(--positive)"
              : s === m.states[1] &&
                  !["Partly achieved", "Partially addressed"].includes(s)
                ? "var(--negative)"
                : "var(--warning)";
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
    ["Selected / indexed", t.total + " / " + data.indexed],
    [
      "Assessed",
      t.applicable ? t.assessed + " / " + t.applicable : "Unavailable",
    ],
    [
      "Evidence support",
      t.assessed ? data.supported + " / " + t.assessed : "Unavailable",
    ],
    [
      "Recorded second reviews",
      t.assessed ? t.verified + " / " + t.assessed : "Unavailable",
    ],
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
          {limitNotice} Excel and PowerPoint cover the whole workspace. The
          selection CSV follows the domain, finding and owner filters. Files
          include owner and action metadata. Review before sharing.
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
            <a
              className="panel"
              href={link(
                ["scope", "assess", "evidence", "evidence", "roadmap"][i],
              )}
              key={label}
            >
              <Icon />
              <small>{label}</small>
              <strong>{value}</strong>
            </a>
          );
        })}
      </div>
      <div className="decision-note">
        <b>{data.recommendation}</b>
        <br />
        <small>
          Whole workspace · Educational sample · Assessed / confirmed applicable
          · Evidence support and second reviews / assessed · {t.unknown}{" "}
          unresolved scope · {t.untouched} unassessed · {t.draft} drafts ·{" "}
          {t.na} N/A · {t.excluded} excluded · {t.untested} not tested.{" "}
          {t.assessed
            ? rows.filter((r) => r.gap).length +
              " gaps among " +
              t.assessed +
              " tests."
            : "Gaps unknown."}{" "}
          Reviews are {p.demo ? "simulated" : "self-reported"}. Independent
          verification is unavailable.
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
        <button
          onClick={() =>
            downloadTable(f + "-selection", [
              [data.heading, data.at, limitNotice],
              [
                "Domain",
                domain || "All",
                "Status",
                status || "All",
                "Owner",
                person || "All",
              ],
              [
                "Rows",
                x.total,
                "Applicable",
                x.applicable,
                "Assessed",
                x.assessed,
                "Unresolved",
                x.unknown,
                "Excluded",
                x.excluded + x.na,
              ],
              [
                "Reference",
                "Domain",
                "Title",
                "Status",
                "Evidence",
                "Support",
                "Owner",
                "Action",
                "Effort (h)",
                "Due",
                "Programme",
                "Initiative",
                "Delivery project",
                "Investment (entered units)",
              ],
              ...selected.map(({ id, group, title, state, v, support }) =>
                [
                  id,
                  group,
                  title,
                  state,
                  v.reference,
                  support,
                  v.owner,
                  v.action,
                  v.effort,
                  v.due,
                  v.programme,
                  v.initiative,
                  v.deliveryProject,
                  v.investment,
                ].map((x) => x || ""),
              ),
            ])
          }
        >
          Export selection CSV
        </button>
      </div>
      <div className="insight-grid">
        <div>
          <section className="panel">
            <h2>
              {f === "nist-csf-2" ? "Evidence coverage" : "Findings by status"}
            </h2>
            {f === "nist-csf-2" && (
              <small>
                Ring · reviewed outcomes / all selected references, including
                unresolved scope
              </small>
            )}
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
                          ? ratio(x.reviewed, selected.length)
                          : "0%") +
                        ",var(--line) 0)"
                      : "conic-gradient(" + ring + ")",
                }}
              >
                <strong>
                  {f === "nist-csf-2"
                    ? ratio(x.reviewed, selected.length)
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
          disabled={!!p.caseDate || l.history.length >= 120}
          onClick={() =>
            update({
              findings: {
                ...l,
                history: [
                  ...l.history,
                  {
                    at: new Date().toISOString(),
                    baseline: l.baseline ?? 0,
                    applicable: t.applicable,
                    unknown: t.unknown,
                    total: t.total,
                    assessed: t.assessed,
                    open: data.open,
                    exposure: exposureSnapshot(p.risks, pro.threshold),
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
            {i > 0 &&
              (h.baseline === undefined ||
                h.baseline !== l.history[i - 1].baseline) && (
                <strong>Baseline changed or unavailable · </strong>
              )}
            {i > 0 &&
              h.baseline !== undefined &&
              h.baseline === l.history[i - 1].baseline &&
              h.applicable === l.history[i - 1].applicable &&
              h.total === l.history[i - 1].total &&
              h.unknown === l.history[i - 1].unknown && (
                <span>
                  Change in assessed count{" "}
                  {h.assessed - l.history[i - 1].assessed} ·{" "}
                </span>
              )}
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
