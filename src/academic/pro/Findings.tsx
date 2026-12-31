import {referenceDay} from "./referenceDay.ts";
import {Tracking,assessmentSlices} from "./Tracking";
import { Perspective } from "./Perspective";
import "./register.css";
import { useState, useRef, useEffect } from "react";
import { save, useDesk, Title, Field, External } from "./shared";
import { editions } from "../console/editions";
import { catalogue, cases } from "../console/catalogue";
import {
  closureReady,
  fieldsFor,
  issues,
  methods,
  type Values,
  type FieldSpec,
} from "./methods";
import {
  intelligence,
  ledger,
  invalidate,
  limitNotice,
  completed,
} from "./intelligence";
import { ArrowRight } from "lucide-react";

function Inputs({
  fields,
  data,
  onEdit,
}: {
  fields: FieldSpec[];
  data: Values;
  onEdit: (k: string, x: string) => void;
}) {
  return (
    <div className="formgrid">
      {fields.map(([k, label, kind]) => (
        <label key={k}>
          {label}
          {Array.isArray(kind) ? (
            <select
              value={data[k] || ""}
              onChange={(e) => onEdit(k, e.target.value)}
            >
              <option value="">Select…</option>
              {kind.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          ) : (
            <input
              maxLength={600}
              type={kind || "text"}
              step={kind === "number" ? "any" : undefined}
              value={data[k] || ""}
              onChange={(e) => onEdit(k, e.target.value)}
            />
          )}
        </label>
      ))}
    </div>
  );
}
export function MethodScope() {
  const { p, f, update } = useDesk(),
    l = ledger(p),
    m = methods[f];
  return (
    <section className="panel method-scope">
      <h2>{m.title}</h2>
      <p>{m.instruction}</p>
      <Inputs
        fields={m.scope.filter(
          ([k]) => k !== "end" || l.scope.type === "Type 2",
        )}
        data={l.scope}
        onEdit={(k, x) =>
          update({
            findings: { ...invalidate(l), scope: { ...l.scope, [k]: x } },
          })
        }
      />
      <small>
        Scope changes return findings to draft. Use sanitised metadata only.
      </small>
    </section>
  );
}
export default function Findings() {
  const { p, f, link, item, q, update } = useDesk(),
    d = intelligence(p),
    { m, l, rows } = d;
  const [segment, setSegment]=useState("");
  const slices=assessmentSlices(d);
  const segmentFilter=slices.find(s=>s.label===segment);
  const [domain, group] = useState(q),
    [term, search] = useState(""),
    [filter, status] = useState(""),
    [selected, choose] = useState(item);
  const asOf = referenceDay(p);
  const [undo, U] = useState<typeof l>();
  const canUndo =
    undo &&
    undo.baseline === l.baseline &&
    JSON.stringify(undo.scope) === JSON.stringify(l.scope);
  const [bulk, B] = useState("");
  function inline(row: (typeof rows)[number], key: string, value: string) {
    const resets =
      !["owner", "due", "priority", "workflow"].includes(key) ||
      (key === "priority" && f === "nist-csf-2");
    const record = l.entries[row.id] || {};
    const next: Values = {
      ...record,
      [key]: value,
      ...(resets
        ? { committed: "No", review: "Pending", verification: "Pending" }
        : key === "owner"
          ? { verification: "Pending" }
          : {}),
    };
    if (next.progress === "Closed" && (resets || key === "owner"))
      next.progress = "Retest";
    setSegment("");
    U(l);
    const revisions =
      record.committed === "Yes" && resets
        ? [
            ...(l.revisions || []),
            {
              id: row.id,
              scope: l.scope,
              at: new Date().toISOString(),
              record,
            },
          ]
        : l.revisions;
    update({
      findings: { ...l, revisions, entries: { ...l.entries, [row.id]: next } },
    });
  }
  function cell(x: (typeof rows)[number], k: string, options?: string[]) {
    const props = {
      value: x.v[k] || "",
      disabled: !!p.caseDate,
      "aria-label": x.id + " " + k,
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
        inline(x, k, e.target.value),
    };
    return options ? (
      <select
        {...props}
        className={
          k === "finding"
            ? x.v[k] === m.states[0]
              ? "f-good"
              : x.v[k]
                ? "f-watch"
                : ""
            : ""
        }
      >
        <option value="">
          {k === "scope"
            ? "To confirm"
            : k === "finding" || k === "target"
              ? "Unknown"
              : "Select…"}
        </option>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    ) : (
      <input {...props} type={k === "due" ? "date" : "text"} maxLength={240} />
    );
  }
  const drawer = useRef<HTMLDialogElement>(null);
  const [order, sort] = useState("Framework order");
  const review = (id: string) => {
    choose(id);
    drawer.current?.showModal();
  };
  useEffect(() => {
    if (item && rows.some((x) => x.id === item)) drawer.current?.showModal();
  }, [item]);
  const matches = rows.filter(
    (r) =>
      (!segmentFilter || segmentFilter.includes(r)) &&
      (!domain || domain === r.group) &&
      (!filter || r.state === filter) &&
      [r.id, r.title, r.v.owner]
        .join(" ")
        .toLowerCase()
        .includes(term.toLowerCase()),
  );
  if (order !== "Framework order") {
    const value = (x: (typeof rows)[number]) =>
      order === "Reference"
        ? x.id
        : order === "Finding"
          ? x.state
          : x.v[order.toLowerCase()] || "~";
    matches.sort((a, b) =>
      value(a).localeCompare(value(b), "en", { numeric: true }),
    );
  }
  const current = matches.find((r) => r.id === selected) ?? matches[0];
  const id = current?.id,
    v: Values = current?.v ?? {},
    c = catalogue(f).items.find((x) => x.id === id);
  const errors = issues(f, l.scope, id || "", v, asOf);
  function write(values: Values) {
    setSegment("");
    // A status transition or owner edit must never move the editor to a different record.
    U(l);
    choose(id);
    if (filter) status("");
    if (
      term &&
      ![id, current.title, values.owner]
        .join(" ")
        .toLowerCase()
        .includes(term.toLowerCase())
    )
      search("");
    if (
      values.progress === "Closed" &&
      (!closureReady(values, asOf) || !current.tested || current.gap)
    )
      values.progress = "Retest";
    const revisions =
      v.committed === "Yes" &&
      (values.committed !== "Yes" || v.progress !== values.progress)
        ? [
            ...(l.revisions ?? []),
            { id, record: v, scope: l.scope, at: new Date().toISOString() },
          ]
        : l.revisions;
    update({
      findings: { ...l, revisions, entries: { ...l.entries, [id]: values } },
    });
  }
  function edit(k: string, x: string) {
    const action = [
      "owner",
      "action",
      "due",
      "criteria",
      "progress",
      "start",
      "blocked",
      "dependency",
      "programme",
      "initiative",
      "deliveryProject",
      "decisionReason",
      "benefit",
      "milestone",
      "riskDecision",
      "investment",
      "effort",
      "closure",
      "result",
      "approver",
      "retested",
      "verifier",
      "verification",
      "retest",
      "risk",
      "comments",
    ].includes(k);
    if (
      k === "decisionReason" &&
      !x.trim() &&
      ["Suspended", "Cancelled"].includes(v.progress)
    ) {
      write({ ...v, progress: "Open", decisionReason: x });
      return;
    }
    const clear: Values = action
      ? [
          "action",
          "owner",
          "criteria",
          "retest",
          "verifier",
          "closure",
          "result",
          "approver",
          "retested",
        ].includes(k)
        ? { verification: "Pending" }
        : {}
      : {
          committed: "No",
          verification: "Pending",
          ...(k === "review" ? {} : { review: "Pending" }),
        };
    write({ ...v, ...clear, [k]: x });
  }
  const index = matches.indexOf(current);
  const start = Math.floor(Math.max(0, index) / 10) * 10;
  const page = matches.slice(start, start + 10);
  const old = p.assessments[id];
  return (
    <>
      <Title title={m.title} sub={editions[f].edition}>
        <a className="btn" href={link("scope")}>
          Review scope
        </a>
        <a className="btn primary" href={link("board")}>
          Executive Intelligence <ArrowRight />
        </a>
      </Title>
      <div className="line spread">
        <h2>Assessment by domain</h2>
        <button onClick={()=>save("assessment-selection",{framework:f,asOf,fictional:p.demo,filters:{domain,filter,term,segment},records:matches})}>Export {matches.length} findings</button>
      </div>
      <details className="outcome-grid panel"><summary>Outcome heatmap · {rows.length} references</summary>
       <p>Shading shows the share within each domain. Choose a count to replace the current filters.</p>
       <div className="register-scroll" tabIndex={0} role="region" aria-label="Assessment outcomes by domain">
        <table><thead><tr><th scope="col">Domain</th>{Object.keys(d.distribution).map(k=><th scope="col" key={k}>{k}</th>)}</tr></thead>
        <tbody>{d.groups.map(g=>{
          const items=rows.filter(r=>r.group===g.id)
          return <tr key={g.id}><th scope="row">{g.id} · {g.title}</th>{Object.keys(d.distribution).map(k=>{
           const n=items.filter(r=>r.state===k).length
           return <td key={k}><button disabled={!n} aria-pressed={domain===g.id&&filter===k} aria-label={g.id+" · "+k+" · "+n}
            style={{background:"color-mix(in srgb,var(--x1-accent) "+(items.length?Math.round(n/items.length*16):0)+"%, var(--x1-surface))",color:"var(--x1-text)"}}
            onClick={()=>{group(g.id);status(k);search("");setSegment("");choose("");document.querySelector<HTMLElement>(".filters input[type=search]")?.focus()}}>{n}</button></td>
          })}</tr>
        })}</tbody></table>
       </div>
      </details>
      <Tracking data={d} slices={slices} active={segmentFilter?.label||""}
        select={s=>{setSegment(s);group("");status("");search("");choose("")}}/>
      {p.demo && (
        <div className="note">
          <strong>Fictional exercise · {cases[f].name}</strong>
          <p>{editions[f].scenario}</p>Choose a reference, inspect the example,
          record your test and confirm review. Open the board to see which
          actions need an owner.
        </div>
      )}
      {f === "nist-csf-2" && (
        <section className="panel">
          <h2>Organisational risk governance</h2>
          <div className="line">
            {(["tier", "targetTier"] as const).map((k) => (
              <label key={k}>
                {k === "tier" ? "Current Tier" : "Target Tier"}
                <select
                  disabled={!!p.caseDate}
                  value={p.scope[k]}
                  onChange={(e) =>
                    update({ scope: { ...p.scope, [k]: e.target.value } })
                  }
                >
                  <option value="">Unspecified</option>
                  {["Partial", "Risk Informed", "Repeatable", "Adaptive"].map(
                    (x, i) => (
                      <option key={x} value={i + 1}>
                        {i + 1} · {x}
                      </option>
                    ),
                  )}
                </select>
              </label>
            ))}
          </div>
          <p>
            {p.scope.decision ||
              "Document the organisational rationale in Scope."}{" "}
            Tiers are separate from individual outcomes.
          </p>
        </section>
      )}
      <Perspective
        data={d}
        domain={domain}
        select={(x) => {
          setSegment("");group(x);
          choose("");
          status("");
          search("");
        }}
      />
      <div className="assessment-register">
        <dialog
          className="finding-drawer"
          ref={drawer}
          aria-label="Finding details"
        >
          <button
            className="close-finding"
            onClick={() => drawer.current?.close()}
          >
            Save draft &amp; close
          </button>
          {c && current ? (
            <section className="panel">
              <div className="line spread">
                <small>
                  {c.group} · {c.id}
                </small>
                <b role="status">{current.state}</b>
              </div>
              <h2>{c.title}</h2>
              <p>{c.explanation}</p>
              <details>
                <summary>
                  Revision history ·{" "}
                  {(l.revisions || []).filter((r) => r.id === id).length}
                </summary>
                {(l.revisions || [])
                  .filter((r) => r.id === id)
                  .slice()
                  .reverse()
                  .map(({ record: r, at }, i) => (
                    <p key={i}>
                      {at.slice(0, 10)} · {r.finding || "Unknown"} ·{" "}
                      {r.reference || "No reference"} · {r.test} · {r.review}{" "}
                      {r.reviewed}
                    </p>
                  ))}
              </details>
              <button
                onClick={() => {
                  if (
                    !window.confirm(
                      "Preserve this revision and open a new draft? Enter fresh results, evidence and review details.",
                    )
                  )
                    return;
                  const next = {
                    ...v,
                    committed: "No",
                    workflow: "Testing",
                    review: "Pending",
                    verification: "Pending",
                    finding: "",
                    test: "",
                    reference: "",
                    reviewer: "",
                    reviewed: "",
                    observation: "",
                    source: "",
                    sourceVersion: "",
                    expires: "",
                    validation: "",
                    result: "",
                    retested: "",
                    retest: "",
                    closure: "",
                    approver: "",
                    verifier: "",
                    progress: v.action ? "Retest" : "",
                    reassessed: asOf,
                  };
                  U(l);
                  choose(id);
                  status("");
                  update({
                    findings: {
                      ...l,
                      revisions: [
                        ...(l.revisions || []),
                        {
                          id,
                          scope: l.scope,
                          record: v,
                          at: new Date().toISOString(),
                        },
                      ],
                      entries: { ...l.entries, [id]: next },
                    },
                  });
                }}
              >
                Reassess
              </button>
              {v.reassessed && (
                <p className="note">
                  Supplementary assessment · {v.reassessed} · Prior result{" "}
                  {l.revisions?.filter((r) => r.id === id).at(-1)?.record
                    .finding || "Unknown"}
                  . Check the rationale and record a new test and evidence
                  reference.
                </p>
              )}
              <details>
                <summary>Worked example and evidence requirements</summary>
                <p>{c.example}</p>
                <p>{c.evidence}</p>
              </details>
              <Inputs
                fields={[
                  [
                    "scope",
                    "Applicability",
                    f === "pci-dss" ||
                    f === "iso-22301" ||
                    (f === "iso-27001" && !id.startsWith("A."))
                      ? ["Applicable"]
                      : ["Applicable", "Excluded"],
                  ],
                  [
                    "rationale",
                    f === "iso-27001" && id.startsWith("A.")
                      ? "SoA inclusion or exclusion justification"
                      : "Applicability rationale",
                  ],
                ]}
                data={v}
                onEdit={edit}
              />
              {v.scope !== "Excluded" && (
                <>
                  <Inputs
                    fields={[
                      [
                        "finding",
                        f === "nist-csf-2" ? "Current Profile" : "Finding",
                        m.states,
                      ],
                      ...(v.finding === "Not Applicable"
                        ? [
                            [
                              "validation",
                              "Test of non-applicability",
                            ] as FieldSpec,
                          ]
                        : v.finding === "Not Tested"
                          ? []
                          : fieldsFor(f, l.scope, id)),
                    ]}
                    data={v}
                    onEdit={edit}
                  />
                  {v.finding !== "Not Tested" && (
                    <>
                      <h3>Testing and evidence</h3>
                      <p>{c.evidence}</p>
                      <Field
                        name="Procedure and results"
                        type="area"
                        max={1500}
                        value={v.test || ""}
                        set={(x) => edit("test", x)}
                      />
                      <Inputs
                        fields={[
                          ["reference", "Evidence reference"],
                          ["reviewer", "Evidence reviewer"],
                          ["reviewed", "Evidence review date", "date"],
                          [
                            "review",
                            "Evidence review",
                            ["Pending", "Reviewed"],
                          ],
                        ]}
                        data={v}
                        onEdit={edit}
                      />
                      <details>
                        <summary>
                          Evidence provenance · {current.support}
                        </summary>
                        <p>
                          Use sanitised metadata only. A test remains assessed
                          without complete provenance. It cannot count as
                          evidence-supported.
                        </p>
                        <Inputs
                          fields={[
                            ["source", "Source register"],
                            ["sourceVersion", "Source version"],
                            ["custodian", "Record owner"],
                            ["assessor", "Test performed by"],
                            ["observation", "Observation date", "date"],
                            ["procedure", "Test method"],
                            ["basisSample", "Population and sample basis"],
                            ["expires", "Evidence expiry", "date"],
                            ["retention", "Retention rule"],
                            ["limitations", "Limitations"],
                          ]}
                          data={v}
                          onEdit={edit}
                        />
                      </details>
                      <a className="external" href={link("evidence", id)}>
                        Inspect supporting workpapers
                      </a>
                    </>
                  )}
                </>
              )}
              <p className="note" aria-live="polite">
                {errors.length
                  ? "Draft · " + errors.join(" · ")
                  : v.committed === "Yes"
                    ? "Recorded in this workspace."
                    : "Ready to record. Draft saved locally when storage is available."}
              </p>
              <div className="line">
                <button
                  className="primary"
                  disabled={!!errors.length || v.committed === "Yes"}
                  onClick={() => write({ ...v, committed: "Yes" })}
                >
                  Record finding
                </button>
                <button
                  disabled={matches.length < 2}
                  onClick={() =>
                    choose(matches[(index + 1) % matches.length].id)
                  }
                >
                  Next reference
                </button>
              </div>
              {v.scope === "Excluded" && (
                <Inputs
                  fields={[
                    ["reviewer", "Exclusion reviewer"],
                    ["reviewed", "Exclusion review date", "date"],
                    ["review", "Scope review", ["Pending", "Reviewed"]],
                  ]}
                  data={v}
                  onEdit={edit}
                />
              )}
              <h3>Corrective action</h3>
              <p>{m.correction}</p>
              <Inputs
                data={v}
                onEdit={edit}
                fields={[
                  ["action", "Action"],
                  ["owner", "Action owner"],
                  ["due", "Due date", "date"],
                  ...(f === "nist-csf-2"
                    ? []
                    : [
                        [
                          "priority",
                          "Action priority",
                          ["Critical", "High", "Routine"],
                        ] as FieldSpec,
                      ]),
                  ["risk", "Risk reference"],
                  ["start", "Action start", "date"],
                  ["blocked", "Delivery blocked", ["Yes", "No"]],
                  ["dependency", "Dependencies"],
                  ["programme", "Programme"],
                  ["initiative", "Initiative"],
                  ["deliveryProject", "Delivery project"],
                  ["benefit", "Expected business outcome"],
                  ["milestone", "Delivery milestone"],
                  ["riskDecision", "Residual risk disposition"],
                  ["decisionReason", "Reason for suspension or cancellation"],
                  ["investment", "Investment estimate and currency"],
                  ["effort", "Estimated hours", "number"],
                  ["criteria", "Closure criteria"],
                  ["retest", "Retest results"],
                  [
                    "result",
                    "Retest outcome",
                    ["Passed", "Failed", "Inconclusive"],
                  ],
                  ["retested", "Retest date", "date"],
                  ["closure", "Closure evidence ID"],
                  ["approver", "Closure approval recorded by"],
                  ["verifier", "Second reviewer"],
                  ["verification", "Re-verification", ["Pending", "Verified"]],
                  [
                    "progress",
                    "Action status",
                    [
                      "Open",
                      "In progress",
                      "Retest",
                      ...(v.decisionReason?.trim()
                        ? ["Suspended", "Cancelled"]
                        : []),
                      ...(closureReady(v, asOf) &&
                      current.tested &&
                      !current.gap
                        ? ["Closed"]
                        : []),
                    ],
                  ],
                  ["comments", "Review comments"],
                ]}
              />
              <small>
                Record a reason to suspend or cancel delivery. Either choice
                leaves the underlying finding open. Approval is self-reported or
                simulated. Closure requires a resolved finding, passing dated
                retest, evidence ID, approval and a second review distinct from
                the owner and initial reviewer.
              </small>
              {v.progress === "Closed" &&
                (!completed(v, asOf) || current.open) && (
                  <p role="alert">
                    Closure pending. Resolve the finding and record an action,
                    owner, closure criteria, retest and distinct second
                    reviewer.
                  </p>
                )}
              <div className="line">
                <a className="external" href={link("risks")}>
                  Risk register
                </a>
                <a className="external" href={link("roadmap")}>
                  Review roadmap
                </a>
              </div>
            </section>
          ) : (
            <div className="panel">
              No matching references. Review the scope or clear the filters.
            </div>
          )}
        </dialog>
        <div>
          <section className="panel">
            <div className="line spread">
              <h2>Assessment register</h2>
              <button
                className="primary"
                disabled={!current}
                onClick={() => review(id)}
              >
                Review finding
              </button>
            </div>
            <div className="filters">
              <Field
                name="Sort by"
                options={[
                  "Framework order",
                  "Reference",
                  "Owner",
                  "Finding",
                  "Priority",
                ]}
                value={order}
                set={sort}
              />
              <Field
                name="Search references"
                type="search"
                set={search}
                value={term}
              />
              <label>
                Domain
                <select value={domain} onChange={(e) => group(e.target.value)}>
                  <option value="">All domains</option>
                  {d.groups.map((g) => (
                    <option value={g.id} key={g.id}>
                      {g.id} · {g.title}
                    </option>
                  ))}
                </select>
              </label>
              <Field
                name="Recorded status"
                options={["", ...Object.keys(d.distribution)]}
                value={filter}
                set={status}
              />
            </div>
            <p role="status">
              {matches.length
                ? `Showing ${start + 1}–${start + page.length} of ${matches.length} matching references`
                : "No matching references"}
              {" · "}
              {rows.length} indexed · {d.metrics.unknown} unresolved
            </p>
            {!p.caseDate && (
              <div className="line">
                <button
                  disabled={!canUndo}
                  onClick={() => {
                    if (canUndo) {
                      update({ findings: undo });
                      U(undefined);
                    }
                  }}
                >
                  Undo last edit
                </button>
                <label>
                  Assign visible page
                  <input
                    maxLength={120}
                    placeholder="Owner"
                    value={bulk}
                    onChange={(e) => B(e.target.value)}
                  />
                </label>
                <button
                  disabled={!page.length || !bulk.trim()}
                  onClick={() => {
                    if (
                      !window.confirm(
                        "Assign " +
                          page.length +
                          " visible records? Second approvals will need review.",
                      )
                    )
                      return;
                    U(l);
                    const entries = { ...l.entries };
                    for (const x of page)
                      entries[x.id] = {
                        ...entries[x.id],
                        owner: bulk,
                        verification: "Pending",
                        ...(x.v.progress === "Closed"
                          ? { progress: "Retest" }
                          : {}),
                      };
                    update({ findings: { ...l, entries } });
                  }}
                >
                  Apply owner
                </button>
              </div>
            )}
            <p>
              Inline changes save as drafts. Select the reference for tests,
              validation and review. Use Tab to move between cells.
            </p>
            <div
              className="register-scroll editable"
              tabIndex={0}
              role="region"
              aria-label="Assessment references"
            >
              <table>
                <thead>
                  <tr>
                    {[
                      "Reference",
                      "Domain / outcome",
                      "Applicability",
                      f === "nist-csf-2" ? "Current Profile" : "Finding",
                      ...(f === "nist-csf-2" ? ["Target Profile"] : []),
                      "Recorded status",
                      "Evidence",
                      "Owner",
                      "Priority",
                      "Due",
                      "Workflow",
                    ].map((t) => (
                      <th scope="col" key={t}>
                        {t}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {page.map((x) => (
                    <tr key={x.id}>
                      <th scope="row">
                        <button onClick={() => review(x.id)}>{x.id}</button>
                      </th>
                      <td>
                        {x.group} · {x.title}
                      </td>
                      <td>
                        {cell(
                          x,
                          "scope",
                          f === "pci-dss" ||
                            f === "iso-22301" ||
                            (f === "iso-27001" && !x.id.startsWith("A."))
                            ? ["Applicable"]
                            : ["Applicable", "Excluded"],
                        )}
                      </td>
                      <td>{cell(x, "finding", m.states)}</td>
                      {f === "nist-csf-2" && (
                        <td>{cell(x, "target", m.states)}</td>
                      )}
                      <td>{x.state}</td>
                      <td>
                        {cell(x, "reference")}
                        <small>{x.support}</small>
                      </td>
                      <td>{cell(x, "owner")}</td>
                      <td>
                        {cell(x, "priority", ["Critical", "High", "Routine"])}
                      </td>
                      <td>{cell(x, "due")}</td>
                      <td>
                        {cell(x, "workflow", [
                          "Draft",
                          "Testing",
                          "Awaiting review",
                        ])}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="line">
              <button
                disabled={start === 0}
                onClick={() => choose(matches[Math.max(0, start - 10)].id)}
              >
                Previous 10
              </button>
              <button
                disabled={start + 10 >= matches.length}
                onClick={() => choose(matches[start + 10].id)}
              >
                Next 10
              </button>
            </div>
          </section>
          <MethodScope />
          <section className="panel">
            <h2>Method and sources</h2>
            <p>{limitNotice}</p>
            {editions[f].sources.map(([name, href]) => (
              <External key={href} href={href}>
                {name}
              </External>
            ))}
            <h3>Internal planning only</h3>
            <p>
              Version {p.version} planning ratings are kept separately.{" "}
              {old?.current != null
                ? "Saved rating " + old.current + " / 4. "
                : ""}
              They do not determine findings or CSF Tiers.
            </p>
            <a href={link("ratings", id)} className="external">
              Open planning ratings
            </a>
          </section>
        </div>
      </div>
    </>
  );
}
