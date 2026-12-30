import Investigation from "./Investigation";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { readFlag, write } from "./storage";
import { assignment, mission, stages, validWeek, weekDate, weekOf, type Stage } from "./missions";

const key = (w: number, s: Stage) => "mission:" + w + ":" + s;
export function useFinish(stage: Stage, id: number) {
  const [params] = useSearchParams();
  const week = validWeek(params.get("week"));
  const [message, set] = useState("");
  function finish() {
    if (assignment(week, stage).id !== id) return;
    set(
      write(key(week, stage), true)
        ? stage + " complete · " + mission(week)[0]
        : "Cannot save mission progress on this device.",
    );
  }
  return {
    finish,
    notice: message && (
      <p role="status">
        {message} <Link to={"/field-missions?week=" + week}>View mission →</Link>
      </p>
    ),
  };
}
export default function Field() {
  const [search, set] = useSearchParams();
  const week = validWeek(search.get("week")),
    now = weekOf();
  const completed = stages.map((stage) => readFlag(key(week, stage)));
  return (
    <div className="xp-split">
      <section>
        <div className="xp-label">Simulation week · {weekDate(week)} UTC</div>
        <h2>{mission(week)[0]}</h2>
        <p>{mission(week)[4]}</p>
        <progress aria-label="Mission steps" max={3} value={completed.filter(Boolean).length} />
        <p>
          {completed.every(Boolean)
            ? "Mission complete · " + mission(week)[0] + " emblem earned"
            : completed.filter(Boolean).length + " of 3 objectives complete"}
        </p>
        {stages.map((stage, i) => {
          const { path, id } = assignment(week, stage);
          return (
            <Link className="xp-link" key={stage} to={path + "?id=" + id + "&week=" + week}>
              <b>
                0{i + 1} / {stage} {completed[i] ? "✓" : ""}
              </b>
              {
                [
                  "Visit all three chapters and finish the exhibition",
                  "Complete the incident and open the debrief",
                  "Win a stage in the selected trial",
                ][i]
              }{" "}
              →
            </Link>
          );
        })}
        <Investigation week={week}/>
        <div className="hx-actions">
          <Link to="/x1-academic/?desk=assess&standard=nist-csf-2">
            Assess your controls →
          </Link>
          <Link to="/evidence-passport?category=2">Record lessons from the debrief →</Link>
        </div>
      </section>
      <aside className="xp-panel">
        <h2>Scenario library</h2>
        <p>
          Six scenarios rotate on Mondays at 00:00 UTC. Dates identify practice weeks and saved progress. They
          do not indicate publication dates.
        </p>
        <label>
          Week
          <select value={week} onChange={(e) => set({ week: e.target.value })}>
            {Array.from({ length: 261 }, (_, i) => now - i).map((w) => (
              <option key={w} value={w}>
                {weekDate(w)} · {mission(w)[0]}
              </option>
            ))}
          </select>
        </label>
        {Array.from({ length: 6 }, (_, i) => now - i).map((w) => (
          <button key={w} aria-pressed={w === week} onClick={() => set({ week: String(w) })}>
            {w === now ? "This week" : weekDate(w)} · {mission(w)[0]}
          </button>
        ))}
      </aside>
    </div>
  );
}
