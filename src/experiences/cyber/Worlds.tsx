import {
  lazy,
  Suspense,
  useState,
  useRef,
  useEffect,
  type ReactNode,
} from "react";
import { Link, useSearchParams } from "react-router-dom";
import { safeStorage } from "@/lib/storage";
import {
  worlds,
  titles,
  home,
  goals,
  guide,
  emblems,
  art,
  lesson,
  valid,
  run,
} from "./engine";
import "./worlds.css";
import { CITY_NODES } from "./city";
import { destinations as catalog, dailyEntry, missions } from "@/components/arcade/playverse";
import { playerProgress } from "@/components/arcade/progress";
const Scene = lazy(() => import("./Scene").catch(() => ({ default: Missing })));
function Missing({ fail }: { fail: () => void }) {
  useEffect(fail, []);
  return <></>;
}
const prefix = "x1:cyber-worlds:v1:";
const key = (g: number, l: number) => prefix + g + "-" + l;
function load(g: number, l: number) {
  try {
    const s = JSON.parse(safeStorage.get(key(g, l)) || "null");
    if (
      s &&
      Number.isInteger(s.seed) &&
      s.seed >= 0 &&
      s.seed < 100000 &&
      valid(g, l, s.moves, s.seed) &&
      Number.isSafeInteger(s.best) &&
      s.best >= 0
    )
      return s as { moves: number[]; best: number; seed: number };
  } catch {}
  return { moves: [] as number[], best: 0, seed: 0 };
}
const positions = [
  [17, 44],
  [46, 24],
  [82, 40],
  [76, 83],
  [21, 84],
];
const paths: string[] = [...missions];
const stages = ["Scout", "Pilot", "Expert"];
const symbols = ["☾", "◆", "♛", "❖", "★", "≈"];
export default function Worlds({ legacy }: { legacy: ReactNode }) {
  const [q, set] = useSearchParams();
  const filters = Object.fromEntries(
    [...q].filter(([name]) =>
      ["q", "genre", "players", "shelf"].includes(name),
    ),
  );
  const back = "/games?" + new URLSearchParams(filters) + "#arcade-catalogue";
  // Paint the keyboard and touch targets before loading the GPU renderer.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setReady(true));
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  const g = paths.indexOf(q.get("mission") || ""),
    map = g < 0;
  const [selected, select] = useState(0),
    [level, difficulty] = useState(0),
    [flat, mode] = useState(
      () =>
        q.get("view") === "lite" ||
        (!q.has("view") && safeStorage.get("x1-arcade-lite") === "1"),
    ),
    [failed, fail] = useState(false),
    [low, quality] = useState(false),
    [mute, sound] = useState(true);
  const audio = useRef<AudioContext | null>(null);
  const [paused, pause] = useState(false),
    [note, message] = useState(""),
    [storage, stored] = useState(true);
  const l = map ? level : Math.max(0, stages.indexOf(q.get("stage") || ""));
  const [records, update] = useState(() =>
    titles.map((_, i) => stages.map((_, j) => load(i, j))),
  );
  const slot = records[Math.max(0, g)][l];
  const state = run(Math.max(g, 0), l, slot.moves, slot.seed);
  const done = state.status !== "playing";
  const total = records.flat().filter((s) => s.best).length;
  const cells = map
    ? worlds.map((name, i) => ({ name, detail: "", on: i === selected }))
    : state.cells;
  const active = map ? selected : home[g];
  const flatView = flat || failed;
  const [focus, inspect] = useState(1);
  const cooperative = g === 0 && q.get("team") === "2";
  const [survey, toggleSurvey] = useState(g === 0 && q.has("view"));
  const reviewing = g === 0 && (cooperative || survey);
  const focused = state.cells[focus];
  const waiting = cooperative
    ? state.cells.findIndex((c) => c.detail === "isolated")
    : -1;
  const wrongRole = waiting >= 0 && focus !== waiting;
  const isolated = focused?.detail === "isolated";
  const [reveal, repeat] = useState(false);
  const entry = map ? undefined : catalog.find((c) => c.index === g);
  const [requested, requestReset] = useState(false);
  useEffect(() => {
    if (!entry) return;
    safeStorage.set("x1-arcade-started:" + entry.key, String(Date.now()));
    inspect(1);
    repeat(false);
    requestReset(false);
    function suspend() {
      if (document.hidden) pause(true);
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") pause(true);
    }
    document.addEventListener("visibilitychange", suspend);
    window.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("visibilitychange", suspend);
      window.removeEventListener("keydown", escape);
    };
  }, [entry, l]);
  const heading = useRef<HTMLElement>(null);
  const result = useRef<HTMLHeadingElement>(null);
  useEffect(
    () => () => {
      audio.current?.close();
    },
    [],
  );
  useEffect(() => {
    pause(false);
    message("");
    if (!map) {
      select(home[g]);
      difficulty(l);
      heading.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [g, l]);
  useEffect(() => {
    if (!map && done) result.current?.focus();
  }, [done, g, l]);
  function beep(won = false) {
    if (mute || !window.AudioContext) return;
    try {
      const ctx = (audio.current ??= new AudioContext());
      const o = ctx.createOscillator(),
        v = ctx.createGain();
      o.frequency.value = won ? 880 : 440;
      v.gain.value = 0.06;
      v.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.24);
      o.connect(v).connect(ctx.destination);
      o.start();
      o.stop(ctx.currentTime + 0.25);
    } catch {}
  }
  function commit(moves: number[], seed = slot.seed) {
    const next = run(g, l, moves, seed);
    repeat(false);
    requestReset(false);
    if (
      entry &&
      next.status !== "playing" &&
      moves.length > slot.moves.length
    ) {
      void playerProgress({
        game: entry.key,
        score: next.score,
        won: next.status === "won",
      }).catch(() => stored(false));
      if (next.status === "won" && entry.key === dailyEntry(new Date()).key)
        safeStorage.set("x1-arcade-daily", new Date().toDateString());
    }
    const data = { moves, seed, best: Math.max(slot.best, next.score) };
    update(
      records.map((row, i) =>
        i !== g ? row : row.map((s, j) => (j === l ? data : s)),
      ),
    );
    const raw = JSON.stringify(data);
    safeStorage.set(key(g, l), raw);
    stored(safeStorage.get(key(g, l)) === raw);
    message("");
    pause(false);
    beep(next.status === "won");
  }
  function play(i: number, confirm = false) {
    if (map) {
      select(i);
      beep();
      return;
    }
    if (done || paused || requested) return;
    if (cooperative && confirm && wrongRole) return;
    if (reviewing && !confirm) {
      inspect(i);
      return;
    }
    if (g === 5 && reveal) {
      message("Hide the reminder before continuing.");
      return;
    }
    if (g === 5 && !slot.moves.length && i !== 6) {
      message("Hide the pattern before entering symbols.");
      return;
    }
    commit([...slot.moves, i]);
  }
  function open(i: number, j: number) {
    set({
      ...filters,
      mission: paths[i],
      stage: stages[j],
      ...(cooperative && i === 0 ? { team: "2" } : {}),
      ...(q.has("view") ? { view: flat ? "lite" : "auto" } : {}),
    });
  }
  const list = home.flatMap((v, i) => (v === active ? [i] : []));
  return (
    <>
      <div className="xp-split cw">
        <div className="cw-bar">
          {!map && <Link to={back}>All games</Link>}
          {!map && <button onClick={() => set(filters)}>← World Tour</button>}
          <strong ref={heading} tabIndex={-1}>
            {map ? "✦ Cyber Worlds" : titles[g]}
          </strong>
          <span>{total} / 18 cleared</span>
          {!map && !done && (
            <button onClick={() => pause(!paused)}>
              {paused ? "Resume" : "Pause"}
            </button>
          )}
          {!failed && (
            <button onClick={() => mode(!flat)}>
              {flat ? "Use 3D" : "Use 2D"}
            </button>
          )}
          {!flatView && (
            <button onClick={() => quality(!low)}>
              {low ? "Full detail" : "Low power"}
            </button>
          )}
          <button aria-pressed={!mute} onClick={() => sound(!mute)}>
            Sound {mute ? "off" : "on"}
          </button>
        </div>
        <div className="cw-play">
          <div
            className={"cw-board " + (map ? "cw-map" : "cw-game")}
            style={
              map
                ? {}
                : {
                    backgroundImage:
                      "linear-gradient(#0e093cb5,#110a35d6),url(/art/cyber/game-" +
                      art[g] +
                      ".webp)",
                  }
            }
          >
            {ready && !flatView && (
              <Suspense fallback={<span className="cw-wait">Opening 3D…</span>}>
                <Scene
                  key={g}
                  game={g}
                  cells={cells}
                  links={map ? [] : state.links}
                  low={low}
                  paused={paused || (!map && done)}
                  last={
                    reviewing
                      ? focus
                      : (slot.moves[slot.moves.length - 1] ?? -1)
                  }
                  fail={(lost) => {
                    fail(true);
                    if (lost && !map) pause(true);
                  }}
                  pick={play}
                />
              </Suspense>
            )}
            {map ? (
              <>
                {worlds.map((name, i) => (
                  <button
                    key={name}
                    className="cw-pin"
                    aria-pressed={i === active}
                    style={{
                      left: positions[i][0] + "%",
                      top: positions[i][1] + "%",
                    }}
                    onClick={() => play(i)}
                  >
                    {name}
                    <small>
                      {i === active
                        ? "◆ Selected"
                        : records
                            .filter((_, j) => home[j] === i)
                            .flat()
                            .filter((s) => s.best).length + " cleared"}
                    </small>
                  </button>
                ))}
              </>
            ) : (
              <>
                {!flatView &&
                  cells.map((c, i) => (
                    <span
                      className="cw-id"
                      key={i}
                      aria-hidden
                      style={{
                        left: 50 + ((i % 3) - 1) * (g === 1 ? 25 : 27.5) + "%",
                        top:
                          50 +
                          (Math.floor(i / 3) - (cells.length / 3 - 1) / 2) *
                            (g === 1 ? 29 : 38) +
                          8 +
                          "%",
                      }}
                    >
                      {g === 5 ? symbols[i] : g === 3 ? c.name : i + 1}
                    </span>
                  ))}
                {flatView && (
                  <div className={"cw-flat"+(g===0?" city-plan":"")}>
                    {g===0&&<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                     {CITY_NODES.map((node,i)=>node.deps.map(dep=>{const j=CITY_NODES.findIndex(x=>x.id===dep);return <line key={i+dep} x1={16+j%3*34} y1={j<3?25:75} x2={16+i%3*34} y2={i<3?25:75} stroke="#68ebdb" strokeWidth=".7"/>}))}
                    </svg>}
                    {cells.map((c, i) => (
                      <button
                        key={i}
                        disabled={done || paused}
                        onClick={() => play(i)}
                        data-live={c.on}
                      >
                        {g === 5 ? symbols[i] : i + 1} · {c.name}
                        <small>{c.detail}</small>
                      </button>
                    ))}
                  </div>
                )}
                {paused && (
                  <div className="cw-pause">
                    <strong>Mission paused</strong>
                    <button onClick={() => pause(false)}>Continue play</button>
                  </div>
                )}
              </>
            )}
          </div>
          {failed && (
            <p role="status">
              3D unavailable. You can continue in 2D.{" "}
              <button
                onClick={() => {
                  mode(false);
                  fail(false);
                }}
              >
                Retry 3D
              </button>
            </p>
          )}
          {map ? (
            <div className="cw-links">
              <Link to={back}>All games</Link>
              <Link to="/arcade-trials">Arcade Trials</Link>
              <a href="#crests">Legacy Trials ↓</a>
            </div>
          ) : (
            <div className="cw-links">
              {requested ? (
                <>
                  <button onClick={() => commit([])}>Restart mission</button>
                  <button onClick={() => requestReset(false)}>Cancel</button>
                </>
              ) : (
                <button
                  onClick={() => {
                    if (!done && slot.moves.length) requestReset(true);
                    else commit([]);
                  }}
                >
                  Restart
                </button>
              )}
              {!done && (
                <button
                  disabled={requested || paused || !slot.moves.length}
                  onClick={() => commit(slot.moves.slice(0, -1))}
                >
                  Undo
                </button>
              )}
              <span>
                {storage ? "Local checkpoint" : "Session only"} · Best{" "}
                {slot.best}
              </span>
            </div>
          )}
        </div>
        <aside className="cw-side">
          {map ? (
            <>
              <div
                className="cw-banner"
                style={{
                  backgroundImage:
                    "linear-gradient(90deg,#130c30 15%,#130c3030),url(/art/cyber/game-" +
                    art[list[0]] +
                    ".webp)",
                }}
              >
                <small>DESTINATION 0{active + 1}</small>
                <h2>{worlds[active]}</h2>
              </div>
              <div className="cw-stages">
                {stages.map((s, j) => (
                  <button
                    key={s}
                    aria-pressed={level === j}
                    onClick={() => difficulty(j)}
                  >
                    {s}
                  </button>
                ))}
              </div>
              {list.map((i) => {
                const save = records[i][level];
                const finished =
                  save.moves.length > 0 &&
                  run(i, level, save.moves, save.seed).status !== "playing";
                return (
                  <section key={i}>
                    <h3>{titles[i]}</h3>
                    <p>{goals[i]}</p>
                    <small>
                      {save.best
                        ? "★ " + emblems[i] + " · " + save.best + " pts"
                        : save.moves.length
                          ? "Checkpoint · " + save.moves.length + " moves"
                          : "Stage " + (level + 1) + " of 3"}
                    </small>
                    <button className="cw-go" onClick={() => open(i, level)}>
                      {finished
                        ? "Review"
                        : save.moves.length
                          ? "Resume"
                          : "Play"}{" "}
                      {titles[i]} →
                    </button>
                  </section>
                );
              })}
              <details>
                <summary>Achievements · {total} / 18</summary>
                {records.map((r, i) => (
                  <p key={i}>
                    {emblems[i]} · {r.filter((s) => s.best).length}/3
                  </p>
                ))}
              </details>
            </>
          ) : (
            <>
              <small>
                {worlds[active]} · {stages[l]}
              </small>
              <h2 ref={result} tabIndex={-1} aria-live="polite">
                {done
                  ? state.status === "won"
                    ? "Mission clear"
                    : "Mission failed"
                  : state.meter}
              </h2>
              <progress
                max="1"
                value={state.progress}
                aria-label="Mission progress"
              />
              <p>{goals[g]}</p>
              {!paused && (
                <>
                  {!done && g === 0 && (
                    <div className="cw-inspection">
                      {!cooperative && (
                        <button
                          aria-pressed={survey}
                          onClick={() => toggleSurvey(!survey)}
                        >
                          {survey
                            ? "Use quick actions"
                            : "Inspect before acting"}
                        </button>
                      )}
                      {reviewing && (
                        <>
                          <h3>
                            {focused.name} · {focused.detail}
                          </h3>
                          <p>
                            Supplied by{" "}
                            {state.links
                              .filter(([, b]) => b === focus)
                              .map(([a]) => cells[a].name)
                              .join(", ") || "independent power"}
                          </p>
                          <p>
                            Direct dependants ·{" "}
                            {state.links
                              .filter(([a]) => a === focus)
                              .map(([, b]) => cells[b].name)
                              .join(", ") || "end service"}
                          </p>
                          <p>
                            {isolated
                              ? "Restore to reconnect. Upstream faults may still block service."
                              : focused.on
                                ? "Isolating a healthy asset interrupts service."
                                : "Isolate faults before restoring. Check upstream dependencies first."}
                          </p>
                          {cooperative && (
                            <strong>
                              {wrongRole
                                ? "P2 must restore " +
                                  state.cells[waiting].name +
                                  " first."
                                : isolated
                                  ? "Pass to P2 · continuity"
                                  : "P1 · operations"}
                            </strong>
                          )}
                          <button
                            className="cw-go"
                            disabled={requested || wrongRole}
                            onClick={() => play(focus, true)}
                          >
                            {isolated ? "Restore" : "Isolate"} · 1 action
                          </button>
                        </>
                      )}
                      <div className="cw-services">
                        {CITY_NODES.map((n, i) => (
                          <button
                            key={n.id}
                            aria-pressed={i === focus && reviewing}
                            onClick={() => {
                              toggleSurvey(true);
                              inspect(i);
                            }}
                          >
                            {cells[i].on ? "✓" : "!"} {n.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {!done && g === 5 && slot.moves.length > 0 && (
                    <div>
                      <button
                        onClick={() => {
                          repeat(!reveal);
                          message("");
                        }}
                      >
                        {reveal ? "Hide reminder" : "Study again"}
                      </button>
                      {reveal && <p>{run(g, l, [], slot.seed).info}</p>}
                    </div>
                  )}
                  <div className="cw-info" role="status">
                    {state.info}
                    <small>{note || state.feedback}</small>
                  </div>
                  {done ? (
                    <section>
                      <h3>
                        {state.score
                          ? "★ " + emblems[g] + " · " + state.score + " pts"
                          : "Review your route"}
                      </h3>
                      <p>{state.meter}</p>
                      <p>{lesson[g]}</p>
                      {state.score > 0 && l < 2 && (
                        <button
                          className="cw-go"
                          onClick={() => open(g, l + 1)}
                        >
                          Next stage →
                        </button>
                      )}
                      <button
                        onClick={() =>
                          commit([], g === 5 ? (slot.seed + 1) % 100000 : 0)
                        }
                      >
                        Replay
                      </button>
                    </section>
                  ) : (
                    <>
                      {!flatView && (
                        <div className="cw-controls">
                          {cells.map((c, i) => (
                            <button
                              key={i}
                              data-live={c.on}
                              onClick={() => play(i)}
                            >
                              {g === 5 ? symbols[i] : i + 1} · {c.name}
                              <small>{c.detail}</small>
                            </button>
                          ))}
                        </div>
                      )}
                      {state.extra && (
                        <button
                          className="cw-go"
                          onClick={() => play(cells.length)}
                        >
                          {state.extra}
                        </button>
                      )}
                    </>
                  )}
                  <details key={g} open={!slot.moves.length}>
                    <summary>How to play</summary>
                    <p>
                      {reviewing
                        ? "Choose a site to inspect dependencies. Operations isolates faults and continuity restores isolated sites. Both roles share the action budget."
                        : guide[g]}
                    </p>
                    <p>{lesson[g]}</p>
                    {g === 3 && (
                      <table className="cw-truth">
                        <caption>Gate outputs for each input pair</caption>
                        <thead>
                          <tr>
                            <th scope="col">Bits</th>
                            <th scope="col">XOR</th>
                            <th scope="col">{l ? "AND" : "OR"}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {[0, 1, 2, 3].map((pair) => {
                            const a = pair >> 1,
                              b = pair & 1;
                            const current = cells
                              .map((c) => Number(c.on))
                              .join("");
                            const label = "" + a + b;
                            return (
                              <tr
                                key={pair}
                                data-match={current.includes(label)}
                              >
                                <th scope="row">{label}</th>
                                <td>{a ^ b}</td>
                                <td>{l ? a & b : a | b}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    )}
                  </details>
                </>
              )}
            </>
          )}
        </aside>
      </div>
      {map && (
        <section id="crests">
          <h2>Legacy Trials</h2>
          {legacy}
        </section>
      )}
    </>
  );
}
