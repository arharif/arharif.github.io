import { lazy, Suspense, useLayoutEffect, useRef, useState } from "react";
import { Box, Map as MapIcon, RotateCw, Pause, Play, Network, ZoomIn, ZoomOut } from "lucide-react";
import { Link } from "react-router-dom";
import { topology, colours, type NetworkState } from "./topology";
import { industries } from "@/experiences/industry";
import { artwork, assessment } from "./Desk";

const Three = lazy(() => import("./ThreeInfrastructure").catch(() => ({ default: Unavailable })));
function Unavailable({ onFail }: { onFail: () => void }) {
  useLayoutEffect(onFail, []);
  return <></>;
}

const wide = [
  [12.5, 30],
  [37.5, 30],
  [62.5, 30],
  [87.5, 30],
  [67, 78],
  [31, 78],
];
const narrow = [
  [25, 19],
  [75, 19],
  [75, 52],
  [25, 52],
  [25, 85],
  [75, 85],
];
export default function MapView({
  state,
  select,
  selected,
}: {
  state: NetworkState;
  select: (id: number) => void;
  selected: number;
}) {
  const [flat, toggle] = useState(false),
    [failed, fail] = useState(false),
    [compact, resize] = useState(false),
    [angle, rotate] = useState(-0.56),
    [paused, pause] = useState(false);
  const [zoom, magnify] = useState(false),
    [visible, watch] = useState(false),
    [started, start] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => resize(entry.contentRect.width < 605));
    observer.observe(host.current!);
    // The decision panel precedes the scene on small screens. Do not fetch
    // Three.js or allocate a GPU context until the map is actually in view.
    const observer2 = new IntersectionObserver(([entry]) => {
      watch(entry.isIntersecting);
      if (entry.isIntersecting) start(true);
    });
    observer2.observe(host.current!.querySelector(".hx-stage")!);
    return () => {
      observer.disconnect();
      observer2.disconnect();
    };
  }, []);
  const graph = topology(state),
    active = graph.nodes[selected],
    points = compact ? narrow : wide;
  const isFlat = flat || failed;
  const sector = state.sector,
    model = industries[sector];
  return (
    <section ref={host} className="hx-map hx-box" aria-label="Interactive service dependencies">
      <div className="hx-toolbar">
        <h2>
          <Network />
          Service map
        </h2>
        <div className="hx-actions">
          {!isFlat && (
            <button
              onClick={() => magnify(!zoom)}
              aria-pressed={zoom}
              aria-label={zoom ? "Show full network" : "Inspect 3D model"}
              title={zoom ? "Show full network" : "Inspect 3D model"}
            >
              {zoom ? <ZoomOut /> : <ZoomIn />}
            </button>
          )}
          {!isFlat && (
            <button
              onClick={() => rotate(angle + Math.PI / 2)}
              aria-label="Rotate buildings"
              title="Rotate buildings"
            >
              <RotateCw />
            </button>
          )}
          <button
            className="hx-motion"
            onClick={() => pause(!paused)}
            aria-label={paused ? "Play flow" : "Pause flow"}
            title={paused ? "Play flow" : "Pause flow"}
          >
            {paused ? <Play /> : <Pause />}
          </button>
          {!failed && (
            <button
              onClick={() => {
                magnify(false);
                toggle(!flat);
              }}
            >
              {isFlat ? <Box /> : <MapIcon />}
              {isFlat ? "3D view" : "2D view"}
            </button>
          )}
        </div>
      </div>
      {failed && <p role="status">3D unavailable. All components and decisions are available in 2D.</p>}
      <div
        className="hx-stage"
        data-small={compact}
        data-paused={paused || !visible}
        data-inspect={!isFlat && zoom}
      >
        <svg className="hx-flow" viewBox="0 0 1000 500" preserveAspectRatio="none" aria-hidden>
          {graph.links.map(([i, j], k) => {
            const [x, y] = points[i],
              [u, v] = points[j];
            const bend = ((k % 3) - 1) * 65;
            const d =
              y === v
                ? `M${x * 10} ${y * 5}H${u * 10}`
                : k < 3
                  ? `M${x * 10} ${y * 5}V${v * 5}`
                  : `M${x * 10} ${y * 5}C${x * 10 + bend} ${v * 5},${u * 10 + bend} ${y * 5},${u * 10} ${v * 5}`;
            const node = graph.nodes[j],
              inactive = k >= 3 && !state.alternate;
            const stroke = inactive ? "#8aa2b8" : colours[k >= 3 ? "Online" : node.status];
            return (
              <g key={k} opacity={inactive ? 0.55 : 1} stroke={stroke} fill="none">
                <path d={d} strokeWidth="4" strokeDasharray={inactive ? "7 6" : undefined} />
                {!inactive && node.load > 0 && (
                  <path
                    className="hx-current"
                    d={d}
                    stroke="#fff"
                    strokeWidth="4"
                    strokeDasharray="15 80"
                    style={{ animationDuration: (node.load > 0 ? 1.9 - node.load / 100 : 3) + "s" }}
                  />
                )}
              </g>
            );
          })}
        </svg>
        {points.map(([x, y], i) => (
          <span
            className="hx-glow"
            key={i}
            style={{
              left: x + "%",
              top: y + "%",
              color: colours[graph.nodes[i].status],
              opacity: selected === i ? 0.78 : 0.28,
            }}
          />
        ))}
        {started && !isFlat && (
          <Suspense
            fallback={
              <span className="hx-loading" role="status">
                Building 3D scene…
              </span>
            }
          >
            <Three
              zoom={zoom}
              graph={graph}
              points={points}
              angle={angle}
              selected={selected}
              onSelect={select}
              onFail={() => fail(true)}
            />
          </Suspense>
        )}
        {zoom && !isFlat ? (
          <div className="hx-inspect">
            <button aria-label="Previous component" onClick={() => select((selected + 5) % 6)}>
              ←
            </button>
            <span>
              {active.label} · {active.status}
            </span>
            <button aria-label="Next component" onClick={() => select((selected + 1) % 6)}>
              →
            </button>
          </div>
        ) : (
          graph.nodes.map((n, i) => (
            <button
              key={i}
              className="hx-node"
              aria-pressed={i === selected}
              style={{
                left: points[i][0] + "%",
                top: points[i][1] + (compact ? 4 : 6) + "%",
                borderColor: i === selected ? colours[n.status] : undefined,
              }}
              onClick={() => select(i)}
            >
              {isFlat && (
                <img
                  width="320"
                  height="320"
                  src={sector && i === 0 ? artwork(sector, true) : artwork(i)}
                  alt=""
                />
              )}
              <b>{n.label}</b>
              <span style={{ color: colours[n.status] }}>● {n.status}</span>
            </button>
          ))
        )}
      </div>
      <div className="hx-detail" aria-live="polite">
        <strong>{active.label}</strong> · {active.role} · {active.load}% flow (
        {Number(((active.load * model.rate * (state.demand ?? 100)) / 10000).toFixed(2))} {model.unit}/min)
        <div>
          From {active.inputs.join(", ") || "service entry"} → {active.outputs.join(", ") || "completion"}
        </div>
        <details>
          <summary>{active.id} · Safeguards and evidence</summary>
          <p>
            Solid lines trace active dependencies. Dashed lines show standby paths. Rates use nominal demand
            and the simulated service state. Reserve links describe potential routes.
          </p>
          <p>
            Candidate controls · {active.control[1]}{" "}
            <Link to={assessment("nist-csf-2", active.control[0])}>{active.control[0]}</Link> /{" "}
            <Link to={assessment("nist-800-53", active.control[2])}>{active.control[2]}</Link>
          </p>
          <Link to={"/evidence-passport?category=" + [1, 0, 1, 3, 1, 3][selected]}>Inspect evidence →</Link>
        </details>
      </div>
    </section>
  );
}
