import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { z } from "zod";
import { trials, rules, rotate, flip, initial, powered, cityStatus, cities, services } from "./puzzles";
import { useLocal } from "./storage";
import { useFinish } from "./Progress";
import { Picker, indexOf } from "./ui";
export const wins = z.array(z.number().int().min(0).max(3)).length(4);
export default function Trials() {
  const [params, set] = useSearchParams(),
    id = indexOf(params.get("id"), 4);
  const progress = useLocal("trials", wins, [0, 0, 0, 0]);
  const stage = Math.min(indexOf(params.get("stage"), 3), progress.value[id]);
  const [sound, toggle] = useState(false);
  function go(i: number, s: number) {
    const p = new URLSearchParams(params);
    p.set("id", String(i));
    p.set("stage", String(s));
    set(p);
  }
  return (
    <>
      <Picker label="Trial" value={id} set={(i) => go(i, 0)} items={trials} />
      <div className="xp-row">
        {["Initiate", "Specialist", "Expert"].map((s, i) => (
          <button
            key={s}
            disabled={i > progress.value[id]}
            aria-pressed={i === stage}
            onClick={() => go(id, i)}
          >
            {s}
            {i < progress.value[id] ? " ✓" : i > progress.value[id] ? " · Locked" : ""}
          </button>
        ))}
      </div>
      <Round
        key={id + "-" + stage}
        id={id}
        stage={stage}
        sound={sound}
        toggle={toggle}
        message={progress.message}
        win={() => progress.save(progress.value.map((v, i) => (i === id ? Math.max(v, stage + 1) : v)))}
        advance={() => go(id, stage + 1)}
      />
      <Link className="xp-link" to="/world-tour">
        World Tour · {progress.value.reduce((a, b) => a + b, 0)} of 12 stages cleared →
      </Link>
    </>
  );
}
function Round({
  id,
  stage,
  sound,
  toggle,
  win,
  message,
  advance,
}: {
  id: number;
  stage: number;
  sound: boolean;
  toggle: (value: boolean) => void;
  win: () => void;
  message: string;
  advance: () => void;
}) {
  const n = stage + 3;
  const fresh = () => initial(id, stage, Math.floor(Math.random() * 4294967296));
  const [board, set] = useState(fresh),
    [paused, pause] = useState(false),
    [done, end] = useState(false),
    [moves, count] = useState(0);
  const [next, seek] = useState(0),
    [feedback, note] = useState("");
  const { finish, notice } = useFinish("Play", id);
  const audio = useRef<AudioContext>();
  useEffect(
    () => () => {
      void audio.current?.close();
    },
    [],
  );
  function beep(high: boolean) {
    if (!sound || !window.AudioContext) return;
    try {
      const ctx = (audio.current ??= new AudioContext());
      void ctx.resume().catch(() => {});
      const tone = ctx.createOscillator(),
        gain = ctx.createGain();
      tone.frequency.value = high ? 880 : 330;
      gain.gain.value = 0.05;
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.18);
      tone.connect(gain).connect(ctx.destination);
      tone.start();
      tone.stop(ctx.currentTime + 0.2);
    } catch {
      note("Audio is unavailable. Play can continue.");
    }
  }
  function update(b: number[], success: boolean) {
    set(b);
    count((m) => m + 1);
    beep(success);
    if (success) {
      end(true);
      finish();
      win();
    }
  }
  const live = id === 0 ? powered(board, n) : new Set<number>();
  const city = cities[stage],
    status = cityStatus(board, stage);
  const length = 4 + 2 * stage;
  function tap(i: number) {
    if (id === 0) {
      const b = board.map((v, j) => (i === j ? rotate(v) : v));
      update(b, powered(b, n).size === b.length);
    }
    if (id === 1) {
      const b = flip(board, i, n);
      update(b, b.every(Boolean));
    }
    if (id === 3 && next) {
      const ok = board[i] === next;
      note(ok ? "" : "Sequence interrupted. Study again.");
      seek(ok ? next + 1 : 0);
      update(board, ok && next === length);
    }
  }
  const prompt =
    id === 0
      ? live.size + " of " + board.length + " powered"
      : id === 1
        ? board.filter(Boolean).length + " of " + board.length + " lit"
        : id === 2
          ? status.left + " crews left · " + status.score + " of " + city.goal + " points"
          : next
            ? "Find " + next + " of " + length
            : "Study the pattern";
  return (
    <div className="xp-split xp-round">
      <section>
        <div className="xp-label">
          Trial 0{id + 1} · Stage 0{stage + 1}
        </div>
        <h2>{trials[id]}</h2>
        <p>{rules[id]}</p>
        <p>Tap a control or use Tab and Enter. No time limit.</p>
        <div className="xp-row">
          <button disabled={done} onClick={() => pause(!paused)}>
            {paused ? "Resume" : "Pause"}
          </button>
          <button
            onClick={() => {
              set(fresh());
              pause(false);
              seek(0);
              end(false);
              count(0);
              note("");
            }}
          >
            Restart
          </button>
          {typeof window.AudioContext === "function" && (
            <button aria-pressed={sound} onClick={() => toggle(!sound)}>
              {sound ? "Mute" : "Enable sound"}
            </button>
          )}
        </div>
        <p role="status">
          {paused
            ? "Paused"
            : done
              ? "Stage complete · " + trials[id] + " " + ["Bronze", "Silver", "Gold"][stage] + " earned"
              : prompt}{" "}
          · {moves} moves
        </p>
        {feedback && <p role="status">{feedback}</p>}
        {done && (
          <>
            <p>{message}</p>
            {notice}
            {stage < 2 && <button onClick={advance}>Next stage →</button>}
          </>
        )}
      </section>
      <div className="xp-panel">
        {paused ? (
          <h3>Paused</h3>
        ) : id === 2 ? (
          services.map((s, i) => {
            function adjust(delta: number) {
              const b = board.map((v, j) => (i === j ? v + delta : v));
              update(b, cityStatus(b, stage).score >= city.goal);
            }
            return (
              <div className="xp-crew" key={s}>
                <div>
                  <strong>
                    {s} · {board[i]}/{city.cost[i]}
                  </strong>
                  <br />
                  {city.points[i]} pts ·{" "}
                  {status.on[i]
                    ? "Online"
                    : board[i] === city.cost[i]
                      ? "Needs " + services[i - 2]
                      : "Waiting"}
                </div>
                <button
                  disabled={done || board[i] === 0}
                  aria-label={"Withdraw from " + s}
                  onClick={() => adjust(-1)}
                >
                  −
                </button>
                <button
                  disabled={done || !status.left || board[i] === city.cost[i]}
                  aria-label={"Assign to " + s}
                  onClick={() => adjust(1)}
                >
                  +
                </button>
              </div>
            );
          })
        ) : (
          <>
            {id === 3 && !next && (
              <button
                onClick={() => {
                  note("");
                  seek(1);
                }}
              >
                Hide pattern and begin
              </button>
            )}
            <div className={"xp-board xp-size" + n}>
              {board.map((v, i) => {
                const on = id === 0 ? live.has(i) : id === 1 ? !!v : !next || done ? !!v : v > 0 && v < next;
                const directions = ["north", "east", "south", "west"]
                  .filter((_, d) => v & (1 << d))
                  .join(" ");
                const label =
                  id === 0
                    ? (i === 0 ? "Source " : "Relay ") + directions + (on ? " powered" : " disconnected")
                    : id === 1
                      ? on
                        ? "Lit"
                        : "Off"
                      : on
                        ? String(v)
                        : "Hidden";
                return (
                  <button
                    key={i}
                    disabled={done || (id === 3 && next === 0)}
                    aria-label={"Row " + (Math.floor(i / n) + 1) + " column " + ((i % n) + 1) + " " + label}
                    data-on={on}
                    onClick={() => tap(i)}
                  >
                    {id === 0 ? (
                      <svg viewBox="0 0 60 60" aria-hidden="true">
                        {["M30 30V0", "M30 30H60", "M30 30V60", "M30 30H0"].map(
                          (d, k) =>
                            (v & (1 << k)) !== 0 && (
                              <path key={d} d={d} stroke="currentColor" strokeWidth="6" />
                            ),
                        )}
                        <circle cx="30" cy="30" r={i ? 7 : 12} fill="currentColor" />
                        {on && <circle cx="30" cy="30" r="3" fill="#152044" />}
                      </svg>
                    ) : id === 1 ? (
                      on ? (
                        "◆"
                      ) : (
                        "◇"
                      )
                    ) : on ? (
                      v
                    ) : (
                      "·"
                    )}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
