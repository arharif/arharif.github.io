import { shared } from "../playverse";
import { actions, command, keyMap, padInput } from "./controls";
import { defaultQuality } from "./graphics";
import type { Quality } from "./graphics";
import type { DisplayMode } from "./display";
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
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
import type {
  Direction,
  Frame,
  Input,
  Key,
  MatchRules,
  RoundEnd,
  Setup,
} from "./world";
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
  clockwork: () =>
    import("./clockwork").then((engine) => engine.setupClockwork),
};
export function setup(game: ArcadeGame, level: number): Promise<Setup> {
  if (game.key === "x1-super-adventure" && level >= 6)
    return import("./skybound").then((m) => m.skybound);
  if (game.key === "x1-super-adventure" && level >= 3)
    return import("./celestial").then((engine) => engine.celestial);
  if (game.key === "x1-chess")
    return import("./chess").then((engine) => engine.setupChess);
  if (game.family === "tables")
    return import("./puzzles").then((engine) => engine.setupPuzzles);
  return engines[game.family]();
}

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
  const mechanical =
    family === "drive" || family === "ride" || family === "monster-trucks";
  const electronic =
    family === "flight" || family === "world" || family === "reels";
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
  graphics: DisplayMode;
  local: boolean;
  resumeSky: boolean;
  steeringAssist: boolean;
  timeTrial: boolean;
  matchRules: MatchRules;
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
  graphics,
  local,
  resumeSky,
  steeringAssist,
  timeTrial,
  matchRules,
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
  const undo = useRef<(() => void) | undefined>(undefined);
  const dual = local && shared.has(game.key);
  const keys = useRef(keyMap());
  const pads = useRef<number[]>([]);
  const [padNote, notePad] = useState("");
  function controllers() {
    try {
      return Array.from(navigator.getGamepads?.() || []).filter(
        (p): p is Gamepad => !!p && p.connected && p.mapping === "standard",
      );
    } catch {
      return [];
    }
  }
  function join() {
    const pad = controllers().find((p) => !pads.current.includes(p.index));
    if (pad && pads.current.length < (dual ? 2 : 1)) {
      pads.current.push(pad.index);
      notePad(
        "Controller joined as P" +
          pads.current.length +
          ". Use the left stick, A and B.",
      );
    } else if (!pad)
      notePad(
        "Press a button on an unassigned standard controller and try again.",
      );
    visible()?.focus();
  }
  function disconnect() {
    pads.current = [];
    notePad("Controller disconnected. Rejoin or use the keyboard.");
    pause(true);
  }
  function pollPads() {
    if (!pads.current.length) return;
    const connected = controllers();
    if (pads.current.some((id) => !connected.some((p) => p.index === id)))
      return disconnect();
    pads.current.forEach((id, i) => {
      const pad = connected.find((p) => p.index === id);
      if (!pad) return disconnect();
      padInput(pad).forEach((down, j) =>
        setKey(actions[j], "pad:" + id, down, i === 1),
      );
      if (pad.buttons[9]?.pressed) pause(true);
    });
  }

  const [lite, setLite] = useState(graphics === "lightweight");
  const [interrupted, interrupt] = useState(false);
  const [confirming, confirm] = useState(false);
  const retry = useRef<() => void>();
  const cpu = useRef<HTMLCanvasElement>(null);
  const visible = () => (cpu.current?.hidden ? canvas.current : cpu.current);
  const second = useRef<Input>({
    held: new Set(),
    pressed: new Set(),
    released: new Set(),
    clicked: false,
    pointer: null,
  });
  const secondSources = useRef(new Map<Key, Set<string>>());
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
  const [ready, setReady] = useState<
    "loading" | "active" | "lost" | "unsupported" | "failed"
  >("loading");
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
    secondSources.current.clear();
    for (const set of [
      second.current.held,
      second.current.pressed,
      second.current.released,
    ])
      set.clear();
    activeSources.current.clear();
    input.current.held.clear();
    input.current.pressed.clear();
    input.current.released.clear();
    input.current.clicked = false;
    input.current.pointer = null;
    pointerLeft.current = false;
  }
  function pause(value: boolean) {
    if (value && resultRef.current) return;
    clearInput();
    pausedRef.current = value;
    setPaused(value);
    if (!value) {
      visible()?.focus({ preventScroll: true });
      wakeRenderer.current?.();
    }
  }
  function setKey(key: Key, source: string, down: boolean, p2 = false) {
    const sources = p2 ? secondSources.current : activeSources.current,
      player = p2 ? second.current : input.current;
    const current = sources.get(key) ?? new Set<string>();
    const had = current.size > 0;
    if (down) current.add(source);
    else current.delete(source);
    if (current.size) sources.set(key, current);
    else sources.delete(key);
    if (!had && current.size) {
      player.held.add(key);
      player.pressed.add(key);
    }
    if (had && !current.size) {
      player.held.delete(key);
      player.released.add(key);
    }
  }

  useEffect(() => {
    let stillMounted = true,
      raf = 0,
      dispose = () => {};
    const element = canvas.current;
    if (!element) return;
    let failed = false;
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
    const load = () =>
      Promise.all([
        setup(game, difficulty),
        import("./display"),
        import("./world"),
      ]).then(([start, { createDisplay }, { World }]) => {
        if (!stillMounted || !cpu.current) return;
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
        world.local = local;
        world.steeringAssist = steeringAssist;
        world.timeTrial = timeTrial;
        world.matchRules = matchRules;
        world.resumeSky = resumeSky;
        world.second = second.current;
        dispose = () => world.dispose();
        const run = start(world, game, difficulty, mission.current);
        undo.current = run.undo;
        const screen = createDisplay(
          element,
          cpu.current,
          world,
          graphics,
          () => qualityRef.current,
          (lite, lost) => {
            if (!stillMounted) return;
            setLite(lite);
            if (lost && !resultRef.current) {
              pause(true);
              interrupt(true);
            }
          },
        );
        retry.current = () => {
          interrupt(false);
          screen.retry();
        };
        let scale = 1,
          sample = 0,
          frameTime = 0;
        function resizeScene() {
          screen.resize(scale);
        }
        function applyGraphics() {
          if (stillMounted && !failed)
            try {
              resizeScene();
            } catch (e) {
              fail(e);
            }
        }
        const resize = new ResizeObserver(applyGraphics);
        dispose = () => {
          resize.disconnect();
          screen.dispose();
          world.dispose();
        };
        refreshQuality.current = () => {
          scale = 1;
          sample = 0;
          frameTime = 0;
          applyGraphics();
        };

        resize.observe(element.parentElement!);
        resizeScene();
        let lastFrame = run.frame();
        setFrame(lastFrame);
        {
          onStart.current();
          setReady("active");
        }
        let last = performance.now(),
          lastHud = last,
          accumulator = 0;
        const fixed = 1 / 60;
        let measuredAt = last,
          frames = 0;
        function wake() {
          if (
            !raf &&
            !pausedRef.current &&
            !resultRef.current &&
            !document.hidden
          ) {
            last = measuredAt = performance.now();
            frames = 0;
            accumulator = 0;
            frameTime = 0;
            sample = 0;
            raf = requestAnimationFrame(render);
          }
        }
        function render(now: number) {
          try {
            tick(now);
          } catch (error) {
            fail(error);
          }
        }
        function tick(now: number) {
          raf = 0;
          if (
            !stillMounted ||
            failed ||
            pausedRef.current ||
            resultRef.current ||
            document.hidden
          )
            return;
          pollPads();
          if (pausedRef.current) return;
          frames++;
          if (now - measuredAt >= 1000) {
            setFps(Math.round((1000 * frames) / (now - measuredAt)));
            frames = 0;
            measuredAt = now;
          }
          const elapsed = Math.max(0, now - last);
          accumulator += Math.min(5 / 60, elapsed / 1000);
          last = now;
          if (qualityRef.current === "balanced") {
            frameTime += Math.min(elapsed, 80);
            if (++sample >= 45) {
              const average = frameTime / sample;
              const next =
                average > 25
                  ? Math.max(0.68, scale - 0.12)
                  : average < 17.5
                    ? Math.min(1, scale + 0.08)
                    : scale;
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
            second.current.pressed.clear();
            second.current.released.clear();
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
          screen.draw();
          if (
            (world.local && game.key === "moroccan-carta") ||
            now - lastHud >= 105 ||
            resultRef.current
          ) {
            lastHud = now;
            const next = run.frame();
            const changed =
              next.instruction !== lastFrame.instruction ||
              next.progress !== lastFrame.progress ||
              next.stats.length !== lastFrame.stats.length ||
              next.stats.some(
                ([label, value], index) =>
                  label !== lastFrame.stats[index][0] ||
                  value !== lastFrame.stats[index][1],
              );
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
      retry.current = undefined;
      dispose();
      refreshQuality.current = undefined;
      wakeRenderer.current = undefined;
      if (soundContext.current)
        void soundContext.current.close().catch(() => undefined);
      soundContext.current = null;
    };
  }, [
    game,
    difficulty,
    graphics,
    local,
    steeringAssist,
    timeTrial,
    matchRules,
  ]);

  // Attach keyboard input and focus before the ready canvas is painted.
  useLayoutEffect(() => {
    if (ready !== "active") return;
    if (!pausedRef.current && !resultRef.current)
      visible()?.focus({ preventScroll: true });
    const mapping = (code: string) => command(code, keys.current, dual);
    function padLost(e: GamepadEvent) {
      if (pads.current.includes(e.gamepad.index)) disconnect();
    }
    addEventListener("gamepaddisconnected", padLost);
    function keyboard(event: KeyboardEvent) {
      if (confirming) return;
      if (event.code === "Escape") {
        event.preventDefault();
        if (!event.repeat && !resultRef.current) pause(true);
        return;
      }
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
      const [key, p2] = mapping(event.code);
      if (
        key &&
        event.target === visible() &&
        !pausedRef.current &&
        !resultRef.current
      ) {
        event.preventDefault();
        setKey(key, "key:" + event.code, true, p2);
      }
    }
    function release(event: KeyboardEvent) {
      const [key, p2] = mapping(event.code);
      if (key) setKey(key, "key:" + event.code, false, p2);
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
      removeEventListener("gamepaddisconnected", padLost);
      removeEventListener("keydown", keyboard);
      removeEventListener("keyup", release);
      removeEventListener("blur", clearInput);
      document.removeEventListener("visibilitychange", visibility);
      document.removeEventListener("fullscreenchange", changed);
    };
  }, [local, ready, confirming, lite]);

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
      visible()?.focus({ preventScroll: true });
    }
  }
  function touch(key: Key, p2 = false) {
    const player = p2 ? second : input;
    return {
      onPointerDown: (event: PointerEvent<HTMLButtonElement>) => {
        if (pausedRef.current || resultRef.current) return;
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        setKey(key, "touch:" + event.pointerId, true, p2);
      },
      onPointerUp: (event: PointerEvent<HTMLButtonElement>) =>
        setKey(key, "touch:" + event.pointerId, false, p2),
      onLostPointerCapture: (event: PointerEvent<HTMLButtonElement>) =>
        setKey(key, "touch:" + event.pointerId, false, p2),
      onPointerCancel: (event: PointerEvent<HTMLButtonElement>) =>
        setKey(key, "touch:" + event.pointerId, false, p2),
      onClick: (event: React.MouseEvent<HTMLButtonElement>) => {
        if (event.detail !== 0 || pausedRef.current || resultRef.current)
          return;
        player.current.pressed.add(key);
        player.current.released.add(key);
      },
    };
  }
  function enableAudio(sample = false) {
    try {
      soundContext.current ??= new AudioContext();
      const audio = soundContext.current;
      void audio
        .resume()
        .then(() => {
          if (sample && soundRef.current)
            playTone(audio, "collect", game.family);
        })
        .catch(() => undefined);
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

  return (
    <div
      ref={consoleArea}
      className="arcade-console"
      data-expanded={expanded || undefined}
    >
      <div className="arcade-console-bar">
        <button
          type="button"
          disabled={confirming || ready !== "active" || Boolean(result)}
          onClick={() => pause(!paused)}
        >
          {paused ? <Play /> : <Pause />}
          {paused ? "Resume" : "Pause"}
        </button>
        <button
          type="button"
          onClick={() => {
            pause(true);
            confirm(true);
          }}
        >
          <RotateCcw />
          Restart
        </button>
        {typeof navigator.getGamepads === "function" && !result && (
          <button
            type="button"
            disabled={confirming}
            onClick={() => {
              if (pads.current.length === (dual ? 2 : 1)) {
                pads.current = [];
                clearInput();
                notePad("Controllers released.");
                visible()?.focus();
              } else join();
            }}
          >
            {pads.current.length === (dual ? 2 : 1)
              ? "Release pads"
              : "Join pad"}
          </button>
        )}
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
        {lite && ready === "active" && (
          <button
            onClick={() => {
              pause(true);
              retry.current?.();
            }}
          >
            Lightweight · Retry 3D
          </button>
        )}
        {ready === "active" && !paused && !result && fps !== undefined && (
          <span
            className="arcade-fps"
            title="Frames rendered per second over the last sample"
          >
            {fps} FPS
          </span>
        )}
        <button type="button" onClick={() => void toggleFull()}>
          {fullscreen || expanded ? <Minimize /> : <Maximize />}
          {fullscreen || expanded ? "Exit fullscreen" : "Fullscreen"}
        </button>
      </div>
      {padNote && <small role="status">{padNote}</small>}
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
        {[false, true].map((flat) => (
          <canvas
            key={String(flat)}
            hidden={flat !== lite}
            data-renderer={flat ? "lightweight" : "webgl"}
            ref={flat ? cpu : canvas}
            tabIndex={0}
            aria-label={game.title + " play area"}
            data-ready={
              flat === lite && ready === "active" ? "true" : undefined
            }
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
        ))}
        {ready === "loading" && (
          <div className="arcade-stage-message" role="status">
            Preparing {game.title}…
          </div>
        )}
        {ready === "failed" && (
          <div className="arcade-stage-message" role="alert">
            <p>
              Unable to load {game.title}. Check your connection and try again.
            </p>
            <button onClick={restart}>Try again</button>
          </div>
        )}
        {confirming ? (
          <div className="arcade-stage-message">
            <h3>Restart this round?</h3>
            <p>Unsaved moves will be lost.</p>
            <button onClick={restart}>Restart round</button>
            <button
              autoFocus
              onClick={() => {
                confirm(false);
                if (!result) pause(false);
              }}
            >
              Cancel
            </button>
          </div>
        ) : (
          paused &&
          ready === "active" &&
          !result && (
            <div className="arcade-stage-message">
              <h3>Paused</h3>
              {interrupted && (
                <p role="alert">
                  Graphics interrupted. Your round is ready in lightweight mode.
                </p>
              )}
              <button
                autoFocus
                onClick={() => {
                  interrupt(false);
                  pause(false);
                }}
              >
                Resume game
              </button>
            </div>
          )
        )}
        {result && !confirming && (
          <section className="arcade-stage-message" aria-label="Round result">
            <p className="arcade-result-kicker">
              {result.won ? "Challenge complete" : "Round finished"}
            </p>
            <h3>{result.score} / 100</h3>
            <p>{result.detail}</p>
            <div>
              <button onClick={restart}>Play again</button>
              {result.won &&
                matchRules !== "cup" &&
                difficulty < game.levels.length - 1 &&
                !(game.key === "x1-super-adventure" && difficulty === 2) && (
                  <button className="arcade-primary" onClick={advance}>
                    Next challenge <ArrowRight size={16} />
                  </button>
                )}
            </div>
          </section>
        )}
      </div>
      {ready === "active" && game.key === "gravity-shift" && !result && (
        <button
          type="button"
          disabled={paused || confirming}
          onClick={() => {
            clearInput();
            undo.current?.();
            visible()?.focus({ preventScroll: true });
          }}
        >
          Undo last move
        </button>
      )}
      {frame && <p className="arcade-status">{frame.instruction}</p>}
      {frame && game.key !== "x1-chess" && (
        <progress aria-label="Round progress" value={frame.progress} max={1} />
      )}
      {ready === "active" && !result && (
        <div className={dual ? "pv-dual" : undefined}>
          {(dual ? [false, true] : [false]).map((p2) => (
            <div
              key={Number(p2)}
              className="arcade-inputs"
              role="group"
              aria-label={
                dual ? (p2 ? "P2" : "P1") + " touch controls" : "Touch controls"
              }
            >
              {dual && <strong>{p2 ? "P2" : "P1"}</strong>}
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
                      disabled={paused || confirming}
                      {...touch(key, p2)}
                    >
                      <Icon size={20} />
                    </button>
                  ))}
                </div>
              )}
              <div className="arcade-actions">
                <button
                  type="button"
                  disabled={paused || confirming}
                  {...touch("special", p2)}
                >
                  {dual && game.key === "x1-football"
                    ? "Dash"
                    : dual && game.key === "battle-arena"
                      ? "Dash"
                      : specialLabel}
                </button>
                <button
                  type="button"
                  disabled={paused || confirming}
                  className="arcade-primary"
                  {...touch("action", p2)}
                >
                  {dual && game.key === "battle-arena" ? "Strike" : game.action}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
