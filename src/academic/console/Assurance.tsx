import {CasePin} from "@/academic/campus/CasePin"
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Download, Search } from "lucide-react";
import { useProject } from "./context";
import { ControlTable } from "./Controls";
import { traceProject } from "./trace";
import { today } from "../studio/model";
import "./assurance.css";

const formats = ["PDF briefing", "PowerPoint", "Excel workbook"] as const;
export default function Assurance() {
  const { project, notify } = useProject();
  const day = today();
  const trace = useMemo(() => traceProject(project, day), [project, day]);
  const [filter, setFilter] = useState("In scope");
  const [query, setQuery] = useState("");
  const [order, setOrder] = useState("Residual risk");
  const [selected, select] = useState("");
  const [pending, setPending] = useState("");
  const groups = [
    ["In scope", trace.rows],
    ["Evidence needed", trace.requests],
    ["Current passes", trace.current],
    ["Decisions due", trace.decisions],
    ["Supported at target", trace.supported],
  ] as const;
  const records = groups.find(([name]) => name === filter)![1];
  const rows = records
    .filter(({ control, risks, tasks, review }) =>
      [
        control.id,
        control.title,
        control.note,
        control.owner,
        control.asset,
        control.finding,
        review,
        ...risks.map((r) => r.id),
        ...tasks.map((t) => t.task.owner),
      ]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
    )
    .sort((a, b) =>
      order === "Residual risk"
        ? b.exposure - a.exposure
        : order === "Largest gap"
          ? (b.gap ?? -1) - (a.gap ?? -1)
          : a.control.id.localeCompare(b.control.id, "en", { numeric: true }),
    );
  const base = "?standard=" + project.framework;
  async function exportFile(format: (typeof formats)[number]) {
    setPending(format);
    try {
      if (format === "Excel workbook")
        await (await import("./assessmentWorkbook")).downloadAssessment(project);
      else if (format === "PowerPoint") await (await import("./deck")).downloadDeck(project, trace);
      else await (await import("./briefing")).downloadBriefing(project, trace);
    } catch {
      notify("Export failed. Please check your connection and try again.");
    } finally {
      setPending("");
    }
  }

  return (
    <section className="assurance" aria-labelledby="assurance-title">
      {project.demo&&<CasePin step={6} body={project.name+" · "+trace.summary.scored.length+" rated · "+trace.summary.gaps.length+" gaps · "+trace.current.length+" current passes · "+trace.requests.length+" open evidence reviews"}/>}
      <header>
        <div>
          <small>Assurance Studio · {day} UTC</small>
          <h2 id="assurance-title">Evidence and decisions</h2>
        </div>
        <div className="xc-toolbar">
          {formats.map((name) => (
            <button key={name} disabled={!!pending} onClick={() => void exportFile(name)}>
              <Download size={15} />
              {pending === name ? "Preparing…" : name}
            </button>
          ))}
        </div>
      </header>
      <p>
        Reports include the full project. Filters change the register below. Reviewers and decisions are
        self-reported.
      </p>
      <div className="assurance-kpis" role="group" aria-label="Register filters">
        {groups.map(([name, items]) => (
          <button
            type="button"
            key={name}
            aria-pressed={filter === name}
            onClick={() => {
              setFilter(name);
              setQuery("");
            }}
          >
            <span>{name}</span>
            <strong>{items.length}</strong>
            <progress
              aria-label={name + " as share of scope"}
              value={items.length}
              max={trace.rows.length || 1}
            />
          </button>
        ))}
      </div>
      <details>
        <summary>How to read these indicators</summary>
        <p>
          Only applicable requirements count. A current pass requires a tested reference with a named
          reviewer, a procedure, a passed result and dates covering today. A current document review clears
          the request but cannot count as a passed test.
        </p>
        <p>
          Supported at target requires both a current pass and a rating at or above target. Decisions are due
          for gaps, findings or failed tests without a complete management response. Closing a task leaves the
          implementation rating unchanged until reassessment.
        </p>
        <p>
          To link a risk, enter its requirement ID in the risk register’s controls field. Separate IDs with
          semicolons. Exposure shows the highest active residual likelihood × impact on a 1–25 scale.
        </p>
      </details>
      <div className="assurance-tools">
        <label>
          <Search size={16} />
          <input
            type="search"
            aria-label="Search evidence register"
            placeholder="Control, owner, evidence or risk"
            maxLength={160}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <select aria-label="Sort evidence register" value={order} onChange={(e) => setOrder(e.target.value)}>
          <option>Residual risk</option>
          <option>Largest gap</option>
          <option>Identifier</option>
        </select>
        <span role="status">{rows.length} results</span>
      </div>
      <div className="xc-scroll-table" tabIndex={0} role="region" aria-label="Control traceability">
        <table aria-label="Evidence register">
          <thead>
            <tr>
              {[
                "Requirement and finding",
                "Current / target",
                "Evidence",
                "Risk and impact",
                "Action and finish",
                "Decision",
              ].map((h) => (
                <th scope="col" key={h}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ control: c, risks, tasks, exposure, review, decision }) => (
              <tr key={c.id}>
                <td>
                  <button className="xc-record" onClick={() => select(c.id)}>
                    <b>{c.id}</b> {c.title}
                  </button>
                  <small>{c.finding}</small>
                </td>
                <td>
                  {c.current ?? "—"} / {c.target}
                  <small>{c.owner || "Unassigned"}</small>
                </td>
                <td>
                  {review}
                  <small>{c.note || "No reference"}</small>
                </td>
                <td>
                  {exposure ? exposure + " / 25" : "—"}
                  {risks.map((r) => (
                    <small key={r.id}>
                      {r.id} · {r.status} · {r.businessImpact || r.threat}
                    </small>
                  ))}
                </td>
                <td>
                  {tasks.length
                    ? tasks.map(({ task: t, end }) => (
                        <small key={t.id}>
                          {t.title} · {t.owner} · {end} · {t.status}
                        </small>
                      ))
                    : "—"}
                </td>
                <td>
                  {decision}
                  <small>{c.decisionBy}</small>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p>No matching controls in this view.</p>}
      </div>
      <nav className="xc-profile-actions" aria-label="Assurance workflow">
        <Link to={"/x1-academic/assess-simulate" + base + "&view=matrix"}>Review risk and impact</Link>
        <Link to={"/x1-academic/implement-plan" + base}>
          Remediation · {trace.validated.length} of {trace.schedule.rows.length} tasks validated
        </Link>
        <Link to={"/x1-academic/assess-simulate" + base + "&view=executive"}>Executive dashboard</Link>
      </nav>
      {selected && <ControlTable title="Review control" ids={[selected]} close={() => select("")} />}
    </section>
  );
}
