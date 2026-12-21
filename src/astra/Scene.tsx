import { useEffect, useState, useRef, useId } from "react";
import { safeStorage } from "@/lib/storage";
import "./scene.css";
export type Pin = {
  id: string;
  x: number;
  y: number;
  label: string;
  kind?: string;
  lit?: boolean;
};
export type Model = {
  pins: Pin[];
  edges: string[][];
  world: number;
  angle: number;
  zoom: number;
  low: boolean;
};
type Props = {
  pins: Pin[];
  edges: string[][];
  world: number;
  pick: (id: string) => void;
  move?: (x: number, y: number, id: string) => void;
  active?: string;
  paused?: boolean;
};
export default function Scene({
  pins,
  edges,
  world,
  pick,
  move,
  active,
  paused,
}: Props) {
  const host = useRef<HTMLDivElement>(null),
    uid = useId().replace(/:/g, ""),
    scope = world < 0 ? "studio" : "tour";
  const [flat, F] = useState(
      () => safeStorage.get("x1:scene:" + scope) === "2d",
    ),
    [reason, R] = useState(""),
    [ready, D] = useState(false);
  const [angle, A] = useState(0),
    [zoom, Z] = useState(1),
    [low, L] = useState(() => innerWidth < 650);
  const api = useRef<ReturnType<typeof import("./render").mount>>();
  const model = { pins, edges, world, angle, zoom, low },
    last = useRef(model);
  last.current = model;
  const two = flat || !!reason;
  useEffect(() => {
    if (two) return;
    let live = true;
    const fail = (message: string) => {
      if (live) R(message);
    };
    import("./render")
      .then(({ mount }) => {
        if (!live || !host.current) return;
        try {
          api.current = mount(host.current, fail);
          api.current.draw(last.current);
          D(true);
        } catch {
          fail("A WebGL 2 context could not be initialised.");
        }
      })
      .catch(() => fail("Scene assets could not load. Check the connection."));
    return () => {
      live = false;
      api.current?.dispose();
      api.current = undefined;
      D(false);
    };
  }, [two]);
  useEffect(() => {
    if (api.current && !paused)
      try {
        api.current.draw(model);
      } catch {
        R("The renderer stopped responding.");
      }
  }, [JSON.stringify(model), paused]);
  function choose(v: boolean) {
    R("");
    F(v);
    safeStorage.set("x1:scene:" + scope, v ? "2d" : "3d");
  }
  const byId = new Map(pins.map((p) => [p.id, p]));
  return (
    <div className="scene-unit">
      <div className="scene-tools">
        <button type="button" onClick={() => choose(!two)}>
          {reason ? "Retry 3D" : two ? "Use 3D" : "Use 2D"}
        </button>
        {!two && (
          <>
            <button onClick={() => A((angle + 0.3) % (Math.PI * 2))}>
              Rotate
            </button>
            <button onClick={() => Z(zoom === 1 ? 1.18 : 1)}>Zoom</button>
            <button aria-pressed={low} onClick={() => L(!low)}>
              Low power
            </button>
          </>
        )}
        <span role="status">
          {reason
            ? reason + " Progress retained in 2D."
            : two
              ? "2D view"
              : ready
                ? "3D ready"
                : "Opening 3D…"}
        </span>
      </div>
      <div
        className={"scene-map " + (two ? "flat" : "volume")}
        data-world={world}
        onDragOver={(e) => move && e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const r = e.currentTarget.getBoundingClientRect();
          if (!paused)
            move?.(
              ((e.clientX - r.left) * 100) / r.width,
              ((e.clientY - r.top) * 100) / r.height,
              e.dataTransfer.getData("text/plain"),
            );
        }}
      >
        <div ref={host} className="volume-host" />
        <svg
          className="vectors"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <marker
              id={uid}
              markerWidth="4"
              markerHeight="4"
              refX="3"
              refY="2"
              orient="auto"
            >
              <path fill="#ffd48b" d="M0 0L4 2L0 4Z" />
            </marker>
          </defs>
          {two && (
            <g fill="#0a203b" stroke="#76bfe6" strokeWidth=".15">
              {Array.from({ length: 18 }, (_, i) => (
                <path
                  key={i}
                  d={
                    "M" +
                    i * 6 +
                    " 35v-" +
                    (6 + ((i * 7 + world * 9 + 20) % 20)) +
                    "h4V35Z"
                  }
                />
              ))}
            </g>
          )}
          {edges.map(([a, b], i) => {
            const u = byId.get(a),
              v = byId.get(b);
            return u && v ? (
              <path
                key={i}
                strokeWidth=".6"
                stroke="#ffd48b"
                fill="none"
                markerMid={"url(#" + uid + ")"}
                d={
                  "M" +
                  u.x +
                  " " +
                  u.y +
                  " L" +
                  (u.x + v.x) / 2 +
                  " " +
                  (u.y + v.y) / 2 +
                  " L" +
                  v.x +
                  " " +
                  v.y
                }
              />
            ) : null;
          })}
        </svg>
        {pins.map((p, i) => (
          <button
            style={{ left: p.x + "%", top: p.y + "%" }}
            className={
              "pin " +
              (p.lit ? "lit " : "") +
              (p.id === active ? "selected" : "")
            }
            key={p.id}
            disabled={paused}
            aria-label={p.label}
            title={p.label}
            draggable={!!move}
            onDragStart={(e) => e.dataTransfer.setData("text/plain", p.id)}
            onClick={() => pick(p.id)}
          >
            <b>{p.kind === "player" ? "◆" : p.kind === "npc" ? "◉" : i + 1}</b>
            <span>{p.label}</span>
          </button>
        ))}
        {paused && <strong className="pause-mask">Paused</strong>}
      </div>
    </div>
  );
}
