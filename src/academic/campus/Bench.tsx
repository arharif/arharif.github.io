import { CasePin } from "@/academic/campus/CasePin";
import { useState, useRef, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useProject } from "../console/context";
import { editions } from "../console/editions";
import { catalogue } from "../console/catalogue";
import { traceProject } from "../console/trace";
import {
  unassessed,
  evidenceStates,
  type Assessment,
} from "../console/project";
import { reviewState, decisionState, taskValidated } from "../console/review";
import { today, newTask } from "../studio/model";
import { NistDetails } from "../console/NistDetails";
import { read } from "@/experiences/storage";
import { inventory, state } from "@/experiences/passportModel";
import { searchItems, chooseSelection } from "./academic-helpers.mjs";
import { go, image } from "./paths";

type Row = ReturnType<typeof traceProject>["summary"]["rows"][number];
const status = (c: Row) =>
  c.applicability === "Excluded"
    ? "Excluded"
    : c.current === null
      ? "Not assessed"
      : c.current < c.target
        ? "Below target"
        : "At target";
const tabs = ["Guidance", "Evidence", "Decision"];
const pageSize = 12;
export default function Bench({ validate }: { validate: boolean }) {
  const { project: p, change, persistence } = useProject(),
    f = p.framework,
    mode = p.demo ? "demo" : "work";
  const [params, set] = useSearchParams();
  const [guided, toggle] = useState(
      () =>
        params.get("guided") === "1" || matchMedia("(max-width:980px)").matches,
    ),
    [tab, view] = useState(validate ? 1 : 0);
  const [term, search] = useState(""),
    [group, filter] = useState("all"),
    [flag, show] = useState("All"),
    [sort, order] = useState("Catalogue");
  const [filters, expand] = useState(
    () => matchMedia("(min-width:981px)").matches,
  );
  useEffect(() => {
    const wide = matchMedia("(min-width:981px)");
    const adapt = () => expand(wide.matches);
    wide.addEventListener("change", adapt);
    return () => wide.removeEventListener("change", adapt);
  }, []);
  const [pin, keep] = useState("");
  const [candidate, preview] = useState("");
  const trace = traceProject(p),
    { rows, scored, applicable, gaps, met } = trace.summary;
  const { groups, items } = catalogue(f);
  const requested = params.get("item");
  const selected = rows.find((c) => c.id === requested);
  const allRows = rows.map((c) => ({
    ...c,
    keywords: [c.category, c.owner, c.selection, c.note, c.explanation],
  }));
  const visible = searchItems(allRows, term, group).filter(
    (c) =>
      flag === "All" ||
      flag === status(c) ||
      flag === c.selection ||
      (flag === "Needs evidence" &&
        !["Document review", "Current pass"].includes(
          reviewState(c, today()),
        )) ||
      (flag === "Missing owner" && !c.owner.trim()) ||
      (flag === "Findings" && c.finding.trim()),
  );
  // Keep a row stable when a keystroke changes the result of an active filter.
  const editing =
    pin && !visible.some((x) => x.id === pin)
      ? allRows.find((x) => x.id === pin)
      : undefined;
  if (editing) visible.unshift(editing);
  if (sort === "Largest gap") visible.sort((a, b) => gap(b) - gap(a));
  if (sort === "Identifier")
    visible.sort((a, b) => a.id.localeCompare(b.id, "en", { numeric: true }));
  function gap(c: Row) {
    return c.current === null || c.applicability === "Excluded"
      ? -1
      : c.target - c.current;
  }
  const active = chooseSelection(visible, pin || requested),
    index = visible.findIndex((c) => c.id === active),
    page = Math.max(0, Math.floor(index / pageSize)),
    c = visible[index];
  const detail = useRef<HTMLHeadingElement>(null);
  function pick(n: number, focus = true) {
    if (!visible[n]) return;
    const q = new URLSearchParams(params);
    keep("");
    q.set("item", visible[n].id);
    set(q, { replace: true });
    preview("");
    if (focus)
      requestAnimationFrame(() => {
        detail.current?.focus({ preventScroll: true });
        if (matchMedia("(max-width:980px)").matches || guided)
          detail.current?.scrollIntoView({ block: "start" });
      });
  }
  const excluded = c?.applicability === "Excluded";
  const files = read("passport-v2", inventory, { version: 2, items: [] }).items,
    record = files.find((v) => v.id === candidate);
  const linked = trace.rows.find((x) => x.control.id === c?.id);
  function patch(fields: Partial<Assessment>) {
    keep(c.id);
    if (requested !== c.id) {
      const next = new URLSearchParams(params);
      next.set("item", c.id);
      set(next, { replace: true });
    }
    change((old) => {
      const a = old.assessments[c.id] ?? unassessed;
      const updated = {
        ...a,
        ...("provenance" in fields ||
        "note" in fields ||
        "procedure" in fields ||
        "evidence" in fields
          ? { outcome: "Pending" as const }
          : {}),
        ...("note" in fields || "provenance" in fields
          ? { reviewer: "", reviewedOn: "", validUntil: "", passport: "" }
          : {}),
        ...("finding" in fields ||
        "current" in fields ||
        "target" in fields ||
        "applicability" in fields
          ? { decision: "Pending" as const }
          : {}),
        ...fields,
      };
      return { ...old, assessments: { ...old.assessments, [c.id]: updated } };
    });
  }
  function field(
    key: keyof Assessment,
    label: string,
    options?: readonly string[],
    max = 240,
  ) {
    const v = String(c[key] ?? (options ? options[0] : ""));
    const props = {
      value: v,
      onChange: (ev: { target: { value: string } }) =>
        patch({ [key]: ev.target.value }),
    };
    return (
      <label>
        {label}
        {options ? (
          <select
            {...props}
            disabled={key === "outcome" && c.evidence !== "Tested"}
          >
            {options.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        ) : max > 240 ? (
          <textarea {...props} maxLength={max} />
        ) : (
          <input
            {...props}
            maxLength={max}
            type={
              ["reviewedOn", "validUntil", "decisionDate"].includes(key)
                ? "date"
                : "text"
            }
            max={key === "validUntil" ? undefined : today()}
          />
        )}
      </label>
    );
  }
  const where = c && go(f, "bench", mode, c.id);
  const stepper = (
    <div className="a2-actions">
      <button disabled={index <= 0} onClick={() => pick(index - 1)}>
        Previous
      </button>
      <span>
        {index + 1} / {visible.length}
      </span>
      <button
        className="a2-primary"
        disabled={index >= visible.length - 1 || persistence.includes("failed")}
        onClick={() => pick(index + 1)}
      >
        Next requirement →
      </button>
    </div>
  );
  return (
    <div className="a2-pane">
      {p.demo && (
        <CasePin
          step={1}
          body={
            c && c.rationale?.trim() && c.current !== null && !excluded
              ? [
                  p.name,
                  c.id,
                  c.current + " → " + c.target,
                  c.rationale,
                  reviewState(c, today()),
                ].join(" · ")
              : ""
          }
        />
      )}
      <div className="a2-actions a2-stats">
        <b>
          {scored.length}/{applicable.length} rated
        </b>
        <span>{met} at target</span>
        <span>{gaps.length} below target</span>
        <span>{rows.length - applicable.length} excluded</span>
        <span>{trace.current.length} current passes</span>
        <button aria-pressed={!guided} onClick={() => toggle(false)}>
          Expert mode
        </button>
        <button aria-pressed={guided} onClick={() => toggle(true)}>
          Guided mode
        </button>
      </div>
      {validate && (
        <p>
          Follow each reference from request through review, testing,
          remediation and retest. A rating alone cannot establish evidence
          quality. <Link to={go(f, "assurance", mode)}>Assurance Studio →</Link>{" "}
          · <Link to="/evidence-passport">Evidence Passport →</Link>
        </p>
      )}
      {requested && !selected && (
        <p role="alert">
          Requested item outside this scope. Showing the available selection.{" "}
          <Link to={go(f, "scope", mode)}>Review scope</Link>
        </p>
      )}
      <button
        className="a2-filter-toggle"
        aria-expanded={filters}
        onClick={() => expand(!filters)}
      >
        Search and filters · {visible.length} items
      </button>
      {filters && (
        <div
          className="a2-tools"
          onChangeCapture={() => {
            keep("");
            preview("");
          }}
        >
          <label>
            Search requirements
            <input
              type="search"
              value={term}
              placeholder="ID, owner, category or evidence"
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <label>
            Framework area
            <select value={group} onChange={(e) => filter(e.target.value)}>
              <option value="all">All areas</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.id} · {g.title}
                </option>
              ))}
            </select>
          </label>
          <label>
            Show
            <select value={flag} onChange={(e) => show(e.target.value)}>
              {[
                "All",
                "Not assessed",
                "Below target",
                "At target",
                "Excluded",
                "Needs evidence",
                "Missing owner",
                "Findings",
                ...(f === "nist-800-53"
                  ? ["Inherited", "Shared", "System-specific"]
                  : []),
              ].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <label>
            Sort
            <select value={sort} onChange={(e) => order(e.target.value)}>
              {["Catalogue", "Largest gap", "Identifier"].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <button
            onClick={() => {
              keep("");
              preview("");
              search("");
              filter("all");
              show("All");
              order("Catalogue");
            }}
          >
            Clear filters
          </button>
        </div>
      )}
      {editing && (
        <p role="status">
          This item no longer matches your filter. It stays selected while you
          edit. <button onClick={() => keep("")}>Apply filter</button>
        </p>
      )}
      {!c ? (
        <p role="status">
          {rows.length
            ? "No requirements match these filters."
            : "No requirements selected."}{" "}
          <Link to={go(f, "scope", mode)}>Check scope →</Link>
        </p>
      ) : (
        <div className={guided ? "a2-guided" : "a2-bench"}>
          {!guided && (
            <>
              <nav aria-label="Framework navigator" className="a2-box a2-tree">
                <button
                  aria-pressed={group === "all"}
                  onClick={() => {
                    keep("");
                    filter("all");
                  }}
                >
                  All · {rows.length}
                </button>
                {groups.map((g) => {
                  const size = rows.filter((r) => r.group === g.id).length;
                  return (
                    <button
                      key={g.id}
                      aria-pressed={group === g.id}
                      disabled={!size}
                      onClick={() => {
                        keep("");
                        filter(g.id);
                      }}
                    >
                      {g.id} · {g.title}
                      <small>
                        {size ? size + " in scope" : "Reference only"}
                      </small>
                    </button>
                  );
                })}
              </nav>
              <section className="a2-box a2-list">
                <h2>
                  {group === "all"
                    ? "Requirements"
                    : groups.find((g) => g.id === group)?.title}{" "}
                  · {visible.length}
                </h2>
                <div className="a2-actions">
                  <button
                    disabled={!page}
                    onClick={() => pick((page - 1) * pageSize, false)}
                  >
                    Back
                  </button>
                  Page {page + 1} of {Math.ceil(visible.length / pageSize)}
                  <button
                    disabled={(page + 1) * pageSize >= visible.length}
                    onClick={() => pick((page + 1) * pageSize, false)}
                  >
                    More
                  </button>
                </div>
                <table>
                  <thead>
                    <tr>
                      {[
                        "ID and outcome",
                        "Status",
                        "Now",
                        "Goal",
                        "Evidence",
                      ].map((v) => (
                        <th key={v} scope="col">
                          {v}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {visible
                      .slice(page * pageSize, (page + 1) * pageSize)
                      .map((r, i) => (
                        <tr key={r.id} data-active={c.id === r.id}>
                          <th scope="row">
                            <button
                              aria-pressed={c.id === r.id}
                              onClick={() => pick(i + page * pageSize)}
                            >
                              <b>{r.id}</b>
                              <span>{r.title}</span>
                            </button>
                          </th>
                          <td>
                            <span className="a2-badge" data-state={status(r)}>
                              {status(r)}
                            </span>
                          </td>
                          <td data-col="Current">
                            {r.applicability === "Excluded"
                              ? "—"
                              : (r.current ?? "—")}
                          </td>
                          <td data-col="Target">
                            {r.applicability === "Excluded" ? "—" : r.target}
                          </td>
                          <td data-col="Evidence">{reviewState(r, today())}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </section>
            </>
          )}
          <section
            className="a2-box a2-inspector"
            aria-label="Selected requirement details"
          >
            <h2 tabIndex={-1} ref={detail}>
              <span className="a2-id">{c.id}</span> · {c.title}
            </h2>
            <p>
              {c.category} · {status(c)}
            </p>
            <div className="a2-actions">
              {tabs.map((v, i) => (
                <button
                  aria-pressed={tab === i}
                  key={v}
                  onClick={() => view(i)}
                >
                  {v}
                </button>
              ))}
            </div>
            <div key={c.id + "-" + tab}>
              {tab === 0 && (
                <>
                  <img className="a2-thumb" src={image(f)} alt="" />
                  <h3>What to check</h3>
                  <p>{c.explanation}</p>
                  <p>
                    <a
                      target="_blank"
                      rel="noreferrer"
                      href={editions[f].sources[0][1]}
                    >
                      {editions[f].edition} ↗
                    </a>
                  </p>
                  <details open={guided}>
                    <summary>Example and testing prompts</summary>
                    <p>{c.example}</p>
                    <p>
                      Evidence to consider ·{" "}
                      {items.find((item) => item.id === c.id)?.evidence}
                    </p>
                    <p>Evidence status · {c.evidence}</p>
                    {c.details?.map(([k, v]) => (
                      <p key={k}>
                        <b>{k}</b> · {v}
                      </p>
                    ))}
                    {f === "nist-800-53" && c.locator && (
                      <NistDetails locator={c.locator} />
                    )}
                  </details>
                </>
              )}
              {tab === 1 && (
                <>
                  <p>
                    Use sanitised references only. Changing a reference clears
                    the previous review.
                  </p>
                  {field("note", "Evidence reference", undefined, 3000)}
                  {c.passport && (
                    <p>
                      Passport · {c.passport} ·{" "}
                      {files.find((v) => v.id === c.passport)?.reference ===
                      c.note
                        ? "Reference matched"
                        : "Missing or changed. Recheck source."}
                    </p>
                  )}
                  <details>
                    <summary>Link an Evidence Passport record</summary>
                    {files.length ? (
                      <>
                        <label>
                          Saved record
                          <select
                            value={candidate}
                            onChange={(e) => preview(e.target.value)}
                          >
                            <option value="">Choose a reference</option>
                            {files.map((r) => (
                              <option key={r.id} value={r.id}>
                                {r.id} · {r.title}
                              </option>
                            ))}
                          </select>
                        </label>
                        {record && (
                          <>
                            <p>
                              {record.reference} · {record.scope} ·{" "}
                              {record.source} · {state(record)} ·{" "}
                              {record.review} → {record.due}
                            </p>
                            <p>
                              Replaces the reference and provenance. Review and
                              testing must be repeated in this project.
                            </p>
                            <button
                              onClick={() => {
                                patch({
                                  note: record.reference,
                                  passport: record.id,
                                  provenance: record.source,
                                  evidence: "Requested",
                                  confidence: record.confidence,
                                });
                                preview("");
                              }}
                            >
                              Confirm reference link
                            </button>
                          </>
                        )}
                      </>
                    ) : (
                      <Link to="/evidence-passport">Create a reference →</Link>
                    )}
                  </details>
                  {field("provenance", "Source and version")}
                  {field("confidence", "Confidence", [
                    "Unspecified",
                    "Low",
                    "Medium",
                    "High",
                  ])}
                  {field("evidence", "Evidence status", evidenceStates)}
                  {field("reviewer", "Reviewer")}
                  {field("reviewedOn", "Reviewed on")}
                  {field("validUntil", "Valid through")}
                  {field(
                    "procedure",
                    "Test procedure and sample",
                    undefined,
                    2000,
                  )}
                  {field("outcome", "Test outcome", [
                    "Pending",
                    "Passed",
                    "Failed",
                  ])}
                  <p role="status">
                    Review · {reviewState(c, today())}. A pass requires Tested,
                    a current dated review, a reference, a procedure and a
                    passed outcome.
                  </p>
                  <button
                    disabled={!c.note.trim() || !c.reviewer?.trim()}
                    onClick={() =>
                      patch({
                        reviewLog: [
                          ...(c.reviewLog ?? []),
                          {
                            date: today(),
                            reference: c.note,
                            result: reviewState(c, today()),
                            reviewer: c.reviewer!,
                          },
                        ].slice(-12),
                      })
                    }
                  >
                    Record review snapshot
                  </button>
                  {c.reviewLog?.map((r, i) => (
                    <p key={i}>
                      {r.date} · {r.reference} · {r.result} · {r.reviewer}
                    </p>
                  ))}
                </>
              )}
              {tab !== 1 && (
                <>
                  {field("applicability", "Applicability", [
                    "Applicable",
                    "Excluded",
                  ])}
                  {excluded ? (
                    <>
                      {field(
                        "exclusion",
                        "Exclusion rationale",
                        undefined,
                        3000,
                      )}
                      {!c.exclusion.trim() && (
                        <p role="alert">Missing exclusion rationale</p>
                      )}
                    </>
                  ) : (
                    <>
                      <div className="a2-pair">
                        {(["current", "target"] as const).map((k) => (
                          <label key={k}>
                            {k === "current" ? "Current" : "Target"}
                            <select
                              value={c[k] ?? ""}
                              onChange={(e) =>
                                patch({
                                  [k]:
                                    e.target.value === ""
                                      ? null
                                      : Number(e.target.value),
                                })
                              }
                            >
                              {k === "current" && (
                                <option value="">Not assessed</option>
                              )}
                              {[0, 1, 2, 3, 4].map((v) => (
                                <option key={v} value={v}>
                                  {v} / 4
                                </option>
                              ))}
                            </select>
                          </label>
                        ))}
                      </div>
                      <p>
                        X1 implementation scale · 0 absent, 1 planned, 2
                        partial, 3 operating, 4 consistently operating.
                        Independent of formal assurance, legal conclusions and
                        CSF Tiers.
                      </p>
                    </>
                  )}
                  {field("owner", "Control owner")}
                  {f === "nist-800-53" && (
                    <>
                      {field("selection", "Implementation responsibility", [
                        "Inherited",
                        "Shared",
                        "System-specific",
                      ])}
                      {field(
                        "tailoring",
                        "Tailoring and implementation statement",
                        undefined,
                        3000,
                      )}
                    </>
                  )}
                  {f === "iso-27001" && c.id.startsWith("A.") && (
                    <>
                      {field("soa", "Statement of Applicability", [
                        "Pending",
                        "Included",
                        "Excluded",
                      ])}
                      {field("treatment", "Risk treatment", [
                        "Undecided",
                        "Modify",
                        "Avoid",
                        "Share",
                        "Retain",
                      ])}
                      {field(
                        "tailoring",
                        "SoA justification and risk reference",
                        undefined,
                        3000,
                      )}
                    </>
                  )}
                  {(f === "itgc" || f === "soc-2") && (
                    <>
                      {field("design", "Design effectiveness", [
                        "Pending",
                        "Effective",
                        "Deficiency",
                        "Not evaluated",
                      ])}
                      {field("operation", "Operating effectiveness", [
                        "Pending",
                        "Effective",
                        "Exception",
                        "Not evaluated",
                      ])}
                      <Link to={go(f, "workpapers", mode)}>
                        Population, sample and period →
                      </Link>
                    </>
                  )}
                  {field("rationale", "Rating rationale", undefined, 2000)}
                </>
              )}
              {tab === 2 && (
                <>
                  {field("unit", "Business unit")}
                  {field("location", "Location")}
                  {field("asset", "Asset")}
                  {field("finding", "Finding", undefined, 3000)}
                  {field(
                    "nextAction",
                    "Recommendation and next action",
                    undefined,
                    2000,
                  )}
                  {field("decision", "Management response", [
                    "Pending",
                    "Approved",
                    "Rejected",
                  ])}
                  {field("decisionBy", "Decision maker")}
                  {field("decisionDate", "Decision date")}
                  {field("decisionNote", "Decision rationale", undefined, 2000)}
                  <p>Decision · {decisionState(c, today())}</p>
                  {c.finding.trim() && linked && !linked.tasks.length && (
                    <button
                      disabled={p.tasks.length >= 500}
                      onClick={() => {
                        const task = newTask(
                          c.id,
                          "Review " + c.id + " finding",
                          "IMPLEMENT",
                        );
                        change((old) => ({
                          ...old,
                          tasks: [
                            ...old.tasks,
                            { ...task, owner: c.owner || "Unassigned" },
                          ],
                        }));
                      }}
                    >
                      Create remediation task
                    </button>
                  )}
                </>
              )}
            </div>
            {stepper}
            <details open={validate || tab === 2}>
              <summary>Traceability · {c.id}</summary>
              <Link to={where}>Requirement →</Link>
              <p>
                {c.note
                  ? (c.passport || "Evidence · " + c.id) + " · " + c.note
                  : "Reference missing"}
              </p>
              <p>
                {c.finding
                  ? "Finding · " + c.id + " · " + c.finding
                  : "No finding recorded"}
              </p>
              {linked?.tasks.map(({ task }) => (
                <p key={task.id}>
                  <Link
                    to={
                      go(f, "planner", mode, c.id) +
                      "&task=" +
                      encodeURIComponent(task.id)
                    }
                  >
                    {task.id} · {task.title}
                  </Link>{" "}
                  · {taskValidated(task) ? "Validated" : "Retest pending"}
                </p>
              ))}
              {!linked?.tasks.length && <p>No linked task</p>}
              <Link to={go(f, "atlas", mode, c.id)}>
                Compare in Control Atlas →
              </Link>
            </details>
          </section>
        </div>
      )}
    </div>
  );
}
