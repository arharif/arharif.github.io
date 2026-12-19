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
const paths = ["guardian", "architect", "courier", "logic", "rescue", "memory"];
const stages = ["Scout", "Pilot", "Expert"];
const symbols = ["☾", "◆", "♛", "❖", "★", "≈"];
export default function Worlds({ legacy }: { legacy: ReactNode }) {
  const [q, set] = useSearchParams();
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
    [flat, mode] = useState(false),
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
  function play(i: number) {
    if (map) {
      select(i);
      beep();
      return;
    }
    if (done || paused) return;
    if (g === 5 && !slot.moves.length && i !== 6) {
      message("Hide the pattern before entering symbols.");
      return;
    }
    commit([...slot.moves, i]);
  }
  function open(i: number, j: number) {
    set({ mission: paths[i], stage: stages[j] });
  }
  const list = home.flatMap((v, i) => (v === active ? [i] : []));
  return (
    <>
      <div className="xp-split cw">
        <div className="cw-bar">
          {!map && <button onClick={() => set({})}>← World Tour</button>}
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
                  last={slot.moves[slot.moves.length - 1] ?? -1}
                  fail={() => fail(true)}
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
                  <div className="cw-flat">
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
            <p role="status">3D unavailable. You can continue in 2D.</p>
          )}
          {map ? (
            <div className="cw-links">
              <Link to="/games#arcade-catalogue">Legacy Collection</Link>
              <Link to="/arcade-trials">Arcade Trials</Link>
              <a href="#crests">Legacy Trials ↓</a>
            </div>
          ) : (
            <div className="cw-links">
              <button onClick={() => commit([])}>Restart</button>
              {!done && (
                <button
                  disabled={paused || !slot.moves.length}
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
                    <p>{guide[g]}</p>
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
