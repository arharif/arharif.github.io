import { syncBrowserThemeColor } from "@/lib/theme";
import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import {
  Heart,
  Play,
  Search,
  X,
  Users,

  SlidersHorizontal,
  Trophy,
  Star,
  ChevronRight,
} from "lucide-react";
import {
  arcadeGame,
  casinoGame,
  type ArcadeGame,
  type ArcadeId,
} from "./arcade/entertainment/catalogue";
import {
  recentKey,
  toggleGameFavorite,
  favoriteChanged,
} from "./arcade/library";
import { checkpoint, worlds, stories } from "@/astra/campaign";
import { safeStorage } from "@/lib/storage";
import { validCheckpoint, timeGoals, type Checkpoint } from "./arcade/odyssey";
import {
  emptyProgress,
  playerProgress,
  type Progress,
} from "./arcade/progress";
import { supports3D } from "./arcade/entertainment/graphics";
import type { DisplayMode } from "./arcade/entertainment/display";
import type { RoundEnd } from "./arcade/entertainment/world";
import "./arcade/entertainment/arcadePremium.css";

const Preferences = lazy(() =>
  import("./arcade/Preferences").then((m) => ({ default: m.Preferences })),
);
const PlayGame = lazy(() => import("./arcade/entertainment/PlayGame"));
import {
  destinations as catalog,
  dailyEntry,
  fav,
  genres,
  item,
  legends,
  localMode,
  matches,
  recentTime,
  shared,
  type Entry,
} from "./arcade/playverse";
import { titles, guide, goals } from "@/experiences/cyber/engine";
import "./arcade/playverse.css";
import type { MatchRules } from "./arcade/entertainment/world";
import { keyMap } from "./arcade/entertainment/controls";
const pairRules: Record<string, string> = {
  "x1-basketball":
    "Take turns attacking the same basket. Hold Shoot and release near 65%. Score two from outside the arc. Defend close to steal or contest.",
  "x1-tennis":
    "Serve with the action button. Move into range and hit before the second bounce. Steer left or right to place your return. Win by two.",
  "x1-football":
    "P1 attacks the far goal and P2 the near goal. Dribble into space and release a charged kick near the ball. Dash to intercept. A draw goes to penalties.",
  "battle-arena":
    "P1 attacks the far end and P2 the near end. Dash to intercept. Strike within three units to launch the core towards goal. A tie goes to sudden death.",
  "x1-super-adventure":
    "Move left or right. Jump twice and hold to glide. Sprint across wide gaps. Land on the gold islands together and bring both explorers to the gate.",
  "air-hockey":
    "P1 guards the near goal and P2 the far goal. Move your mallet into the puck, boost to defend or strike from close range. First to seven wins.",
  "billiards-pro":
    "P1 plays gold and P2 blue. Turn left or right, hold to charge and release to shoot. Hit your group first. A miss, wrong first contact or scratch ends your turn. Sink your seven, then the black on a separate legal shot or lose.",
  "x1-chess":
    "White starts. Select a piece and a legal destination by tapping or using the arrows and Space. Pass the board after each move. Pawns promote to queens.",
};
const fiction = "Free practice only. Points have no cash value.";
const artwork = (game: ArcadeGame) =>
  ({ "--game-color": game.color }) as CSSProperties;

