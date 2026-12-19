import { defaultQuality, graphicsContext } from "./graphics";
import type { Quality } from "./graphics";
import { QuietMaze } from './QuietMaze';
import { useEffect, useRef, useState, type PointerEvent } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { Campaign } from "../odyssey";
import type { ArcadeGame, ArcadeId } from "./catalogue";
import type { Direction, Frame, Input, Key, RoundEnd, Setup } from "./world";
import { safeStorage } from "@/lib/storage";

const engines = {
  drive: () => import("./drive").then((engine) => engine.setupDrive),
  ride: () => import("./ride").then((engine) => engine.setupRide),
  field: () => import("./field").then((engine) => engine.setupField),
  platform: () => import("./platform").then((engine) => engine.setupPlatform),
  court: () => import("./court").then((engine) => engine.setupCourt),
  world: () => import("./explore").then((engine) => engine.setupExplore),
  flight: () => import("./flight").then((engine) => engine.setupFlight),
  "casino-hall": () =>
    import("./casinoHall").then((engine) => engine.setupCasinoHall),
  "moroccan-cards": () =>
    import("./moroccanCards").then((engine) => engine.setupMoroccanCards),
  blackjack: () =>
    import("./blackjack").then((engine) => engine.setupBlackjack),
  poker: () => import("./poker").then((engine) => engine.setupPoker),
  roulette: () => import("./roulette").then((engine) => engine.setupRoulette),
  reels: () => import("./reels").then((engine) => engine.setupReels),
  billiards: () =>
    import("./billiards").then((engine) => engine.setupBilliards),
  "air-hockey": () =>
    import("./airHockey").then((engine) => engine.setupAirHockey),
  "crazy-golf": () =>
    import("./crazyGolf").then((engine) => engine.setupCrazyGolf),
  "monster-trucks": () =>
    import("./monsterTrucks").then((engine) => engine.setupMonsterTrucks),
  kitchen: () => import("./kitchen").then((engine) => engine.setupKitchen),
  scrap: () => import("./scrap").then((engine) => engine.setupScrap),
  lockdown: () => import("./lockdown").then((engine) => engine.setupLockdown),
  "dead-air": () => import("./deadAir").then((engine) => engine.setupDeadAir),
  clockwork: () => import("./clockwork").then((engine) => engine.setupClockwork),
};
function setup(game: ArcadeGame, level: number): Promise<Setup> {
  if (game.key === "x1-super-adventure" && level >= 3)
    return import("./celestial").then((engine) => engine.celestial);
  if (game.key === "x1-chess")
    return import("./chess").then((engine) => engine.setupChess);
  if (game.family === "tables")
    return import("./puzzles").then((engine) => engine.setupPuzzles);
  return engines[game.family]();
}

const bindings: Record<string, Key> = {
  ArrowUp: "up",
  KeyW: "up",
  ArrowDown: "down",
  KeyS: "down",
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
  Space: "action",
  ShiftLeft: "special",
  ShiftRight: "special",
};
const arrows: [Direction, typeof ArrowUp, string][] = [
  ["up", ArrowUp, "Up"],
  ["left", ArrowLeft, "Left"],
  ["down", ArrowDown, "Down"],
  ["right", ArrowRight, "Right"],
];
const lateralControls = new Set([
  "moroccan-cards",
  "blackjack",
  "poker",
  "billiards",
  "crazy-golf",
  "clockwork",
]);
const settingsKey = "x1-arcade-video";
const soundKey = "x1-arcade-sound";
const currentQuality = () => defaultQuality(safeStorage.get(settingsKey));
function playTone(
  state: AudioContext,
  sound: "hit" | "collect" | "win" | "miss",
  family: ArcadeGame["family"],
) {
  if (state.state !== "running") return;
  const source = state.createOscillator(),
    volume = state.createGain();
  const tones = {
    hit: [240, 170],
    collect: [485, 750],
    win: [540, 810],
    miss: [155, 107],
  };
  const [from, to] = tones[sound];
  const mechanical = family === "drive" || family === "ride" || family === "monster-trucks";
  const electronic = family === "flight" || family === "world" || family === "reels";
  const tuning = mechanical ? 0.68 : electronic ? 1.2 : 1;
  source.type = sound === "hit" || electronic ? "triangle" : "sine";
  const at = state.currentTime;
  source.frequency.setValueAtTime(from * tuning, at);
  source.frequency.exponentialRampToValueAtTime(to * tuning, at + 0.16);
  volume.gain.setValueAtTime(0.068, at);
  volume.gain.exponentialRampToValueAtTime(0.0006, at + 0.24);
  source.connect(volume);
  volume.connect(state.destination);
  source.onended = () => {
    source.disconnect();
    volume.disconnect();
  };
  source.start(at);
  source.stop(at + 0.24);
}

