import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useProject } from "../console/context";
import {
  catalogue,
  frameworkIds,
  names,
  type Framework,
} from "../console/catalogue";
import { editions } from "../console/editions";
import { traceProject } from "../console/trace";
import { reportData } from "../console/reportData";
import { download } from "@/experiences/storage";
import { records } from "@/experiences/evidence";
import { today } from "../studio/model";
import { searchItems } from "./academic-helpers.mjs";
import { go } from "./paths";
import { stats, type Project } from "../console/project";
export function Atlas() {
  const { project: p, change } = useProject(),
    f = p.framework;
  const [params] = useSearchParams();
  const [q, query] = useState(""),
    [r, find] = useState(""),
    [origin, left] = useState(params.get("item") ?? ""),
    [target, right] = useState<Framework>(
      f === "nist-800-53" ? "nist-csf-2" : "nist-800-53",
    ),
    [destination, select] = useState("");
  type Mapping = NonNullable<Project["mappings"]>[number];
  const [relation, set] = useState<Mapping["relation"]>("Related"),
    [reason, explain] = useState(""),
    [reviewer, author] = useState("");
  const list = (id: Framework, term: string) =>
    searchItems(
      catalogue(id)
        .items.filter((c) => !c.withdrawn)
        .map((c) => ({ ...c, keywords: [c.category, c.explanation] })),
      term,
    );
  const a = list(f, q),
    b = list(target, r),
    from = a.find((c) => c.id === origin) ?? a[0],
    to = b.find((c) => c.id === destination) ?? b[0];
  const current = p.mappings ?? [];
  const dupe = current.some(
    (m) =>
      m.origin === from?.id && m.target === target && m.destination === to?.id,
  );
  const scoped = stats(p).rows.some((v) => v.id === from?.id);
  function reset() {
    explain("");
    author("");
  }
  return (
    <div className="a2-pane">
      <h2>Compare controls across catalogues</h2>
      <p>
        Candidate links describe a possible relationship. Review scope and both
        editions before saving. Ratings and evidence are never copied.{" "}
        <Link to="/knowledge-atlas">Open Knowledge Atlas →</Link>
      </p>
      <div className="a2-duo">
        {[f, target].map((id, i) => {
          const row = i ? to : from,
            rows = i ? b : a;
          return (
            <section className="a2-box" key={id}>
              <h3>
                {i ? "Destination" : "Origin"} · {names[id]}
              </h3>
              {i === 1 && (
                <label>
                  Compare with
                  <select
                    value={target}
                    onChange={(e) => {
                      right(e.target.value as Framework);
                      find("");
                      select("");
                      reset();
                    }}
                  >
                    {frameworkIds
                      .filter((k) => k !== f)
                      .map((k) => (
                        <option key={k} value={k}>
                          {names[k]}
                        </option>
                      ))}
                  </select>
                </label>
              )}
              <label>
                Search {i ? "destination" : "origin"}
                <input
                  type="search"
                  value={i ? r : q}
                  onChange={(e) => {
                    (i ? find : query)(e.target.value);
                    reset();
                  }}
                />
              </label>
              {row ? (
                <>
                  <label>
                    {rows.length} matches
                    <select
                      aria-label={i ? "Destination control" : "Origin control"}
                      value={row.id}
                      onChange={(e) => {
                        (i ? select : left)(e.target.value);
                        reset();
                      }}
                    >
                      {[
                        row,
                        ...rows.filter((c) => c.id !== row.id).slice(0, 49),
                      ].map((c) => (
                        <option value={c.id} key={c.id}>
                          {c.id} · {c.title}
                        </option>
                      ))}
                    </select>
                  </label>
                  {rows.length > 50 && (
                    <small>
                      Showing 50. Refine by identifier to narrow the list.
                    </small>
                  )}
                  <h3>
                    {row.id} · {row.title}
                  </h3>
                  <p>{row.explanation}</p>
                  <a
                    href={editions[id].sources[0][1]}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {editions[id].edition} ↗
                  </a>
                </>
              ) : (
                <p>No matching control.</p>
              )}
            </section>
          );
        })}
      </div>
      <h3>Evidence Passport candidates</h3>
      <div className="a2-actions">
        {records.flatMap((v) =>
          v.links
            .filter((x) => x[0] === f)
            .flatMap(([, key]) =>
              v.links
                .filter((x) => x[0] !== f)
                .map(([id, k, note]) => (
                  <button
                    key={key + id + k}
                    onClick={() => {
                      query("");
                      left(key);
                      right(id);
                      select(k);
                      find("");
                      explain(v.title + " · " + note);
                      author("");
                    }}
                  >
                    {key} → {names[id]} {k}
                  </button>
                )),
            ),
        )}
        {!records.some((v) => v.links.some((x) => x[0] === f)) && (
          <p>
            No curated pairs for this framework. Compare the two catalogues
            manually.
          </p>
        )}
      </div>
      <div className="a2-box">
        <p>
          {from?.id} → {to?.id} ·{" "}
          {scoped ? "Origin in scope" : "Origin outside project scope"}
        </p>
        <label>
          Relationship
          <select
            value={relation}
            onChange={(e) => set(e.target.value as Mapping["relation"])}
          >
            <option>Related</option>
            <option>Partial</option>
            <option>Supports</option>
          </select>
        </label>
        <label>
          Mapping rationale and provenance
          <textarea
            maxLength={1200}
            value={reason}
            onChange={(e) => explain(e.target.value)}
          />
        </label>
        <label>
          Mapping reviewer
          <input
            maxLength={240}
            value={reviewer}
            onChange={(e) => author(e.target.value)}
          />
        </label>
        <button
          className="a2-primary"
          disabled={
            !from ||
            !to ||
            !reason.trim() ||
            !reviewer.trim() ||
            dupe ||
            current.length >= 250
          }
          onClick={() => {
            change((old) => ({
              ...old,
              mappings: [
                ...current,
                {
                  origin: from.id,
                  destination: to.id,
                  target,
                  sourceEdition: editions[f].edition,
                  targetEdition: editions[target].edition,
                  relation,
                  reason,
                  reviewer,
                  date: today(),
                },
              ],
            }));
            reset();
          }}
        >
          {dupe ? "Already linked" : "Confirm reviewed link"}
        </button>
      </div>
      <h3>Reviewed links · {current.length}</h3>
      {current.map((m, i) => (
        <article key={i} className="a2-box">
          <a target="_blank" rel="noreferrer" href={editions[f].sources[0][1]}>
            {m.sourceEdition} · {m.origin}
          </a>{" "}
          → {m.relation} →{" "}
          <a
            target="_blank"
            rel="noreferrer"
            href={editions[m.target].sources[0][1]}
          >
            {m.targetEdition} · {m.destination}
          </a>
          <p>
            {m.reason} · {m.reviewer} · {m.date}
          </p>
          {(m.targetEdition !== editions[m.target].edition ||
            m.sourceEdition !== editions[f].edition) && (
            <p>Edition changed. Review again before use.</p>
          )}
          <button
            onClick={() => {
              if (confirm("Remove this link?"))
                change((old) => ({
                  ...old,
                  mappings: current.filter((x) => x !== m),
                }));
            }}
          >
            Remove link
          </button>
        </article>
      ))}
    </div>
  );
}
export function Brief() {
  const { project: p, change } = useProject(),
    trace = traceProject(p),
    s = trace.summary,
    report = reportData(p, trace),
    f = p.framework,
    mode = p.demo ? "demo" : "work";
  const priorities = trace.rows
    .filter((x) => x.gap || x.control.finding.trim() || x.review === "Failed")
    .sort((a, b) => b.exposure - a.exposure || (b.gap ?? 0) - (a.gap ?? 0));
  const lines = [
    report.title + " · " + p.name,
    report.stamp,
    editions[f].edition,
    p.scope.context || "Scope not recorded",
    report.disclaimer,
    s.scored.length
      ? s.current.toFixed(2) +
        " current (rated) · " +
        s.target.toFixed(2) +
        " target (applicable)"
      : "No rated items. No performance conclusion.",
    s.applicable.length -
      s.scored.length +
      " unrated · " +
      (s.rows.length - s.applicable.length) +
      " excluded · " +
      trace.rows.filter(
        (x) =>
          x.control.note.trim() &&
          !["Current pass", "Document review"].includes(x.review),
      ).length +
      " references needing review",
    ...report.pages.flatMap((page) => [
      page.title,
      ...page.metrics.map(([k, v]) => k + " · " + v),
      page.note,
    ]),
    "Management commentary",
    p.briefing || "No commentary entered",
    "Scope notes",
    ...Object.entries(p.practice ?? {}).map(([k, v]) => k + " · " + v),
    "Review priorities by residual exposure and implementation gap",
    ...priorities.map(({ control: c, review, tasks, decision }) =>
      [
        c.id,
        c.title,
        c.current ?? "Unrated",
        "→",
        c.target,
        c.owner || "Unassigned",
        c.finding || "Finding not recorded",
        c.nextAction || "Action not recorded",
        review,
        decision,
        ...tasks.map(({ task }) => task.id),
      ].join(" · "),
    ),
    "Proposed schedule · estimates",
    ...p.tasks.map((t) =>
      [
        t.id,
        t.title,
        t.owner || "Unassigned",
        t.duration + " days",
        "Dependencies " + (t.dependencies.join(", ") || "none"),
      ].join(" · "),
    ),
  ];
  return (
    <div className="a2-pane">
      <p>
        {report.stamp} · {p.scope.context || "Scope not recorded"} ·{" "}
        {report.disclaimer}
      </p>
      <h2>{lines[5]}</h2>
      <p>{lines[6]}</p>
      <div className="a2-actions">
        <Link to={go(f, "executive", mode)}>Executive dashboard</Link> ·{" "}
        <Link to={go(f, "assurance", mode)}>
          Assurance Studio and PDF reports
        </Link>{" "}
        · <Link to="/boardroom">Model a fictional portfolio</Link>
      </div>
      <div className="a2-duo">
        {report.pages.map((d) => (
          <section className="a2-box" key={d.title}>
            <h3>{d.title}</h3>
            {d.metrics.map(([k, v, why]) => (
              <p key={k}>
                <b>
                  {k} · {v}
                </b>
                <br />
                {why}
              </p>
            ))}
            <p>{d.note}</p>
          </section>
        ))}
        <section className="a2-box">
          <label>
            Management commentary, decisions requested and assumptions
            <textarea
              rows={6}
              maxLength={4000}
              value={p.briefing ?? ""}
              onChange={(e) => {
                const briefing = e.target.value;
                change((old) => ({ ...old, briefing }));
              }}
            />
          </label>
          <button
            className="a2-primary"
            onClick={() => download(f + "-briefing.txt", lines.join("\n"))}
          >
            Download editable briefing
          </button>
          <p>
            The text export includes all priorities, commentary and proposed
            dependencies. Boardroom assumptions stay separate.
          </p>
        </section>
      </div>
      <h2>Priorities · {priorities.length}</h2>
      <p>
        Ordered by linked residual exposure, then by gap. Showing up to ten.
      </p>
      {priorities
        .slice(0, 10)
        .map(({ control: c, review, tasks, decision }) => (
          <article className="a2-box" key={c.id}>
            <Link to={go(f, "bench", mode, c.id)}>
              {c.id} · {c.title}
            </Link>
            <p>
              {c.owner || "Unassigned"} · {c.current ?? "Unrated"} → {c.target}{" "}
              · {review} · {decision}
            </p>
            <p>
              {c.finding || "No finding entered"} ·{" "}
              {c.nextAction || "Next action needed"}
            </p>
            {tasks.map(({ task }) => (
              <p key={task.id}>
                <Link
                  to={
                    go(f, "planner", mode, c.id) +
                    "&task=" +
                    encodeURIComponent(task.id)
                  }
                >
                  {task.title}
                </Link>{" "}
                · {task.duration} days · {task.dependencies.length} dependencies
              </p>
            ))}
          </article>
        ))}
    </div>
  );
}
