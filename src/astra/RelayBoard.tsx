import { useState } from "react";
import { relay, checkRoute } from "./relay";
import { stories } from "./campaign";
const locations = [
  "Cross the city",
  "Trace the archive",
  "Restore the station relay",
  "Carry the samples",
  "Reach the council",
];
const closures = [
  "street closed",
  "sealed shelf",
  "airlock offline",
  "sterile zone",
  "fallen arch",
];
export default function RelayBoard({
  i,
  trail,
  earned,
  move,
  level,
}: {
  i: number;
  trail: number[];
  earned: boolean;
  move: (v: number[], finish: boolean) => void;
  level: number;
}) {
  const [note, report] = useState("");
  const { start, first, second, end, blocked } = relay(i);
  const steps = trail.length ? trail : [start],
    current = steps[steps.length - 1],
    done = current === end;
  const world = Math.floor(i / 4),
    row = stories[i];
  const label = (x: number) =>
    x === start
      ? "Start"
      : x === first
        ? "1"
        : x === second
          ? "2"
          : x === end
            ? "Finish"
            : blocked.includes(x)
              ? "×"
              : steps.includes(x)
                ? "•"
                : "·";
  function step(cell: number) {
    if (done) return;
    const next = [...steps, cell];
    const error = checkRoute(i, next);
    if (error) return report(error);
    if (level === 2 && next.length > 9)
      return report(
        "The eight-move limit has been reached. Undo and shorten the route.",
      );
    const arrived = cell === end;
    move(next, arrived);
    report(
      arrived ? "" : cell === first ? row[4] : cell === second ? row[6] : "",
    );
  }
  return (
    <details
      className="relay"
      onKeyDown={(e) => {
        const delta = (
          { ArrowUp: -4, ArrowDown: 4, ArrowRight: 1, ArrowLeft: -1 } as Record<
            string,
            number
          >
        )[e.key];
        if (delta !== undefined && e.currentTarget.open) {
          e.stopPropagation();
          e.preventDefault();
          step(current + delta);
        }
      }}
    >
      <summary>
        {locations[world]} · {earned ? "Route badge earned" : "Bonus route"}
      </summary>
      <p>
        Collect 1 · {row[3]}, then 2 · {row[5]}. Finish at {row[1]}. Tap
        adjacent squares or use arrow keys. Avoid × ({closures[world]}) and
        never cross your trail.
      </p>
      <div className="relay-grid" role="group" aria-label="Courier map">
        {Array.from({ length: 16 }, (_, n) => (
          <button
            key={n}
            type="button"
            aria-label={
              ([start, first, second, end].includes(n)
                ? label(n) + " · "
                : "") +
              "Row " +
              (1 + Math.floor(n / 4)) +
              ", column " +
              (1 + (n % 4)) +
              ", " +
              (blocked.includes(n)
                ? closures[world]
                : n === first
                  ? row[3]
                  : n === second
                    ? row[5]
                    : n === end
                      ? row[1]
                      : "path") +
              (steps.includes(n) ? ", visited" : "")
            }
            aria-current={n === current ? "step" : undefined}
            aria-pressed={steps.includes(n)}
            data-hint={level === 0 && !done && !checkRoute(i, [...steps, n])}
            onClick={() => step(n)}
          >
            {label(n)}
          </button>
        ))}
      </div>
      <p aria-live="polite">
        {steps.length - 1} moves{level === 2 ? " of 8" : ""} ·{" "}
        {done
          ? "Records delivered. " + row[11]
          : note ||
            "Find " +
              (!steps.includes(first)
                ? row[3]
                : !steps.includes(second)
                  ? row[5]
                  : row[1])}
      </p>
      <button
        disabled={steps.length === 1 || done}
        onClick={() => {
          move(steps.slice(0, -1), false);
          report("");
        }}
      >
        Undo move
      </button>{" "}
      <button
        onClick={() => {
          move([start], false);
          report("");
        }}
      >
        Restart route
      </button>
    </details>
  );
}
