import { useState } from "react";
import { useDesk, url } from "./shared";
import { completedCase, newPractice } from "./completed";
import { consoleProjectKey } from "../console/savedProjects";
import { parseProject, type Project } from "../console/project";
import { isOpenRisk } from "../workspace/risk";

function summary(p: Project) {
  return [p.name, p.risks.length + " risks", p.risks.filter(isOpenRisk).length + " active",
    (p.engagement?.tasks.length ?? 0) + " tickets"].join(" · ");
}

export function ScenarioChoice() {
  const { p, f, persistence } = useDesk();
  const [dismissed, dismiss] = useState(false);
  const [compare, show] = useState(false);
  const [error, warn] = useState("");
  const key = consoleProjectKey(f) + ":case-copy-v10-demo";
  const destination = url("learn", f, true) + "&case=practice-v10";
  const [exists, found] = useState(() => {
    try { return localStorage.getItem(key) !== null; } catch { return false; }
  });
  if (dismissed || !p.demo || p.scenario || p.caseDate || persistence !== "Saved on this device") return null;
  const baseline = completedCase(f);
  function create() {
    try {
      if (localStorage.getItem(key) !== null) {
        found(true);
        return;
      }
      const fresh = newPractice(f);
      fresh.scenario.origin = "upgrade";
      const raw = JSON.stringify(fresh);
      parseProject(raw);
      localStorage.setItem(key, raw);
      if (localStorage.getItem(key) !== raw) throw Error();
      location.assign(destination);
    } catch {
      warn("Cannot verify a new copy. Keep a backup and check available browser storage.");
    }
  }
  return <section className="panel" aria-label="Scenario versions">
    <h2>Earlier demo format</h2>
    <p>Your work stays here. A separate copy starts with the latest fictional records. Edits are never merged automatically.</p>
    <div className="line">
      <button onClick={() => dismiss(true)}>Continue existing</button>
      <button aria-expanded={compare} onClick={() => show(!compare)}>Compare changes</button>
      <a className="btn" href={url("learn", f, true) + "&case=preview-v10"}>Explore latest demo</a>
      {exists ? <a className="btn" href={destination}>Open upgraded copy</a> :
        <button className="primary" onClick={create}>Create upgraded copy</button>}
    </div>
    {compare && <div role="status"><p>Saved · {summary(p)}</p><p>Latest · {summary(baseline)}</p></div>}
    {error && <p role="alert">{error}</p>}
  </section>;
}
