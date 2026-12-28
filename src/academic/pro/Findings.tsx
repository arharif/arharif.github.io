import "./register.css";
import { useState,useRef,useEffect } from "react";
import { useDesk, Title, Field, External } from "./shared";
import { editions } from "../console/editions";
import { catalogue, cases } from "../console/catalogue";
import { today } from "../studio/model";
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
  const [domain, group] = useState(q),
    [term, search] = useState(""),
    [filter, status] = useState(""),
    [selected, choose] = useState(item);
  const drawer=useRef<HTMLDialogElement>(null)
  const [order,sort]=useState("Framework order")
  const review=(id:string)=>{choose(id);drawer.current?.showModal()}
  useEffect(()=>{if(item&&rows.some(x=>x.id===item))drawer.current?.showModal()},[item])
  const matches = rows.filter(
    (r) =>
      (!domain || domain === r.group) &&
      (!filter || r.state === filter) &&
      [r.id, r.title, r.v.owner]
        .join(" ")
        .toLowerCase()
        .includes(term.toLowerCase()),
  );
  if(order!=="Framework order"){
   const value=(x:typeof rows[number])=>order==="Reference"?x.id:order==="Finding"?x.state:x.v[order.toLowerCase()]||"~"
   matches.sort((a,b)=>value(a).localeCompare(value(b),"en",{numeric:true}))
  }
  const current = matches.find((r) => r.id === selected) ?? matches[0];
  const id = current?.id,
    v: Values = current?.v ?? {},
    c = catalogue(f).items.find((x) => x.id === id);
  const errors = issues(f, l.scope, id || "", v, today());
  function write(values: Values) {
    // A status transition or owner edit must never move the editor to a different record.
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
      (!closureReady(values, today()) || !current.tested || current.gap)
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
      "dependency",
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
      {p.demo && (
        <div className="note">
          <strong>Fictional exercise · {cases[f].name}</strong>
          <p>{editions[f].scenario}</p>Choose a reference, inspect the example,
          record your test and confirm review. Open the board to see which
          actions need an owner.
        </div>
      )}
      <div className="assessment-register">
        <dialog className="finding-drawer" ref={drawer} aria-label="Finding details">
        <button className="close-finding" onClick={()=>drawer.current?.close()}>Save draft &amp; close</button>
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
                <summary>Worked example and evidence requirements</summary>
                <p>{c.example}</p>
                <p>{c.evidence}</p>
              </details>
              <Inputs
                fields={[
                  [
                    "scope",
                    "Applicability",
                    f === "pci-dss"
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
                  ["dependency", "Dependencies"],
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
                      ...(closureReady(v, today()) &&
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
                Simulated approval only. Closure requires a resolved finding,
                passing dated retest, evidence ID, approval and a second review
                distinct from the owner and initial reviewer.
              </small>
              {v.progress === "Closed" && (!completed(v) || current.open) && (
                <p role="alert">
                  Closure pending. Resolve the finding and record an action,
                  owner, closure criteria, retest and distinct second reviewer.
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
            <div className="line spread"><h2>Assessment register</h2><button className="primary" disabled={!current} onClick={()=>review(id)}>Review finding</button></div>
            <div className="filters">
            <Field name="Sort by" options={["Framework order","Reference","Owner","Finding","Priority"]} value={order} set={sort}/>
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
              {matches.length ? `Showing ${start + 1}–${start + page.length} of ${matches.length} matching references` : "No matching references"}
              {" · "}{rows.length} indexed · {d.metrics.unknown} unresolved
            </p>
            <div className="register-scroll" tabIndex={0} role="region" aria-label="Assessment references">
            <table><thead><tr>{["Reference","Outcome","Scope","Finding","Evidence","Owner","Priority","Next action"].map(t=><th scope="col" key={t}>{t}</th>)}</tr></thead>
            <tbody>{page.map(x=><tr key={x.id}>
            <th scope="row"><button onClick={()=>review(x.id)}>{x.id}</button></th><td>{x.title}</td><td>{x.v.scope||"Unresolved"}</td><td>{x.state}</td><td>{x.support}</td><td>{x.v.owner||"Unassigned"}</td><td>{x.v.priority||"Unset"}</td><td>{x.v.action || (x.v.scope === "Applicable" ? "No action recorded" : "Review applicability")}</td></tr>)}</tbody></table></div>
            <div className="line">
              <button
                disabled={start === 0}
                onClick={() => choose(matches[Math.max(0, start - 10)].id)}
              >
                Previous 10
              </button>
              <button
                disabled={start + 10 >= matches.length}
                onClick={() =>
                  choose(matches[start + 10].id)
                }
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
