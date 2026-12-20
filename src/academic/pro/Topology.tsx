import { useEffect, useId, useRef, useState } from "react";
import {
  ZoomIn,
  ZoomOut,
  Move,
  RotateCcw,
  MousePointer2,
  Server,
  Monitor,
  ShieldCheck,
  Database,
  Cloud,
  Layers,
} from "lucide-react";
type Point = [number, number];
const positions: Point[] = [
  [90, 85],
  [300, 85],
  [510, 85],
  [720, 85],
  [595, 244],
  [192, 244],
];
const net: Point[] = [
  [120, 78],
  [120, 238],
  [400, 158],
  [685, 158],
];
export function Topology({
  nodes,
  edges,
  network = false,
}: {
  nodes: { label: string; status: string; role: string }[];
  edges: number[][];
  network?: boolean;
}) {
  const [compact, resize] = useState(
    () => window.matchMedia("(max-width: 640px)").matches,
  );
  const width = compact ? 420 : 810,
    height = compact ? (network ? 316 : 450) : 320;
  const original: Point[] = compact
      ? network
        ? [
            [100, 48],
            [320, 48],
            [210, 158],
            [210, 268],
          ]
        : [
            [100, 52],
            [100, 166],
            [100, 280],
            [100, 394],
            [320, 280],
            [320, 52],
          ]
      : network
        ? net
        : positions,
    marker = useId().replace(/:/g, "");
  const [coords, C] = useState(original),
    [zoom, Z] = useState(1),
    [pan, P] = useState<Point>([0, 0]),
    [mode, M] = useState(false),
    [selected, S] = useState(network ? 2 : 0);
  const drag = useRef<{ i: number; x: number; y: number; origin: Point }>();
  useEffect(() => {
    const m = window.matchMedia("(max-width: 640px)");
    const change = () => resize(m.matches);
    m.addEventListener("change", change);
    return () => m.removeEventListener("change", change);
  }, []);
  useEffect(() => {
    C(original);
    P([0, 0]);
    Z(1);
  }, [compact]);
  const n = nodes[selected];
  return (
    <section className="panel topo">
      <div className="line spread">
        <h2>
          {network ? "Network · fictional" : "Service dependency topology"}
        </h2>
        <div className="line">
          <button aria-pressed={!mode} onClick={() => M(false)}>
            <MousePointer2 /> Select
          </button>
          <button aria-pressed={mode} onClick={() => M(true)}>
            <Move /> Pan
          </button>
          <button
            aria-label="Zoom out"
            disabled={zoom <= 0.6}
            onClick={() => Z(+(zoom - 0.2).toFixed(1))}
          >
            <ZoomOut />
          </button>
          <button
            aria-label="Zoom in"
            disabled={zoom >= 2}
            onClick={() => Z(+(zoom + 0.2).toFixed(1))}
          >
            <ZoomIn />
          </button>
          <button
            aria-label="Reset diagram"
            onClick={() => {
              Z(1);
              P([0, 0]);
              C(original);
              M(false);
            }}
          >
            <RotateCcw />
          </button>
        </div>
      </div>
      <div
        className="canvas"
        onPointerDown={(e) => {
          const el = (e.target as Element).closest("[data-node]");
          const i = mode || !el ? -1 : Number(el.getAttribute("data-node"));
          if (i >= 0) S(i);
          drag.current = {
            i,
            x: e.clientX,
            y: e.clientY,
            origin: i < 0 ? pan : coords[i],
          };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerUp={() => (drag.current = undefined)}
        onPointerCancel={() => (drag.current = undefined)}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          const factor =
            width /
            (e.currentTarget.querySelector("svg")?.clientWidth ||
              e.currentTarget.clientWidth) /
            (d.i < 0 ? 1 : zoom);
          const x = d.origin[0] + (e.clientX - d.x) * factor,
            y = d.origin[1] + (e.clientY - d.y) * factor;
          if (d.i < 0) P([x, y]);
          else
            C(
              coords.map((p, i) =>
                i === d.i
                  ? [
                      Math.min(width - 85, Math.max(85, x)),
                      Math.min(height - 43, Math.max(40, y)),
                    ]
                  : p,
              ),
            );
        }}
      >
        <svg
          viewBox={"0 0 " + width + " " + height}
          aria-label="Interactive service network"
          role="group"
        >
          <defs>
            <marker
              id={marker}
              markerWidth="7"
              markerHeight="7"
              refX="6"
              refY="3"
              orient="auto"
            >
              <path d="M0 0L6 3L0 6Z" fill="currentColor" />
            </marker>
          </defs>
          <g
            transform={
              "translate(" +
              (width / 2 + pan[0]) +
              " " +
              (height / 2 + pan[1]) +
              ") scale(" +
              zoom +
              ") translate(-" +
              width / 2 +
              " -" +
              height / 2 +
              ")"
            }
          >
            {edges.map(([a, b]) => {
              const [x, y] = coords[a],
                [u, v] = coords[b],
                dx = u - x,
                dy = v - y,
                k = Math.max(1, Math.abs(dx) / 84, Math.abs(dy) / 39);
              return (
                <path
                  key={a + "-" + b}
                  d={
                    "M" + x + " " + y + "L" + (u - dx / k) + " " + (v - dy / k)
                  }
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  markerEnd={"url(#" + marker + ")"}
                  strokeDasharray={a >= 4 || b >= 4 ? "7 5" : undefined}
                />
              );
            })}
            {nodes.map((node, i) => {
              const [x, y] = coords[i],
                Icon = (
                  network
                    ? [Monitor, Monitor, ShieldCheck, Server]
                    : [Server, ShieldCheck, Layers, Database, Server, Cloud]
                )[i];
              return (
                <g
                  key={i}
                  data-node={i}
                  role="button"
                  tabIndex={0}
                  aria-labelledby={marker+"label"+i+" "+marker+"status"+i}
                  aria-pressed={selected === i}
                  onClick={() => !mode && S(i)}
                  onKeyDown={(e) => {
                    if (["Enter", " "].includes(e.key)) {
                      e.preventDefault();
                      S(i);
                    }
                  }}
                  transform={"translate(" + x + " " + y + ")"}
                  className={"node " + node.status.split(" ")[0]}
                >
                  <rect x="-81" y="-36" width="162" height="72" rx="8" />
                  <Icon x="-9" y="-30" width="18" height="18" />
                  <text
                    id={marker+"label"+i} y="6"
                    textAnchor="middle"
                    fontSize={node.label.length > 18 ? 11 : 14}
                    fontWeight="600"
                    fill="currentColor"
                  >
                    {node.label}
                  </text>{" "}
                  <text
                    id={marker+"status"+i} y="25"
                    textAnchor="middle"
                    fontSize="13"
                    fill="currentColor"
                  >
                    {node.status}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      </div>
      <div className="line">
        <label>
          Inspect
          <select value={selected} onChange={(e) => S(+e.target.value)}>
            {nodes.map((a, i) => (
              <option key={i} value={i}>
                {a.label} · {a.status}
              </option>
            ))}
          </select>
        </label>
        <div className="grow">
          <b>{n.role}</b>
          <p>
            Inputs ·{" "}
            {edges
              .filter((e) => e[1] === selected)
              .map((e) => nodes[e[0]].label)
              .join(", ") || "None"}
            {" · Outputs · "}
            {edges
              .filter((e) => e[0] === selected)
              .map((e) => nodes[e[1]].label)
              .join(", ") || "None"}
          </p>
        </div>
      </div>
      <small>
        Drag nodes to rearrange. Arrows show configured links
        {network ? "" : ", dashed links indicate secondary infrastructure"}.
      </small>
    </section>
  );
}
