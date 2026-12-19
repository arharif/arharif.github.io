import { readFlag } from "@/experiences/storage";
import { mission, weekOf, weekDate, stages } from "@/experiences/missions";
import { useSearchParams, Link } from "react-router-dom";
import { useState } from "react";
import { industries, incidents } from "@/experiences/industry";
import { download } from "@/experiences/storage";
import { loadCase, saveCase, namesOfSteps, sectors, casePath } from "./CasePin";
import { go } from "./paths";
import type { Framework } from "../console/editions";
import { artwork } from "../hybrid/Desk";
const frameworks: Framework[] = [
  "pci-dss",
  "iso-27001",
  "nist-csf-2",
  "nist-800-53",
  "iso-22301",
  "soc-2",
];
const instructions = [
  "Select an evidence question and record the challenge.",
  "Inspect a scoped demo item and document your reasoning.",
  "Commit three decisions and save the resulting timeline.",
  "Compare repair and alternate routes at the same demand.",
  "Adjust capacity and record the recovery margin.",
  "Create a fictional reference and save it before linking.",
  "Review the demo register and capture its actual gaps.",
  "Allocate a fictional budget and explain the assumptions.",
];
export default function Cases() {
  const [params] = useSearchParams();
  const n = /^[0-5]$/.test(params.get("case") ?? "")
    ? Number(params.get("case"))
    : 0;
  return <File key={n} n={n} crisis={params.get("step") === "crisis"} />;
}
function File({ n, crisis }: { n: number; crisis: boolean }) {
  const m = industries[n],
    f = frameworks[n],
    incident = incidents.findIndex((v) => v[0] === n);
  const [entries, refresh] = useState(() => loadCase(n)),
    [error, warn] = useState("");
  const week = weekOf();
  const done = stages.filter((stage) =>
    readFlag("mission:" + week + ":" + stage),
  );
  const links = [
    "/knowledge-atlas?topic=recovery",
    go(f, "bench", "demo") + "&guided=1",
    "/crisis-room?id=" + incident,
    "/industry-twins?id=" + n,
    "/decision-lab?tolerance=" + Math.min(240, m.limit),
    "/evidence-passport?category=1",
    go(f, "assurance", "demo"),
    "/boardroom?profile=" + (n === 4 ? 2 : n === 5 ? 1 : 0),
  ];
  const memo = [
    "Fictional exercise · " + sectors[n] + " · v1",
    m.caution,
    ...namesOfSteps.map((v, i) => {
      const row = entries.find((e) => e.step === i);
      return v + " — " + (row ? row.date + "\n" + row.body : "No snapshot");
    }),
  ].join("\n\n");
  return (
    <div className="a2-workspaces a2-pane">
      <h1>Case Files</h1>
      <p>
        Choose a fictional service. Save each result explicitly to build a local
        case memo. Each lab uses its own model. The framework demo is separate
        from personal assessments.
      </p>
      <nav className="a2-cases" aria-label="Case sector">
        {sectors.map((label, i) => (
          <Link
            className="a2-box"
            aria-current={i === n ? "page" : undefined}
            key={i}
            to={casePath(i)}
          >
            <img width="138" height="112" src={artwork(i, true)} alt="" />
            {label} · {loadCase(i).length}/8
          </Link>
        ))}
      </nav>
      <h2 className="a2-heading">{incidents[incident][2]}</h2>
      <p>
        {incidents[incident][3]} {m.caution}
      </p>
      <p>
        {m.systems.join(" → ")} · Model objective {m.limit} minutes
      </p>
      <div className="a2-actions">
        <Link
          className="hx-btn primary"
          to={
            links[
              crisis
                ? 2
                : Math.max(
                    0,
                    links.findIndex(
                      (_, i) => !entries.some((e) => e.step === i),
                    ),
                  )
            ] +
            "&case=" +
            n
          }
        >
          {crisis
            ? "Rehearse this crisis"
            : entries.length === 8
              ? "Review again"
              : "Continue case"}
        </Link>
        <Link className="hx-btn" to={go(f, "learn", "demo")}>
          Framework guide
        </Link>
        <Link className="hx-btn" to={go(f, "scope", "demo")}>
          Scope demo
        </Link>
        <Link className="hx-btn" to={"/field-missions?week=" + week}>
          Weekly Field Missions
        </Link>
        <Link className="hx-btn" to={go(f, "brief", "demo")}>
          Demo briefing
        </Link>
      </div>
      <p>
        Field Mission · {weekDate(week)} UTC · {mission(week)[0]} ·{" "}
        {done.length} of 3 objectives complete
        {done.length > 0 ? " · " + done.join(", ") : ""}. Weekly progress is
        shared across cases.
      </p>
      <h2 className="a2-heading">
        Case memo · {entries.length} of 8 snapshots
      </h2>
      <div className="a2-duo">
        {links.map((url, i) => {
          const entry = entries.find((e) => e.step === i);
          return (
            <article key={i} className="a2-box">
              <h3>
                {i + 1}. {namesOfSteps[i]}
              </h3>
              <p>{instructions[i]}</p>
              {entry && (
                <details>
                  <summary>Captured {entry.date.slice(0, 10)}</summary>
                  <p>{entry.body}</p>
                </details>
              )}
              <Link className="hx-btn" to={url + "&case=" + n}>
                Open {namesOfSteps[i]} →
              </Link>
            </article>
          );
        })}
      </div>
      <div className="a2-actions">
        <button
          className="hx-btn"
          onClick={() => download("case-" + n + ".txt", memo)}
        >
          Download case memo
        </button>
        <button
          className="hx-btn"
          onClick={() => {
            if (
              confirm(
                "Remove all snapshots for this case? Projects and source records stay intact.",
              )
            ) {
              if (saveCase(n, [])) refresh([]);
              else warn("Unable to reset this case.");
            }
          }}
        >
          Reset case
        </button>
        {error}
      </div>
    </div>
  );
}
