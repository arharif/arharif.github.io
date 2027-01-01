import { useEffect, useState } from "react";
import { safeStorage } from "@/lib/storage";
import { cases } from "../console/catalogue";
import { names, type Framework } from "../console/editions";
import { consoleProjectKey } from "../console/savedProjects";
import { implementation } from "./implementation";
import { demoUrl, useDesk } from "./shared";
import { useNavigate } from "react-router-dom";

const stages = [
  "learn",
  "plan",
  "scope",
  "assess",
  "evidence",
  "risks",
  "roadmap",
  "board",
];
const labels = [
  "Learn",
  "Plan",
  "Scope",
  "Assess",
  "Evidence",
  "Risks",
  "Roadmap",
  "Boardroom",
];
const targets = [
  ".course",
  ".ticket-board",
  ".scope-assets",
  ".editable",
  ".connected-register",
  ".matrix",
  ".portfolio-v7",
  ".brief-priorities",
];
const key = (id: string) => "x1:walk:1:" + id;
type Progress = { stage: number; mode: "active" | "paused" | "complete" };
function read(id: string): Progress | undefined {
  try {
    const v = JSON.parse(safeStorage.get(key(id)) || "null");
    if (
      v &&
      ["active", "paused", "complete"].includes(v.mode) &&
      Number.isInteger(v.stage) &&
      stages[v.stage]
    )
      return v;
  } catch {
    /* An unreadable guide must never prevent opening a project. */
  }
}
export function DemoActions({ f }: { f: Framework }) {
  let resume = "";
  try {
    const upgraded = safeStorage.get(consoleProjectKey(f) + ":case-copy-v10-demo");
    const p = JSON.parse(
      upgraded || safeStorage.get(consoleProjectKey(f) + ":case-copy-v4-demo") || "null",
    );
    const progress =
      p?.demo === true &&
      p.framework === f &&
      p.identity?.id &&
      read(p.identity.id);
    if (progress || upgraded) resume = demoUrl(f, progress ? stages[progress.stage] : "learn").replace("practice-v4", upgraded ? "practice-v10" : "practice-v4");
  } catch {
    /* Leave invalid records untouched for recovery. */
  }
  return (
    <>
      <a className="btn demo" href={resume || demoUrl(f)}>{resume?"Resume demo":"Try demo"}</a>
    </>
  );
}
export function Walkthrough() {
  const { p, f, desk, persistence, link } = useDesk(),
    id = p.identity?.id || "",
    i = stages.indexOf(desk),
    navigate = useNavigate();
  const [progress, set] = useState(() => read(id)),
    [failed, warn] = useState("");
  const active = progress?.mode === "active";
  useEffect(()=>{
    if (i<0 || !id || !progress || progress.stage===i || progress.mode==="complete") return;
    const next={...progress,stage:i};
    safeStorage.set(key(id),JSON.stringify(next));
    if(read(id)?.stage!==i)warn("Device storage unavailable. Guide step was not saved.");
    set(next)
  },[i,id]);
  const scenario = cases[f],
    [task, output, criteria] = implementation[f][0];
  const finding = Object.keys(p.findings?.entries || {})[0];
  const instructions = [
    "Read the course introduction and identify the service in this case. Decide what a good result would look like.",
    !p.engagement?.tasks.length?"Add a work package to the plan, assign an owner and check capacity.":"Open a ticket in the board. Inspect “" +
      (p.engagement?.tasks[0]?.title || "the first available work package") +
      "”. Change its owner or estimate and save. Check the deliverable “" +
      (p.engagement?.tasks[0]?.deliverable || "add a deliverable") +
      "”.",
    "Trace " +
      scenario.scope +
      " to an asset. Review its boundary and explain any exclusion. A changed boundary may require retesting.",
    "Open " +
      (finding || "a reference") +
      " in the register. Compare the previous finding with a new observation. Record a revision only when you have support.",
    "Follow a reference back to its finding. Check the date, source and coverage before recording a review. Consider this test — " +
      criteria,
    "Select an occupied residual matrix cell. Compare the owner’s remaining exposure with the inherent rating and tolerance.",
    "Choose an initiative, then inspect the corrective action, owner and retest criteria. Delivery alone cannot validate closure.",
    "Use the CEO perspective to identify a decision about " +
      scenario.scope +
      ". Expand Assurance by domain to check whether the evidence and remaining gaps support that decision.",
  ];
  useEffect(() => {
    if (!active) return;
    const mark = () =>
      document
        .querySelector("#main " + targets[i])
        ?.setAttribute("data-guided", "true");
    const observer = new MutationObserver(mark);
    observer.observe(document.getElementById("main")!, {
      subtree: true,
      childList: true,
    });
    mark();
    return () => {
      observer.disconnect();
      document
        .querySelectorAll("[data-guided]")
        .forEach((n) => n.removeAttribute("data-guided"));
    };
  }, [active, i]);
  if (i < 0 || !id) return null;
  function move(stage: number, mode: Progress["mode"] = "active") {
    if (persistence === "Save failed" && stage !== i)
      return warn("Save or export the project before leaving this stage.");
    const next = { stage, mode };
    safeStorage.set(key(id), JSON.stringify(next));
    const saved = read(id);
    if (saved?.stage !== stage || saved.mode !== mode)
      return warn(
        "Guide progress could not be saved. You can still use the project tabs.",
      );
    warn("");
    set(next);
    if (i !== stage) navigate(link(stages[stage]));
  }
  return (
    <section className="panel walk-v7" aria-label="Demo guide">
      <div className="line spread">
        <strong>
          {names[f]} · {p.name || scenario.name}
        </strong>
        {active ? (
          <span role="status">
            Stage {i + 1} of 8 · {labels[i]}
          </span>
        ) : (
          <button
            onClick={() =>
              move(
                progress && progress.mode !== "complete" ? progress.stage : 0,
              )
            }
          >
            {progress?.mode === "complete"
              ? "Replay guide"
              : progress
                ? "Resume guide"
                : "Start guide"}
          </button>
        )}
      </div>
      {active ? (
        <>
          <p>{instructions[i]}</p>
          <div className="line">
            <button disabled={!i} onClick={() => move(i - 1)}>
              Back
            </button>
            <button
              onClick={() => {
                const el =
                  document.querySelector<HTMLElement>("[data-guided]") ||
                  document.querySelector<HTMLElement>("#main h1");
                if (el) {
                  el.tabIndex = -1;
                  el.focus();
                  el.scrollIntoView({ block: "center" });
                }
              }}
            >
              Show me
            </button>
            <button
              aria-label={i===7?"Finish guide":"Next"} className="primary"
              onClick={() => (i === 7 ? move(i, "complete") : move(i + 1))}
            >
              {i === 7 ? "Finish guide" : "Next · "+labels[i+1]}
            </button>
            <button onClick={() => move(i, "paused")}>Skip guide</button>
          </div>
        </>
      ) : null}
      {(i === 0 || !active) && (
        <p>
          {p.engagement?.objective || scenario.scope}.{" "}
          {progress?.mode === "complete" ? "Guide complete. " : ""}Only your
          edits change the assessment.
        </p>
      )}
      {failed && <p role="alert">{failed}</p>}
    </section>
  );
}
