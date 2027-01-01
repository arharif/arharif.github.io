import RelayBoard from "./RelayBoard";
import { GAME_CINEMATIC_MS } from "../lib/cinema";
import { useState, useEffect, useRef, useLayoutEffect } from "react";
import { Link } from "react-router-dom";
import {
  stories,
  worlds,
  badges,
  checkpoint,
  initial,
  act,
  score,
} from "./campaign";
import { useCheckpoint } from "./local";
import Scene from "./Scene";
import { save } from "../lib/saveJson";
import "./guardian.css";
const map = [
  [16, 40],
  [50, 25],
  [84, 38],
  [63, 77],
  [24, 76],
];
const intro = [
  "A message crosses five worlds. Every relay changes one detail.",
  "Meet the witnesses. Visit both sites and compare their records.",
  "What can the evidence establish? Where do you still need a human decision?",
  "Protect the residents and carry the lesson to the next world.",
];
const movement: Record<string, number[]> = {
  arrowup: [0, -8],
  w: [0, -8],
  arrowdown: [0, 8],
  s: [0, 8],
  arrowleft: [-8, 0],
  a: [-8, 0],
  arrowright: [8, 0],
  d: [8, 0],
};
export default function Guardian() {
  const [g, set, error] = useCheckpoint("x1:guardian:v1", checkpoint, initial);
  const i = g.index,
    r = stories[i],
    w = Math.floor(i / 4),
    next = g.wins.findIndex((v) => !v),
    completed = score(g) / 100;
  const trails = g.trails ?? Array.from({ length: 20 }, () => [] as number[]);
  const deliveries = g.deliveries ?? Array<boolean>(20).fill(false);
  const [region, select] = useState(w),
    [paused, pause] = useState(false),
    [feedback, tell] = useState(""),
    [film, play] = useState(-1);
  const [x, y] = g.position;
  const slots = [
    [18, 54],
    [50, 24],
    [82, 54],
  ];
  const sites = [0, 1, 2].map((j) => ({
    id: String(j),
    x: slots[(j + i) % 3][0],
    y: slots[(j + i) % 3][1],
    label: r[1 + j * 2],
    kind: j ? "site" : "npc",
    lit: g.clues.includes(j),
  }));
  const near = sites.find((t) => Math.hypot(t.x - x, t.y - y) < 12);
  function visit(j: number) {
    if (paused || !sites[j]) return;
    const t = sites[j];
    set({
      ...g,
      position: [t.x, t.y + 9],
      clues: g.clues.includes(j) ? g.clues : [...g.clues, j],
    });
    tell(r[j * 2 + 2]);
  }
  useEffect(() => {
    const hidden = () => {
      if (document.hidden && g.playing) pause(true);
    };
    function key(e: KeyboardEvent) {
      if (
        !g.playing ||
        paused ||
        e.metaKey ||
        e.altKey ||
        e.ctrlKey ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement
      )
        return;
      const delta = movement[e.key.toLowerCase()];
      if (delta) {
        e.preventDefault();
        set({
          ...g,
          position: [
            Math.min(87, Math.max(13, x + delta[0])),
            Math.min(89, Math.max(18, y + delta[1])),
          ],
        });
      }
      if (e.key.toLowerCase() === "e" && near) visit(+near.id);
    }
    document.addEventListener("visibilitychange", hidden);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("keydown", key);
      document.removeEventListener("visibilitychange", hidden);
    };
  });
  const watch = useRef<HTMLButtonElement>(null);
  const skip = useRef<HTMLButtonElement>(null);
  const playing = film >= 0;
  useLayoutEffect(() => {
    if (!playing) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const trigger = watch.current;
    const stop = () => play(-1);
    const hidden = () => { if (document.hidden) stop(); };
    const cancel = (e: KeyboardEvent) => { if (e.key === "Escape") stop(); };
    skip.current?.focus({preventScroll:true});
    // Schedule against one start so late renders cannot extend the final frame.
    const timers = intro.map((_, i) => window.setTimeout(
      () => play(i + 1 === intro.length ? -1 : i + 1),
      GAME_CINEMATIC_MS * (i + 1) / intro.length,
    ));
    motion.addEventListener("change", stop);
    document.addEventListener("visibilitychange", hidden);
    document.addEventListener("keydown", cancel);
    return () => {
      timers.forEach(t => window.clearTimeout(t));
      motion.removeEventListener("change", stop);
      document.removeEventListener("visibilitychange", hidden);
      document.removeEventListener("keydown", cancel);
      trigger?.focus({preventScroll:true});
    };
  }, [playing]);
  function start(n: number, restart = false) {
    if (n < 0 || n >= 20 || n > completed) return;
    if (n !== i || restart)
      set({
        ...initial,
        playing: true,
        index: n,
        level: g.level,
        wins: g.wins,
        trails,
        deliveries,
        log: g.log,
      });
    else set({ ...g, playing: true });
    pause(false);
    tell("");
    select(Math.floor(n / 4));
    play(-1);
  }
  const pick = (v: string) => {
    const correct = v === r[7 + 2 * g.stage] || (g.stage === 2 && v === r[11]);
    set(act(g, correct, v));
    tell(
      correct
        ? [
            "Evidence linked. Decide how to protect the service.",
            r[11],
            "Lesson recorded.",
          ][g.stage]
        : "Try again. " + (g.stage === 0 ? r[6] : g.stage === 1 ? r[4] : r[11]),
    );
  };
  const answers =
    g.stage === 0
      ? r.slice(7, 9)
      : g.stage === 1
        ? r.slice(9, 11)
        : [r[11], stories[(i + 1) % 20][11]];
  if ((i + g.stage) % 2) answers.reverse();
  return (
    <div className="guardian">
      <header>
        <Link to="/games/">← X1 Arcade</Link>
        <b>
          {completed} / 20 missions · {score(g)} XP
        </b>
        <label>
          Difficulty{" "}
          <select
            value={g.level}
            onChange={(e) => set({ ...g, level: +e.target.value })}
          >
            {["Guided", "Explorer", "Expert"].map((l, n) => (
              <option key={l} value={n}>
                {l}
              </option>
            ))}
          </select>
        </label>
      </header>
      {error && <p role="alert">{error}</p>}
      {!g.playing ? (
        <>
          <h1>
            {completed === 20
              ? "Guardian of five worlds"
              : "Become an AI Guardian"}
          </h1>
          <div className="tour-columns">
            <Scene
              world={5}
              pins={worlds.map((label, n) => ({
                label,
                id: String(n),
                x: map[n][0],
                y: map[n][1],
                lit: g.wins[n * 4 + 3],
              }))}
              active={String(region)}
              edges={["0", "1", "2", "3"].map((v, j) => [v, String(j + 1)])}
              pick={(v) => select(+v)}
            />
            <aside>
              <small>WORLD {region + 1} / 5</small>
              <h2>{worlds[region]}</h2>
              <progress
                max={20}
                value={completed}
                aria-label="Adventure progress"
              />
              <ol>
                {stories.slice(region * 4, region * 4 + 4).map(([name], j) => {
                  const n = region * 4 + j;
                  return (
                    <li key={name}>
                      <button
                        disabled={n > completed}
                        onClick={() => start(n, g.wins[n])}
                      >
                        {g.wins[n]
                          ? "✓ Replay"
                          : n === completed
                            ? "Available"
                            : "Locked"}{" "}
                        · {name}
                      </button>
                    </li>
                  );
                })}
              </ol>
              <p>
                {next === -1
                  ? "All mission badges earned. Revisit any mission."
                  : "Next · " + stories[next][0]}
              </p>
              <button
                className="tour-action"
                onClick={() => start(next < 0 ? 0 : next, next < 0)}
              >
                {next === -1
                  ? "Replay adventure"
                  : !completed && !g.clues.length
                    ? "Start adventure"
                    : "Continue adventure"}
              </button>
              <button ref={watch} onClick={() => {
                if (!playing && !matchMedia("(prefers-reduced-motion: reduce)").matches) play(0);
              }}>Watch introduction · {GAME_CINEMATIC_MS / 1000} s</button>
              <details className="tour-transcript"><summary>Read introduction</summary>{intro.map(line => <p key={line}>{line}</p>)}</details>
            </aside>
          </div>
          {film >= 0 && (
            <section className="tour-film">
              <p aria-live="polite">{intro[film]}</p>
              <button ref={skip} onClick={() => play(-1)}>Skip introduction</button>
            </section>
          )}
          <div className="tour-badges">
            {badges.map((b, j) => (
              <span key={b}>
                {g.wins[j * 4 + 3] ? "★" : "◇"} {b}
              </span>
            ))}
          </div>
          <p>
            Courier badges · {deliveries.filter(Boolean).length} / 20. Each
            mission has a bonus route below its evidence.
          </p>
          <div className="tour-badges">
            <Link to="?legacy=1">Legacy challenges · Cyber Worlds</Link>
            <button onClick={() => save("guardian-log", g)}>
              Download adventure log
            </button>
            <button
              onClick={() =>
                confirm(
                  "Clear this adventure and all its badges? Legacy challenges stay intact.",
                ) && set(initial)
              }
            >
              Clear adventure
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="tour-badges">
            <button
              onClick={() => {
                select(w);
                set({ ...g, playing: false });
              }}
            >
              ← World map
            </button>
            <b>
              {worlds[w]} · Mission {i + 1}
            </b>
            <button onClick={() => pause(!paused)}>
              {paused ? "Resume" : "Pause"}
            </button>
            <button
              onClick={() =>
                confirm(
                  "Restart this investigation? Completed rewards stay intact.",
                ) && start(i, true)
              }
            >
              Restart mission
            </button>
          </div>
          <h1>{r[0]}</h1>
          <div className="tour-columns">
            <div>
              <Scene
                world={w}
                pins={[
                  ...sites,
                  { id: "hero", kind: "player", x, y, label: "You", lit: true },
                ]}
                edges={sites.map((site) => ["hero", site.id])}
                pick={(v) =>
                  v !== "hero" ? visit(+v) : near && visit(+near.id)
                }
                paused={paused}
              />
              <p>
                Tap a landmark to travel and inspect. Use arrows or WASD to
                move, then E to interact.
              </p>
              {!paused && g.clues.length<3 && <section>
                <strong>Step 1 · Inspect three clues</strong>
                <p>Choose a location below to move there and read its record. Then use the evidence to decide what happened, protect the service and explain your choice. You can retry without losing clues.</p>
                <div className="tour-badges">{sites.map((t,j)=><button key={j} onClick={()=>visit(j)}>{t.lit?"✓ Read again":"Inspect clue "+(j+1)} · {t.label}</button>)}</div>
              </section>}
              {near && !paused && (
                <button onClick={() => visit(+near.id)}>
                  Inspect {near.label}
                </button>
              )}
              <details open={g.level < 2}>
                <summary>Evidence · {g.clues.length}/3</summary>
                {g.clues.map((j) => (
                  <p key={j}>
                    <strong>{r[1 + 2 * j]}</strong> · {r[2 + 2 * j]}
                  </p>
                ))}
              </details>
              {!paused && (
                <RelayBoard
                  key={i}
                  i={i}
                  trail={trails[i]}
                  level={g.level}
                  earned={deliveries[i]}
                  move={(v, finish) => {
                    set({
                      ...g,
                      trails: trails.map((old, j) => (i === j ? v : old)),
                      deliveries: deliveries.map(
                        (won, j) => won || (i === j && finish),
                      ),
                    });
                  }}
                />
              )}
            </div>
            <aside>
              <small>
                {["INVESTIGATE", "PROTECT", "REFLECT", "COMPLETE"][g.stage]}
              </small>
              <h2>{r[1]}</h2>
              <p>{r[2]}</p>
              {!paused && (
                <>
                  {g.clues.length < 3 ? (
                    <p>
                      {g.level === 0
                        ? "Visit " +
                          sites.find((v) => !v.lit)?.label +
                          " to collect the next clue."
                        : "Find the witness and both records."}
                    </p>
                  ) : g.stage < 3 ? (
                    <>
                      <h3>
                        {
                          [
                            "Which inference fits both records?",
                            "What do you do?",
                            "Which lesson explains your decision?",
                          ][g.stage]
                        }
                      </h3>
                      {answers.map((v) => (
                        <button
                          key={v}
                          className="verdict"
                          onClick={() => pick(v)}
                        >
                          {v}
                        </button>
                      ))}
                    </>
                  ) : (
                    <>
                      <h3>Mission complete · 100 XP</h3>
                      <p>{r[11]}</p>
                      <p>
                        Evidence 35 · reasoning 35 · protection 20 · reflection
                        10. Replays keep one reward.
                      </p>
                      {i % 4 === 3 && <p>★ {badges[w]}</p>}
                      <button
                        className="tour-action"
                        onClick={() =>
                          i < 19
                            ? start(i + 1, true)
                            : set({ ...g, playing: false })
                        }
                      >
                        {i === 19 ? "View achievements" : "Next mission"}
                      </button>
                    </>
                  )}
                  <p role="status">{feedback}</p>
                </>
              )}
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
