import { Link } from "react-router-dom";
import { go, stages } from "./paths";
import type { Framework } from "../console/editions";
export function Journey({
  f,
  view,
  mode,
  item,
}: {
  f: Framework;
  view?: string;
  mode?: "demo" | "work";
  item?: string;
}) {
  return (
    <nav className="a2-path" aria-label="Practitioner journey">
      {stages.map(([label, v], i) => (
        <Link
          aria-current={view === v ? "step" : undefined}
          key={v}
          to={go(f, v, mode, item)}
        >
          <b>{i + 1}</b>
          {label}
        </Link>
      ))}
    </nav>
  );
}