function PlayRoom({
  game,
  duo,
  close,
  visit,
  record,
  gardens,
  storageNotice,
  save,
  started,
}: {
  game: ArcadeGame;
  duo: boolean;
  close: () => void;
  visit: (id: ArcadeId) => void;
  record: (id: ArcadeId, result: RoundEnd) => void;
  gardens: Progress["gardens"];
  storageNotice: boolean;
  save: (checkpoint: Checkpoint) => void;
  started: (id: ArcadeId) => void;
}) {
  const [supported, setSupported] = useState<boolean>();
  const [graphics, graphicsMode] = useState<DisplayMode>(() =>
    safeStorage.get("x1-arcade-lite") === "1" ? "lightweight" : "auto",
  );
  const circuit = ["neon-racing", "speed-kart"].includes(game.key);
  const [assist, setAssist] = useState(false);
  const [rules, setRules] = useState<MatchRules>("standard");
  const [trial, setTrial] = useState(false);
  const [local, players] = useState(duo && localMode(game.key));
  const entry = item(game.key)!;
  useEffect(() => {
    const check = requestAnimationFrame(() => setSupported(supports3D()));
    return () => cancelAnimationFrame(check);
  }, []);
  const [round, setRound] = useState(0);
  const [mood, setMood] = useState("selected");
  const adventure = game.key === "x1-super-adventure";
  const [level, setLevel] = useState(adventure ? 6 : 0);
  const [resume, setResume] = useState<Checkpoint>();
  const checkpoint =
    adventure && validCheckpoint(gardens?.checkpoint)
      ? gardens.checkpoint
      : undefined;
  const mission = adventure && level >= 3 && level < 6;
  const sky = adventure && level >= 6;
  const [resumeSky, continueSky] = useState(false);
  const skySave =
    sky &&
    safeStorage.get("x1-arcade-sky:" + (level - 6) + ":" + (local ? 2 : 1));
  const bindings = keyMap().map((code) => code.replace(/^Key|^Digit/, ""));
  const showKeys = (i: number) => bindings.slice(i, i + 6).join(" / ");
  const keyHelp =
    shared.has(game.key) && local
      ? "Move up, down, left, right, then action and special. P1 · " +
        showKeys(0) +
        ". P2 · " +
        showKeys(6) +
        "."
      : "";
  const instructions =
    game.key === "midnight-service" && level >= 3
      ? "Move between the numbered service bays. Hold Use station to repair in dispatch order. Recharge at the central battery. Sprint drains the pack."
      : local && pairRules[game.key]
        ? pairRules[game.key]
        : sky
          ? "Run with A/D or the arrows. Jump with Space, jump again in midair and hold to glide. Shift sprints. Land on each gold island and meet at the gate."
          : mission
            ? "Move with WASD or arrows. Jump twice with Space, hold to glide and dash with Shift. Each gold fragment saves a checkpoint."
            : game.instructions;
  const best = mission ? gardens?.records?.[level - 3] : undefined;
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const modal = dialog.current;
    modal?.showModal();
    heading.current?.focus();
    window.dispatchEvent(new Event("x1-play-room"));
    return () => {
      modal?.close();
      window.dispatchEvent(new Event("x1-play-room"));
    };
  }, []);
  useEffect(() => {
    window.dispatchEvent(new Event("x1-play-room"));
  }, [mood, round]);
  return (
    <dialog
      className="arcade-play-room"
      style={artwork(game)}
      ref={dialog}
      data-mood={mood}
      aria-labelledby="arcade-play-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!round || mood !== "playing") close();
      }}
    >
      <header className="arcade-room-header">
        <div>
          <p>
            {entry.category} · {entry.name.split(" — ")[1] || "Playverse"}
          </p>
          <h2 id="arcade-play-title" ref={heading} tabIndex={-1}>
            {entry.title}
          </h2>
        </div>
        <button type="button" onClick={close} aria-label="Exit game">
          <X size={22} />
        </button>
      </header>
      {storageNotice && (
        <p role="status">
          Local saving is unavailable. Your progress may be lost when you exit.
        </p>
      )}
      {round === 0 ? (
        <div className="arcade-ready">
          <img src={entry.cover} loading="lazy" decoding="async" alt="" width={800} height={450} />
          <div>
            <p className="arcade-objective">
              {game.key === "midnight-service" && level >= 3
                ? "After hours · restore the building before dawn."
                : local && pairRules[game.key]
                  ? "Two players · " + entry.title
                  : game.objective}
            </p>
            <p>{instructions}</p>
            {game.key === "x1-football" && (
              <label>
                Match length
                <select
                  value={rules}
                  onChange={(e) => setRules(e.target.value as MatchRules)}
                >
                  <option value="standard">
                    {local
                      ? 60 + 30 * level + " seconds"
                      : "First to " +
                        (3 + level) +
                        " or " +
                        (95 + 15 * level) +
                        " s"}{" "}
                    · standard
                  </option>
                  {[60, 120, 180].map((n) => (
                    <option key={n} value={n}>
                      Full match · {n} seconds
                    </option>
                  ))}
                </select>
              </label>
            )}
            {game.key === "x1-basketball" && (
              <>
                <label>
                  Match format
                  <select
                    value={rules}
                    onChange={(e) => setRules(e.target.value as MatchRules)}
                  >
                    <option value="standard">
                      First to {[5, 7, 11][level]} or 90 seconds
                    </option>
                    <option value="clock">Timed · 90 seconds</option>
                    <option value="points">
                      First to {[5, 7, 11][level]} · no time limit
                    </option>
                    <option value="cup">
                      Street Cup · {local ? "best of three" : "three rounds"}
                    </option>
                  </select>
                </label>
                {rules === "cup" && (
                  <p>
                    {local
                      ? "Win two games to lift the cup. The opening possession alternates."
                      : "Beat three opponents in a row. Each round gets faster."}{" "}
                    Targets rise from 5 to 7 to 11. Each round lasts up to 90
                    seconds plus a golden point if tied.
                  </p>
                )}
              </>
            )}
            {circuit && (
              <>
                <label>
                  Steering
                  <select
                    value={assist ? "guide" : "manual"}
                    onChange={(e) => setAssist(e.target.value === "guide")}
                  >
                    <option value="manual">Manual</option>
                    <option value="guide">Assist on release</option>
                  </select>
                </label>
                {!local && (
                  <label>
                    Event
                    <select
                      value={trial ? "solo" : "grid"}
                      onChange={(e) => setTrial(e.target.value === "solo")}
                    >
                      <option value="grid">Race rivals</option>
                      <option value="solo">Time trial · beat 135 s</option>
                    </select>
                  </label>
                )}
              </>
            )}
            {localMode(game.key) && (
              <label>
                Players
                <select
                  value={local ? "2" : "1"}
                  onChange={(e) => {
                    players(e.target.value === "2");
                    if (adventure && level < 6) setLevel(6);
                  }}
                >
                  <option value="1">Solo</option>
                  <option value="2">
                    {shared.has(game.key)
                      ? "Two players · shared keyboard"
                      : "Two players · take turns"}
                  </option>
                </select>
              </label>
            )}
            {local && (
              <p>
                {shared.has(game.key)
                  ? keyHelp + " Some keyboards limit simultaneous keys."
                  : "Pass the controls at the end of each turn."}
              </p>
            )}
            {mission && (
              <p>
                <strong>Celestial Odyssey · Sunken Gardens</strong>
                <br />
                Earn stars for reaching the gate, keeping all hearts and
                finishing within {timeGoals[level - 3]} seconds.
                {best &&
                  Number.isInteger(best.stars) &&
                  Number.isFinite(best.seconds) && (
                    <>
                      <br />
                      Best · {best.stars} / 3 stars · {best.seconds.toFixed(1)}{" "}
                      s
                    </>
                  )}
              </p>
            )}
            {casinoGame(game) && <p className="arcade-fiction">{fiction}</p>}
            {game.key === "moroccan-carta" && (
              <div className="arcade-rules">
                <a
                  href="https://www.pagat.com/fishing/ronda.html"
                  target="_blank"
                  rel="noreferrer"
                >
                  Ronda rules
                </a>
                <details>
                  <summary>Hez Jouj rules</summary>
                  Match the suit or rank and empty your hand first. Draw with Shift
                  if you have no play. A two adds two cards to the penalty, an ace
                  skips a turn and a seven lets you choose the suit.
                </details>
              </div>
            )}
            {supported === false && (
              <p role="status">
                WebGL 2 is unavailable. {game.title} will use lightweight
                graphics.
              </p>
            )}
            <label>
              Graphics
              <select
                value={graphics}
                onChange={(e) => graphicsMode(e.target.value as DisplayMode)}
              >
                <option value="auto">Auto</option>
                <option value="3d">3D</option>
                <option value="lightweight">Lightweight</option>
              </select>
            </label>
            <label>
              Challenge
              <select
                aria-label="Challenge"
                value={level}
                onChange={(event) => setLevel(Number(event.target.value))}
              >
                {game.levels.map((name, index) => (
                  <option
                    key={name}
                    value={index}
                    disabled={adventure && local && index < 6}
                  >
                    {adventure
                      ? index < 3
                        ? "Classic · "
                        : index - 2 + " · "
                      : ""}
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="arcade-primary"
              onClick={() => {
                setMood("playing");
                setRound(1);
              }}
            >
              <Play size={16} fill="currentColor" />
              Start game
            </button>
            {skySave && (
              <button
                onClick={() => {
                  continueSky(true);
                  setMood("playing");
                  setRound(1);
                }}
              >
                Continue sky checkpoint
              </button>
            )}
            {checkpoint && !local && (
              <button
                type="button"
                onClick={() => {
                  setLevel(checkpoint.stage + 3);
                  setResume(checkpoint);
                  setMood("playing");
                  setRound(1);
                }}
              >
                Continue {game.levels[checkpoint.stage + 3]} ·{" "}
                {checkpoint.found} collected
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          <details className="arcade-help">
            <summary>Controls &middot; {game.levels[level]}</summary>
            <p>
              {instructions} Press P to pause or resume. {keyHelp}
            </p>
          </details>
          <Suspense
            fallback={
              <p className="arcade-loading" role="status">
                Loading {game.title}…
              </p>
            }
          >
            <PlayGame
              steeringAssist={assist}
              timeTrial={trial && !local}
              matchRules={rules}
              resumeSky={resumeSky}
              graphics={graphics}
              local={local}
              key={round}
              game={game}
              started={() => started(game.key)}
              difficulty={level}
              campaign={mission ? { resume, save } : undefined}
              visit={visit}
              finish={(result) => {
                setMood(result.won ? "win" : "loss");
                record(game.key, result);
              }}
              restart={() => {
                setResume(undefined);
                continueSky(false);
                setMood("playing");
                setRound((value) => value + 1);
              }}
              advance={() => {
                setResume(undefined);
                continueSky(false);
                setMood("playing");
                setLevel((value) =>
                  Math.min(game.levels.length - 1, value + 1),
                );
                setRound((value) => value + 1);
              }}
            />
          </Suspense>
        </>
      )}
    </dialog>
  );
}

const OpenPuzzle=lazy(()=>import("./arcade/OpenPuzzle"));
export function GamesHub() {
  const [query, setQuery] = useSearchParams();
  const navigate = useNavigate();
  const selected = arcadeGame(query.get("game"));
  const cyber = catalog.find((c) => c.mission && c.key === query.get("game"));
  const [progress, setProgress] = useState(emptyProgress);
  const [storageNotice, setStorageNotice] = useState(false);
  const [category, filter] = useState(
    () => genres.find((g) => g === query.get("genre")) || "All",
  );
  const [search, find] = useState(() => query.get("q")?.slice(0, 80) || "");
  const [duo, pair] = useState(query.get("players") === "2");
  const [shelf, show] = useState(
    () =>
      ["Favorites", "Recently played", "My Library", "Moroccan Legends"].find(
        (s) => s === query.get("shelf"),
      ) || "",
  );
  const [options, settings] = useState(false);
  const [lite, prefer] = useState(
    () => safeStorage.get("x1-arcade-lite") === "1",
  );
  const [, refresh] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const daily = dailyEntry(new Date());
  const date = new Date().toDateString();
  const complete = safeStorage.get("x1-arcade-daily") === date;
  function update() {
    refresh((n) => n + 1);
  }
  useEffect(() => {
    window.addEventListener(favoriteChanged, update);
    window.addEventListener("storage", update);
    let current = true;
    playerProgress()
      .then((p) => {
        if (current) setProgress(p);
      })
      .catch(() => setStorageNotice(true));
    return () => {
      current = false;
      window.removeEventListener(favoriteChanged, update);
      window.removeEventListener("storage", update);
    };
  }, []);
  function write(key: string, val: string) {
    safeStorage.set(key, val);
    if (safeStorage.get(key) !== val) setStorageNotice(true);
    update();
  }
  function started(key: ArcadeId) {
    write(recentKey(key), String(Date.now()));
  }
  function star(c: Entry) {
    if (c.game) {
      if (!toggleGameFavorite(c.game.key)) setStorageNotice(true);
    } else write("x1-arcade-favorite:" + c.key, fav(c) ? "0" : "1");
  }
  function params() {
    const p = new URLSearchParams();
    if (search) p.set("q", search);
    if (category !== "All") p.set("genre", category);
    if (duo) p.set("players", "2");
    if (shelf) p.set("shelf", shelf);
    return p;
  }
  function open(c: Entry, button: HTMLElement) {
    if (c.key === "world-campaign") {
      write("x1-arcade-started:" + c.key, String(Date.now()));
      navigate("/world-tour/");
      return;
    }
    trigger.current = button;
    const p = params();
    p.set("game", c.key);
    setQuery(p, { preventScrollReset: true });
  }
  function visit(id: ArcadeId) {
    const p = params();
    p.set("game", id);
    p.set("from", "casino");
    setQuery(p);
  }
  function close() {
    const p = params();
    if (query.get("from") === "casino" && selected?.key !== "x1-grand-casino")
      p.set("game", "x1-grand-casino");
    setQuery(p, { replace: true, preventScrollReset: true });
    requestAnimationFrame(() =>
      trigger.current?.focus({ preventScroll: true }),
    );
  }
  function record(id: ArcadeId, result: RoundEnd) {
    if (id === daily.key && result.won) write("x1-arcade-daily", date);
    void playerProgress({
      game: id,
      score: result.score,
      won: result.won,
      stageRecord: result.stageRecord,
    })
      .then(setProgress)
      .catch(() => setStorageNotice(true));
  }
  function explore(two = false, section = "") {
    filter("All");
    pair(two);
    show(section);
    find("");
    settings(false);
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true });
      heading.current?.scrollIntoView({ block: "start" });
    });
  }
  const campaign = item("world-campaign")!;
  const savedWorld = safeStorage.get("x1:guardian:v1");
  const progressWorld = (() => {
    try {
      if (savedWorld && savedWorld.length <= 1_000_000) return checkpoint.parse(JSON.parse(savedWorld));
    } catch { /* Guardian protects incompatible saves on launch. */ }
  })();
  const completed = progressWorld?.wins.filter(Boolean).length;
  const visible = catalog.filter(
    (c) =>
      (!duo || c.local) &&
      matches(c, search) &&
      (category === "All" ||
        (category === "Normal games"
          ? c.category !== "Cyber"
          : c.category === category)) &&
      (shelf === "Favorites"
        ? fav(c)
        : shelf === "Recently played"
          ? recentTime(c) > 0
          : shelf === "Moroccan Legends"
            ? legends.has(c.key)
            : shelf === "My Library"
              ? fav(c) || recentTime(c) || c.key in progress.best
              : true),
  );
  if (shelf === "Recently played" || shelf === "My Library")
    visible.sort((a, b) => recentTime(b) - recentTime(a));
  const puzzleFav=safeStorage.get("x1:arcade:2048:favorite")==="1";
  const puzzlePlayed=!!safeStorage.get("x1:arcade:2048:v1");
  const puzzle=!duo && ["All","Puzzles","Normal games"].includes(category) &&
   "2048 classic puzzle swipe merge numbers".includes(search.trim().toLowerCase()) &&
   (!shelf || (shelf==="My Library"&&(puzzleFav||puzzlePlayed)) || (shelf==="Favorites"&&puzzleFav) || (shelf==="Recently played"&&puzzlePlayed));
  const filtered = Boolean(search || duo || shelf || category !== "All");
  return (
    <section className="x1-arcade pv" aria-label="X1 Arcade Playverse">
      <div className="pv-nav">
        <button
          className="pv-brand"
          onClick={() => {
            explore();
            requestAnimationFrame(() => window.scrollTo(0, 0));
          }}
        >
          X1 <b>ARCADE</b>
        </button>
        <nav aria-label="Arcade">
          <button
            onClick={() => {
              show("");
              pair(false);
              filter("All");
              find("");
              window.scrollTo(0, 0);
            }}
          >
            Discover
          </button>
          <button onClick={() => explore()}>All Games</button>
          <button onClick={() => explore(true)}>Play Together</button>
          <button onClick={() => explore(false, "My Library")}>
            My Library
          </button>
        </nav>
        <button
          aria-label="Arcade settings"
          aria-expanded={options}
          onClick={() => settings(!options)}
        >
          <SlidersHorizontal size={19} />
        </button>
      </div>
      {options && (
        <div className="pv-prefs">
          <label>Arcade appearance
            <select defaultValue={document.documentElement.dataset.lounge || "classic"}
              onChange={e=>{
                const root = document.documentElement;
                root.dataset.lounge = e.target.value;
                write("x1:arcade:appearance", e.target.value);
                syncBrowserThemeColor();
              }}>
              <option value="classic">Classic</option>
              <option value="summer">Summer lounge</option>
            </select>
          </label>
          <label>
            <input
              type="checkbox"
              checked={lite}
              onChange={(e) => {
                prefer(e.target.checked);
                write("x1-arcade-lite", e.target.checked ? "1" : "0");
              }}
            />{" "}
            Prefer lightweight graphics
          </label>
          <Suspense fallback={<p>Loading preferences…</p>}>
            <Preferences done={() => settings(false)} />
          </Suspense>
        </div>
      )}
      <header className="world-feature">
        <img src={campaign.cover} fetchPriority="high" alt="An explorer looks out over five connected worlds." />
        <div>
          <strong>World · Featured campaign</strong>
          <h1>{campaign.name}</h1>
          <p>{worlds.length} worlds · {stories.length} missions</p>
          <p>{completed !== undefined ? completed + " missions complete" : savedWorld ? "Open the campaign to check your save." : "Trace the signals. Compare the evidence. Protect each community."}</p>
          <Link to="/world-tour/" onClick={()=>write("x1-arcade-started:" + campaign.key, String(Date.now()))}>
            <Play size={17} />{completed === stories.length ? "Replay" : progressWorld ? "Continue" : "Play"}
          </Link>
        </div>
      </header>
      <section className="pv-list" aria-labelledby="arcade-catalogue">
        <div className="pv-heading">
          <h2 ref={heading} tabIndex={-1} id="arcade-catalogue">
            {shelf || "All games"}{" "}
            <small aria-live="polite">{visible.length+Number(puzzle)}</small>
          </h2>
          <label>
            <Search size={19} />
            <input
              aria-label="Search games"
              maxLength={80}
              type="search"
              value={search}
              onChange={(e) => find(e.target.value)}
              placeholder="Search by title, genre or keyword"
            />
          </label>
        </div>
        <div className="pv-tags" role="group" aria-label="Game filters">
          {genres.map((g) => (
            <button
              key={g}
              aria-pressed={g === category}
              onClick={() => {
                filter(g);
                if (g === "All") show("");
              }}
            >
              {g}
            </button>
          ))}
          <button aria-pressed={duo} onClick={() => pair(!duo)}>
            <Users size={16} />
            Two players
          </button>
          <button
            aria-label="Favorites"
            aria-pressed={shelf === "Favorites"}
            onClick={() => show(shelf === "Favorites" ? "" : "Favorites")}
          >
            <Heart size={16} />
          </button>
          {filtered && (
            <button onClick={() => explore()}>
              Clear <X size={16} />
            </button>
          )}
        </div>
        {shelf === "My Library" && (
          <div className="pv-prefs">
            <Trophy /> {progress.xp} XP · {progress.rounds} rounds ·{" "}
            {Object.values(progress.best).filter((n) => n >= 85).length}{" "}
            distinctions (85+) · {progress.completedDays} three-round days
          </div>
        )}
        {storageNotice && (
          <p role="status">
            Storage unavailable or damaged. New progress may be lost on exit.
          </p>
        )}
        {!visible.length && !puzzle && (
          <div className="pv-prefs">
            <p>
              {shelf === "My Library"
                ? "Play a game or save a favourite to build your library."
                : "No games match your filters."}
            </p>
            <button onClick={() => explore()}>Browse all games</button>
          </div>
        )}
        <div className="pv-grid">
          {visible.map((c, i) => {
            const saved = fav(c),
              best = progress.best[c.key];
            return (
              <article key={c.key} className="arcade-game-card pv-card">
                <img
                  src={c.cover}
                  alt=""
                  loading={i < 4 ? "eager" : "lazy"}
                  width="544"
                  height="306"
                />
                <h3>{c.title}</h3>
                <div className="pv-meta">
                  <span>{c.local ? "1–2 players" : "Solo"}</span>
                  <span>{c.category}</span>
                  <button
                    aria-label={"Play " + c.title}
                    onClick={(e) => open(c, e.currentTarget)}
                  >
                    <Play size={13} fill="currentColor" /> Play
                  </button>
                </div>
                <button
                  className="pv-fav"
                  aria-pressed={saved}
                  aria-label={
                    (saved ? "Remove from favorites" : "Add to favorites") +
                    " · " +
                    c.title
                  }
                  onClick={() => star(c)}
                >
                  <Heart size={17} fill={saved ? "currentColor" : "none"} />
                </button>
                {best !== undefined && (
                  <small>
                    <Star size={13} /> Best {best}
                  </small>
                )}
              </article>
            );
          })}
          {puzzle&&<article className="arcade-game-card pv-card">
            <div className="tile-cover" aria-hidden="true">2048</div><h3>2048</h3>
            <div className="pv-meta"><span>Solo</span><span>Puzzles</span>
            <button aria-label="Play 2048" onClick={e=>{
              trigger.current=e.currentTarget;
              const p=params();p.set("game","2048");setQuery(p,{preventScrollReset:true});
            }}><Play size={13}/> Play</button></div>
            <button className="pv-fav" aria-label={(puzzleFav?"Remove from favorites":"Add to favorites")+" · 2048"} aria-pressed={puzzleFav}
             onClick={()=>write("x1:arcade:2048:favorite",puzzleFav?"0":"1")}><Heart size={17} fill={puzzleFav?"currentColor":"none"}/></button>
          </article>}
        </div>
        <div className="pv-prefs">
          <button onClick={(e) => open(daily, e.currentTarget)}>
            <Trophy size={18} />
            {complete ? "Daily challenge cleared" : "Daily challenge"} ·{" "}
            {daily.title}
            <ChevronRight size={16} />
          </button>
          <button onClick={() => explore(false, "Moroccan Legends")}>
            Moroccan Legends
          </button>
          <button onClick={() => explore(false, "Recently played")}>
            Recently played
          </button>
          <Link to="/arcade-trials">Arcade Trials</Link>
        </div>
      </section>
      {query.get("game")==="2048"&&<Suspense fallback={<p role="status">Opening puzzle…</p>}><OpenPuzzle close={close}/></Suspense>}
      {cyber && (
        <CyberLaunch
          key={cyber.key}
          c={cyber}
          close={close}
          duo={duo}
          lite={lite}
          start={(p) => {
            write("x1-arcade-started:" + cyber.key, String(Date.now()));
            for (const [name, value] of params()) p.set(name, value);
            navigate("/world-tour/?" + p, { replace: true });
          }}
        />
      )}
      {query.has("game") && query.get("game") !== "2048" && !selected && !cyber && (
        <p role="status">
          This game has been retired. Choose another game from the catalogue.
        </p>
      )}
      {selected && (
        <PlayRoom
          key={selected.key}
          game={selected}
          duo={duo}
          close={close}
          visit={visit}
          record={record}
          storageNotice={storageNotice}
          gardens={
            progress.gardens?.version === 1 ? progress.gardens : undefined
          }
          save={(checkpoint) => {
            void playerProgress({ checkpoint })
              .then(setProgress)
              .catch(() => setStorageNotice(true));
          }}
          started={started}
        />
      )}
    </section>
  );
}
function CyberLaunch({
  c,
  close,
  duo,
  lite,
  start,
}: {
  c: Entry;
  close: () => void;
  duo: boolean;
  lite: boolean;
  start: (p: URLSearchParams) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      className="arcade-play-room"
      aria-labelledby="cyber-name"
      onCancel={close}
      ref={dialog}
    >
      <header className="arcade-room-header">
        <h2 id="cyber-name">{titles[c.index]}</h2>
        <button aria-label="Exit game" onClick={close}>
          <X />
        </button>
      </header>
      <form
        className="arcade-ready"
        onSubmit={(e) => {
          e.preventDefault();
          const params = new URLSearchParams({ mission: c.mission! });
          new FormData(e.currentTarget).forEach((x, k) =>
            params.set(k, String(x)),
          );
          start(params);
        }}
      >
        <img src={c.cover} alt="" width={800} height={450} decoding="async" />
        <div>
          <p className="arcade-objective">{goals[c.index]}</p>
          <p>{guide[c.index]}</p>
          {c.local && (
            <label>
              Players
              <select name="team" defaultValue={duo ? "2" : "1"}>
                <option value="1">Solo</option>
                <option value="2">
                  Two players · operations and continuity
                </option>
              </select>
            </label>
          )}
          <label>
            Challenge
            <select name="stage">
              {["Scout", "Pilot", "Expert"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Graphics
            <select name="view" defaultValue={lite ? "lite" : "auto"}>
              <option value="auto">Auto</option>
              <option value="3d">3D</option>
              <option value="lite">Lightweight</option>
            </select>
          </label>
          <button className="arcade-primary">Start game</button>
        </div>
      </form>
    </dialog>
  );
}