type Props = {
  game: ArcadeGame;
  difficulty: number;
  campaign?: Campaign;
  started(): void;
  finish(result: RoundEnd): void;
  restart(): void;
  advance(): void;
  visit(id: ArcadeId): void;
};
export default function PlayGame({
  game,
  difficulty,
  campaign,
  started,
  finish,
  restart,
  advance,
  visit,
}: Props) {
  const mission = useRef(campaign);
  const [practice, setPractice] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const consoleArea = useRef<HTMLDivElement>(null);
  const input = useRef<Input>({
    held: new Set(),
    pressed: new Set(),
    released: new Set(),
    pointer: null,
    clicked: false,
  });
  const pointerLeft = useRef(false);
  const activeSources = useRef(new Map<Key, Set<string>>());
  const pausedRef = useRef(false);
  const soundContext = useRef<AudioContext | null>(null);
  const [sound, setSound] = useState(() => safeStorage.get(soundKey) === "1");
  const soundRef = useRef(sound);
  const resultRef = useRef<RoundEnd | null>(null);
  const onStart = useRef(started);
  onStart.current = started;
  const onFinish = useRef(finish);
  const onVisit = useRef(visit);
  onVisit.current = visit;
  onFinish.current = finish;
  const refreshQuality = useRef<() => void>();
  const wakeRenderer = useRef<() => void>();
  const [quality, setQuality] = useState(currentQuality);
  const qualityRef = useRef(quality);
  const [ready, setReady] = useState<"loading" | "active" | "lost" | "unsupported" | "failed">("loading");
  const [fps, setFps] = useState<number>();
  const [frame, setFrame] = useState<Frame | null>(null);
  const [result, setResult] = useState<RoundEnd | null>(null);
  const [paused, setPaused] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const directions =
    game.family === "reels"
      ? []
      : lateralControls.has(game.family)
        ? arrows.filter(([key]) => key === "left" || key === "right")
        : arrows;
  const specialLabel =
    game.key === "moroccan-carta"
      ? difficulty === 3
        ? "Draw card"
        : "Rules"
      : game.special;

  function clearInput() {
    activeSources.current.clear();
    input.current.held.clear();
    input.current.pressed.clear();
    input.current.released.clear();
    input.current.clicked = false;
    input.current.pointer = null;
    pointerLeft.current = false;
  }
  function pause(value: boolean) {
    clearInput();
    pausedRef.current = value;
    setPaused(value);
    if (!value) {
      canvas.current?.focus({ preventScroll: true });
      wakeRenderer.current?.();
    }
  }
  function setKey(key: Key, source: string, down: boolean) {
    const current = activeSources.current.get(key) ?? new Set<string>();
    const had = current.size > 0;
    if (down) current.add(source);
    else current.delete(source);
    if (current.size) activeSources.current.set(key, current);
    else activeSources.current.delete(key);
    if (!had && current.size) {
      input.current.held.add(key);
      input.current.pressed.add(key);
    }
    if (had && !current.size) {
      input.current.held.delete(key);
      input.current.released.add(key);
    }
  }

  useEffect(() => {
    let stillMounted = true,
      raf = 0,
      dispose = () => {};
    const element = canvas.current;
    if (!element) return;
    let lost = false, failed = false;
    const stop = () => {
      clearInput();
      pausedRef.current = true;
      cancelAnimationFrame(raf);
      raf = 0;
      setFps(undefined);
    };
    const fail = (error: unknown) => {
      if (!stillMounted || failed) return;
      if (import.meta.env.DEV) console.warn("Arcade renderer", error);
      failed = true;
      stop();
      refreshQuality.current = wakeRenderer.current = undefined;
      setReady("failed");
      dispose();
      dispose = () => {};
    };
    const context = graphicsContext(element, qualityRef.current);
    if (!context) {
      stop();
      setReady("unsupported");
      return;
    }
    const contextLost = (event: Event) => {
      event.preventDefault();
      if (failed || resultRef.current) return;
      lost = true;
      stop();
      setPaused(true);
      setReady("lost");
    };
    const contextRestored = () => {
      // Let Three.js rebuild its GL state first. Keep the simulation and
      // input clock paused until the player chooses to resume.
      requestAnimationFrame(() => {
        if (!stillMounted || !lost || failed || context.isContextLost()) return;
        lost = false;
        if (!refreshQuality.current) {
          setReady("loading");
          if (!loading) void load().catch(fail);
          return;
        }
        refreshQuality.current();
        if (!failed) setReady("active");
      });
    };
    element.addEventListener("webglcontextlost", contextLost);
    element.addEventListener("webglcontextrestored", contextRestored);
    let loading = true;
    const load = () => Promise.all([setup(game, difficulty), import("three"), import("./world")])
      .then(([start, three, { World }]) => {
        if (!stillMounted) return;
        if (lost || context.isContextLost()) { loading = false; return; }
        const world = new World(
          (summary) => {
            if (resultRef.current) return;
            resultRef.current = summary;
            clearInput();
            if (summary.won) world.sound("win");
            setResult(summary);
            onFinish.current(summary);
          },
          (event) => {
            if (soundRef.current && soundContext.current)
              playTone(soundContext.current, event, game.family);
          },
          (id) => onVisit.current(id),
        );
        let renderer: InstanceType<typeof three.WebGLRenderer>;
        try {
          renderer = new three.WebGLRenderer({
            canvas: element,
            context,
          });
        } catch (error) {
          world.dispose();
          throw error;
        }
        let resize: ResizeObserver | undefined;
        dispose = () => {
          resize?.disconnect();
          world.dispose();
          renderer.dispose();
          renderer.forceContextLoss();
        };
        const run = start(world, game, difficulty, mission.current);
        renderer.toneMapping = three.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.15;
        let scale = 1;
        let sample = 0;
        let frameTime = 0;
        function applyGraphics() {
          if (lost || failed || !stillMounted) return;
          try { resizeScene(); } catch (error) { fail(error); }
        }
        function resizeScene() {
          const mode = qualityRef.current;
          const width = element!.clientWidth,
            height = element!.clientHeight;
          if (!width || !height) return;
          renderer.setPixelRatio(
            mode === "performance"
              ? 0.76
              : Math.min(
                  window.devicePixelRatio,
                  mode === "high" ? 1.75 : 1.15,
                ) * (mode === "balanced" ? scale : 1),
          );
          renderer.shadowMap.enabled = mode === "high";
          renderer.shadowMap.type = three.PCFShadowMap;
          renderer.setSize(width, height, false);
          world.camera.aspect = width / height;
          world.camera.updateProjectionMatrix();
          renderer.render(world.scene, world.camera);
        }
        refreshQuality.current = () => {
          scale = 1;
          sample = 0;
          frameTime = 0;
          applyGraphics();
        };
        resize = new ResizeObserver(applyGraphics);
        resize.observe(element);
        resizeScene();
        let lastFrame = run.frame();
        setFrame(lastFrame);
        if (!context.isContextLost()) {
          onStart.current();
          setReady("active");
        }
        element.focus({ preventScroll: true });
        let last = performance.now(),
          lastHud = last,
          accumulator = 0;
        const fixed = 1 / 60;
        let measuredAt = last, frames = 0;
        function wake() {
          if (!raf && !pausedRef.current && !resultRef.current && !document.hidden) {
            last = measuredAt = performance.now();
            frames = 0;
            accumulator = 0;
            frameTime = 0;
            sample = 0;
            raf = requestAnimationFrame(render);
          }
        }
        function render(now: number) {
          try { tick(now); } catch (error) { fail(error); }
        }
        function tick(now: number) {
          raf = 0;
          if (!stillMounted || lost || failed || pausedRef.current || resultRef.current || document.hidden) return;
          frames++;
          if (now - measuredAt >= 1000) {
            setFps(Math.round(1000 * frames / (now - measuredAt)));
            frames = 0;
            measuredAt = now;
          }
          const elapsed = Math.max(0, now - last);
          accumulator += Math.min(0.12, elapsed / 1000);
          last = now;
          if (qualityRef.current === "balanced") {
            frameTime += Math.min(elapsed, 80);
            if (++sample >= 45) {
              const average = frameTime / sample;
              const next = average > 25 ? Math.max(.68, scale - .12) : average < 17.5 ? Math.min(1, scale + .08) : scale;
              if (next !== scale) {
                scale = next;
                resizeScene();
              }
              sample = 0;
              frameTime = 0;
            }
          }
          while (accumulator >= fixed) {
            run.update(fixed, input.current);
            input.current.pressed.clear();
            input.current.released.clear();
            input.current.clicked = false;
            if (pointerLeft.current) {
              input.current.pointer = null;
              pointerLeft.current = false;
            }
            accumulator -= fixed;
            if (resultRef.current) break;
          }
          renderer.render(world.scene, world.camera);
          if (now - lastHud >= 105 || resultRef.current) {
            lastHud = now;
            const next = run.frame();
            const changed = next.instruction !== lastFrame.instruction || next.progress !== lastFrame.progress
              || next.stats.length !== lastFrame.stats.length
              || next.stats.some(([label, value], index) => label !== lastFrame.stats[index][0] || value !== lastFrame.stats[index][1]);
            if (changed) {
              lastFrame = next;
              setFrame(next);
            }
          }
          if (!resultRef.current) raf = requestAnimationFrame(render);
        }
        wakeRenderer.current = wake;
        wake();
      });
    void load().catch(fail);
    return () => {
      stillMounted = false;
      cancelAnimationFrame(raf);
      clearInput();
      element.removeEventListener("webglcontextlost", contextLost);
      element.removeEventListener("webglcontextrestored", contextRestored);
      dispose();
      refreshQuality.current = undefined;
      wakeRenderer.current = undefined;
      if (soundContext.current)
        void soundContext.current.close().catch(() => undefined);
      soundContext.current = null;
    };
  }, [game, difficulty, practice]);

  useEffect(() => {
    if (practice || ready !== "active") return;
    function keyboard(event: KeyboardEvent) {
      if (
        event.target instanceof HTMLElement &&
        event.target.closest("input, textarea, select, a")
      )
        return;
      if (event.code === "KeyP" && !event.repeat && !resultRef.current) {
        event.preventDefault();
        pause(!pausedRef.current);
        return;
      }
      if (
        event.target instanceof HTMLButtonElement &&
        (event.code === "Space" || event.code === "Enter")
      )
        return;
      const key = bindings[event.code];
      if (key && !pausedRef.current && !resultRef.current) {
        event.preventDefault();
        setKey(key, "key:" + event.code, true);
      }
    }
    function release(event: KeyboardEvent) {
      const key = bindings[event.code];
      if (key) setKey(key, "key:" + event.code, false);
    }
    function visibility() {
      if (document.hidden && !resultRef.current) pause(true);
    }
    const changed = () => setFullscreen(Boolean(document.fullscreenElement));
    function audioGesture() {
      if (soundRef.current) enableAudio();
    }
    window.addEventListener("pointerdown", audioGesture, { once: true });
    window.addEventListener("keydown", audioGesture, { once: true });
    addEventListener("keydown", keyboard);
    addEventListener("keyup", release);
    addEventListener("blur", clearInput);
    document.addEventListener("visibilitychange", visibility);
    document.addEventListener("fullscreenchange", changed);
    return () => {
      window.removeEventListener("pointerdown", audioGesture);
      window.removeEventListener("keydown", audioGesture);
      removeEventListener("keydown", keyboard);
      removeEventListener("keyup", release);
      removeEventListener("blur", clearInput);
      document.removeEventListener("visibilitychange", visibility);
      document.removeEventListener("fullscreenchange", changed);
    };
  }, [practice, ready]);

  async function toggleFull() {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
      return;
    }
    if (expanded) {
      setExpanded(false);
      return;
    }
    if (!consoleArea.current?.requestFullscreen) {
      setExpanded(true);
      return;
    }
    try {
      await consoleArea.current.requestFullscreen();
    } catch {
      setExpanded(true);
    }
  }
  function pointer(event: PointerEvent<HTMLCanvasElement>, click = false) {
    if (pausedRef.current || resultRef.current) return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * 2 - 1,
      y = 1 - ((event.clientY - box.top) / box.height) * 2;
    pointerLeft.current = false;
    input.current.pointer = { x, y };
    if (click) {
      input.current.clicked = true;
      canvas.current?.focus({ preventScroll: true });
    }
  }
  function touch(key: Key) {
    return {
      onPointerDown: (event: PointerEvent<HTMLButtonElement>) => {
        if (pausedRef.current || resultRef.current) return;
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        setKey(key, "touch:" + event.pointerId, true);
      },
      onPointerUp: (event: PointerEvent<HTMLButtonElement>) =>
        setKey(key, "touch:" + event.pointerId, false),
      onLostPointerCapture: (event: PointerEvent<HTMLButtonElement>) =>
        setKey(key, "touch:" + event.pointerId, false),
      onPointerCancel: (event: PointerEvent<HTMLButtonElement>) =>
        setKey(key, "touch:" + event.pointerId, false),
      onClick: (event: React.MouseEvent<HTMLButtonElement>) => {
        if (event.detail !== 0 || pausedRef.current || resultRef.current)
          return;
        input.current.pressed.add(key);
        input.current.released.add(key);
      },
    };
  }
  function enableAudio(sample = false) {
    try {
      soundContext.current ??= new AudioContext();
      const audio = soundContext.current;
      void audio.resume().then(() => {
        if (sample && soundRef.current) playTone(audio, "collect", game.family);
      }).catch(() => undefined);
    } catch {
      soundRef.current = false;
      safeStorage.remove(soundKey);
      setSound(false);
    }
  }
  function toggleSound() {
    const enabled = !soundRef.current;
    soundRef.current = enabled;
    setSound(enabled);
    safeStorage.set(soundKey, enabled ? "1" : "0");
    if (enabled) enableAudio(true);
  }
  if (practice) return <QuietMaze restart={restart} />;
  return (
    <div
      ref={consoleArea}
      className="arcade-console"
      data-expanded={expanded || undefined}
    >
      <div className="arcade-console-bar">
        <button
          type="button"
          disabled={ready !== "active" || Boolean(result)}
          onClick={() => pause(!paused)}
        >
          {paused ? <Play /> : <Pause />}
          {paused ? "Resume" : "Pause"}
        </button>
        <button type="button" onClick={restart}>
          <RotateCcw />
          Restart
        </button>
        <button type="button" aria-pressed={sound} onClick={toggleSound}>
          {sound ? <Volume2 /> : <VolumeX />}Sound
        </button>
        <label>
          Graphics{" "}
          <select
            value={quality}
            onChange={(event) => {
              qualityRef.current = event.target.value as Quality;
              setQuality(qualityRef.current);
              safeStorage.set(settingsKey, qualityRef.current);
              refreshQuality.current?.();
            }}
          >
            <option value="performance">Performance</option>
            <option value="balanced">Balanced</option>
            <option value="high">High</option>
          </select>
        </label>
        {ready === "active" && !paused && !result && fps !== undefined &&
          <span className="arcade-fps" title="Frames rendered per second over the last sample">{fps} FPS</span>}
        <button type="button" onClick={() => void toggleFull()}>
          {fullscreen || expanded ? <Minimize /> : <Maximize />}
          {fullscreen || expanded ? "Exit fullscreen" : "Fullscreen"}
        </button>
      </div>
      {frame && (
        <dl className="arcade-hud" aria-label="Game statistics">
          {frame.stats.map(([key, value]) => (
            <div key={key}>
              <dt>{key}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}
      <div className="arcade-stage">
        <canvas
          ref={canvas}
          tabIndex={0}
          aria-label={game.title + " play area"}
          data-ready={ready === "active" ? "true" : undefined}
          onPointerDown={(event) => {
            if (event.pointerType === "touch")
              event.currentTarget.setPointerCapture(event.pointerId);
            pointer(event);
          }}
          onPointerMove={(event) => pointer(event)}
          onPointerUp={(event) => pointer(event, true)}
          onPointerCancel={() => {
            input.current.pointer = null;
            input.current.clicked = false;
            pointerLeft.current = false;
          }}
          onPointerLeave={() => {
            if (input.current.clicked) pointerLeft.current = true;
            else input.current.pointer = null;
          }}
        />
        {ready === "loading" && (
          <div className="arcade-stage-message" role="status">
            Preparing {game.title}…
          </div>
        )}
        {(ready === "unsupported" || ready === "lost" || ready === "failed") && (
          <div className="arcade-stage-message" role="alert">
            <p>
              {ready === "lost"
                ? "Graphics interrupted. Your round is paused while the browser restores WebGL. Restarting discards this round."
                : ready === "unsupported"
                  ? "WebGL could not start. Enable hardware acceleration or try a browser with WebGL 2 support."
                  : "The game could not load or render. Check your connection, select Performance and try again."}
            </p>
            <button onClick={restart}>Try again</button>
            <button className="arcade-primary" onClick={() => setPractice(true)}>Play Signal Maze in 2D</button>
          </div>
        )}
        {paused && ready === "active" && !result && (
          <div className="arcade-stage-message">
            <h3>Paused</h3>
            <button onClick={() => pause(false)}>Resume game</button>
          </div>
        )}
        {result && (
          <section className="arcade-stage-message" aria-label="Round result">
            <p className="arcade-result-kicker">
              {result.won ? "Challenge complete" : "Round finished"}
            </p>
            <h3>{result.score} / 100</h3>
            <p>{result.detail}</p>
            <div>
              <button onClick={restart}>Play again</button>
              {result.won && difficulty < game.levels.length - 1 && !(game.key === "x1-super-adventure" && difficulty === 2) && (
                <button className="arcade-primary" onClick={advance}>
                  Next challenge <ArrowRight size={16} />
                </button>
              )}
            </div>
          </section>
        )}
      </div>
      {frame && <p className="arcade-status">{frame.instruction}</p>}
      {frame && game.key !== "x1-chess" && (
        <progress aria-label="Round progress" value={frame.progress} max={1} />
      )}
      {ready === "active" && !result && (
        <div className="arcade-inputs" aria-label="Touch controls">
          {directions.length > 0 && (
            <div
              className="arcade-dpad"
              data-lateral={directions.length === 2 || undefined}
            >
              {directions.map(([key, Icon, label]) => (
                <button
                  aria-label={label}
                  key={key}
                  type="button"
                  data-direction={key}
                  disabled={paused}
                  {...touch(key)}
                >
                  <Icon size={20} />
                </button>
              ))}
            </div>
          )}
          <div className="arcade-actions">
            <button type="button" disabled={paused} {...touch("special")}>
              {specialLabel}
            </button>
            <button
              type="button"
              disabled={paused}
              className="arcade-primary"
              {...touch("action")}
            >
              {game.action}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
