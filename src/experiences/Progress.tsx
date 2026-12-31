import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { write } from "./storage";
import { assignment, mission, validWeek, type Stage } from "./missions";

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
        {message} <Link to="/x1-academic/?desk=labs&item=pipeline">Open DevSecOps Pipeline →</Link>
      </p>
    ),
  };
}
