import "./cyber-strip.css";
import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowDown,
  ArrowRight,
  Award,
  Gamepad2,
  Heart,
  Play,
  Search,
  Target,
  X,
  Zap,
} from "lucide-react";
import {
  activeGames,
  arcadeGame,
  categories,
  casinoGame,
  coverPath,
  type ArcadeGame,
  type ArcadeId,
} from "./arcade/entertainment/catalogue";
import { gameIds, isFavorite, recentGames, recentKey, toggleGameFavorite, favoriteChanged } from "./arcade/library";
import { safeStorage } from "@/lib/storage";
import { validCheckpoint, timeGoals, type Checkpoint } from "./arcade/odyssey";
import { emptyProgress, playerProgress, utcDay, type Progress } from "./arcade/progress";
import { supports3D } from "./arcade/entertainment/graphics";
import type {DisplayMode} from "./arcade/entertainment/display";
import type { RoundEnd } from "./arcade/entertainment/world";
import "./arcade/entertainment/arcadePremium.css";

const PlayGame = lazy(() => import("./arcade/entertainment/PlayGame"));
const highlights = [
  "x1-grand-casino",
  "neon-racing",
  "moroccan-carta",
  "monster-trucks",
  "x1-super-adventure",
].map((key) => arcadeGame(key)!);
const fiction =
  "Casino games use fictional points with no purchase, redemption or monetary value.";
const queryTerms = (query: string) =>
  query.toLowerCase().trim().split(/\s+/).filter(Boolean);
const artwork = (game: ArcadeGame) =>
  ({ "--game-color": game.color }) as CSSProperties;

function PlayRoom({
  game,
  close,
  visit,
  record,
  gardens,
  storageNotice,
  save,
  started,
}: {
  game: ArcadeGame;
  close: () => void;
  visit: (id: ArcadeId) => void;
  record: (id: ArcadeId, result: RoundEnd) => void;
  gardens: Progress["gardens"];
  storageNotice: boolean;
  save: (checkpoint: Checkpoint) => void;
  started: (id: ArcadeId) => void;
}) {
  const [supported, setSupported] = useState<boolean>();
  const [graphics,graphicsMode] = useState<DisplayMode>("auto");
 const [local,players]=useState(false)
  useEffect(() => {
    const check = requestAnimationFrame(() => setSupported(supports3D()));
    return () => cancelAnimationFrame(check);
  }, []);
  const [round, setRound] = useState(0);
  const [mood, setMood] = useState("selected");
  const adventure = game.key === "x1-super-adventure";
  const [level, setLevel] = useState(adventure ? 3 : 0);
  const [resume, setResume] = useState<Checkpoint>();
  const checkpoint = adventure && validCheckpoint(gardens?.checkpoint) ? gardens.checkpoint : undefined;
  const mission = adventure && level >= 3;
  const instructions = mission
    ? "Move with WASD or arrows. Jump twice with Space, hold to glide and dash with Shift. Each gold fragment saves a checkpoint."
    : game.instructions;
  const best = mission ? gardens?.records?.[level-3] : undefined;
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
        if(!round||mood!=="playing")close();
      }}
    >
      <header className="arcade-room-header">
        <div>
          <p>{game.type}</p>
          <h2 id="arcade-play-title" ref={heading} tabIndex={-1}>
            {game.title}
          </h2>
        </div>
        <button type="button" onClick={close} aria-label="Exit game">
          <X size={22} />
        </button>
      </header>
      {storageNotice && <p role="status">Local saving is unavailable. Your progress may be lost when you exit.</p>}
      {round === 0 ? (
        <div className="arcade-ready">
          <img src={coverPath(game.key)} alt="" width={800} height={450} />
          <div>
            <p className="arcade-objective">{game.objective}</p>
            <p>{instructions}</p>
            {mission && <p><strong>Celestial Odyssey · Sunken Gardens</strong><br/>
              Earn stars for reaching the gate, keeping all hearts and finishing within {timeGoals[level-3]} seconds.
              {best && Number.isInteger(best.stars) && Number.isFinite(best.seconds) && <><br/>Best · {best.stars} / 3 stars · {best.seconds.toFixed(1)} s</>}
            </p>}
            {casinoGame(game) && <p className="arcade-fiction">{fiction}</p>}
            {game.key === "moroccan-carta" && (
              <p className="arcade-rules">
                <a
                  href="https://www.pagat.com/fishing/ronda.html"
                  target="_blank"
                  rel="noreferrer"
                >
                  Ronda rules
                </a>
                <a
                  href="https://www.hezz2.com/help"
                  target="_blank"
                  rel="noreferrer"
                >
                  Hez Jouj rules
                </a>
              </p>
            )}
            {supported===false&&<p role="status">WebGL 2 is unavailable. {game.title} will use lightweight graphics.</p>}
<label>Graphics<select value={graphics} onChange={e=>graphicsMode(e.target.value as DisplayMode)}><option value="auto">Auto</option><option value="3d">3D</option><option value="lightweight">Lightweight</option></select></label>
            <label>
              Challenge
              <select
                aria-label="Challenge"
                value={level}
                onChange={(event) => setLevel(Number(event.target.value))}
              >
                {game.levels.map((name, index) => (
                  <option key={name} value={index}>
                    {adventure ? (index < 3 ? "Classic · " : (index - 2) + " · ") : ""}{name}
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
            {checkpoint && <button type="button" onClick={() => {
              setLevel(checkpoint.stage + 3);
              setResume(checkpoint);
              setMood("playing");
              setRound(1);
            }}>Continue {game.levels[checkpoint.stage+3]} · {checkpoint.found} collected</button>}
          </div>
        </div>
      ) : (
        <>
          <details className="arcade-help">
            <summary>Controls &middot; {game.levels[level]}</summary>
            <p>{instructions} Press P to pause or resume.</p>
          </details>
          <Suspense
            fallback={
              <p className="arcade-loading" role="status">
                Loading {game.title}…
              </p>
            }
          >
            <PlayGame graphics={graphics} local={local}
              key={round}
              game={game}
              started={() => started(game.key)}
              difficulty={level}
              campaign={mission ? {resume, save} : undefined}
              visit={visit}
              finish={(result) => {
                setMood(result.won ? "win" : "loss");
                record(game.key, result);
              }}
              restart={() => {
                setResume(undefined);
                setMood("playing");
                setRound((value) => value + 1);
              }}
              advance={() => {
                setResume(undefined);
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

export function GamesHub() {
  const [query, setQuery] = useSearchParams();
  const [featuredIndex, setFeaturedIndex] = useState(1);
  const featured = highlights[featuredIndex];
  const selected = arcadeGame(query.get("game"));
  const [progress, setProgress] = useState(emptyProgress);
  const [storageNotice, setStorageNotice] = useState(false);
  const [category, setCategory] = useState("All games");
  const [search, setSearch] = useState("");
  const [recent, setRecent] = useState(recentGames);
  useEffect(() => {
    const update = (event: StorageEvent) => {
      if (event.key === null || event.key.startsWith("x1-arcade-started:")) setRecent(recentGames());
    };
    window.addEventListener("storage", update);
    return () => window.removeEventListener("storage", update);
  }, []);
  function started(id: ArcadeId) {
    safeStorage.set(recentKey(id), String(Date.now()));
    setRecent(recentGames());
  }
  const [favorites, setFavorites] = useState(
    () => new Set(gameIds.filter(isFavorite)),
  );
  const trigger = useRef<HTMLElement | null>(null);
  useEffect(() => {
    let current = true;
    void playerProgress()
      .then((saved) => {
        if (current) setProgress(saved);
      })
      .catch(() => {
        if (current) setStorageNotice(true);
      });
    return () => {
      current = false;
    };
  }, []);
  function open(game: ArcadeGame, button: HTMLElement) {
    trigger.current = button;
    setQuery({ game: game.key });
  }
  function visit(id: ArcadeId) {
    setQuery({ game: id, from: "casino" });
  }
  function close() {
    if (query.get("from") === "casino" && selected?.key !== "x1-grand-casino") {
      setQuery({ game: "x1-grand-casino" });
      return;
    }
    setQuery({});
    requestAnimationFrame(() => trigger.current?.focus());
  }
  function record(id: ArcadeId, result: RoundEnd) {
    const round = { game: id, score: result.score, won: result.won, stageRecord:result.stageRecord };
    void playerProgress(round)
      .then(setProgress)
      .catch(() => setStorageNotice(true));
  }
  useEffect(() => {
    const refresh = () => setFavorites(new Set(gameIds.filter(isFavorite)));
    window.addEventListener(favoriteChanged, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(favoriteChanged, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);
  const terms = queryTerms(search);
  const source = category === "Recently played" ? recent.flatMap(id => arcadeGame(id) ?? []) : activeGames;
  const visible = source.filter(
    (game) =>
      (category === "All games" || category === "Recently played" ||
        (category === "Favorites"
          ? favorites.has(game.key)
          : category === "Featured"
            ? "featured" in game
            : category === game.type)) &&
      terms.every((term) =>
        [game.title, game.objective, game.type]
          .join(" ")
          .toLowerCase()
          .includes(term),
      ),
  );
  const played = gameIds.filter((id) => id in progress.best).length;
  const badges = gameIds.filter((id) => (progress.best[id] ?? 0) >= 85).length;
  const daily = progress.day === utcDay() ? Math.min(progress.daily, 3) : 0;
  return (
    <section className="x1-arcade" aria-labelledby="arcade-title">
      <header className="arcade-hero">
        <picture className="arcade-hero-backdrop" aria-hidden="true">
          <source media="(max-width: 720px)" srcSet="/art/x1-racing-small.webp" />
          <img src="/art/x1-racing.webp" alt="" width={1536} height={760} fetchPriority="high" />
        </picture>
        <img
          className="arcade-feature-cover"
          key={featured.key}
          src={coverPath(featured.key)}
          alt=""
          width={800}
          height={450}
          decoding="async"
          fetchPriority="low"
        />
        <div className="arcade-hero-sparks" aria-hidden="true" />
        <div className="arcade-hero-copy">
          <p>
            <Gamepad2 size={17} aria-hidden="true" /> {featured.title}
          </p>
          <h1 id="arcade-title">
            X1 Arcade<span>.</span>
          </h1>
          <p>{featured.objective}</p>
          <div className="arcade-hero-actions">
            <Link className="arcade-primary" to="/world-tour"><Play size={17}/> Explore Cyber Worlds</Link>
            <button
              className="arcade-primary"
              type="button"
              onClick={(event) => open(featured, event.currentTarget)}
            >
              <Play size={17} fill="currentColor" />
              Play {featured.title}
            </button>
            <a href="#arcade-catalogue">
              Legacy Collection <ArrowDown size={16} />
            </a>
          </div>
          <div
            className="arcade-featured"
            role="group"
            aria-label="Featured games"
          >
            {highlights.map((game, index) => (
              <button
                type="button"
                key={game.key}
                aria-pressed={index === featuredIndex}
                onClick={() => setFeaturedIndex(index)}
              >
                {game.title}
              </button>
            ))}
          </div>
        </div>
      </header>
      <section className="cyber-strip" aria-labelledby="cyber-title">
        <div>
          <h2 id="cyber-title">Cyber Worlds</h2>
          <p>Five worlds · Six missions · Three difficulty levels</p>
          <Link to="/world-tour">Open the world map →</Link>
        </div>
        <nav aria-label="Start a Scout mission">
          {[
            ["guardian", "Cyber City Guardian"],
            ["architect", "Network Architect"],
            ["courier", "Packet Courier"],
            ["logic", "Logic Chamber"],
            ["rescue", "Resilience Rescue"],
            ["memory", "Memory Matrix"],
          ].map(([id, title]) => (
            <Link key={id} to={"/world-tour/?mission=" + id}>
              <Play size={14} aria-hidden="true" /> {title}
            </Link>
          ))}
        </nav>
      </section>
      <nav className="x1-actions" aria-label="Explore Arcade">
            <Link to="/arcade-trials">Arcade Trials →</Link>
            <Link to="/world-tour">World Tour →</Link>
            <Link to="/field-missions">Field Missions →</Link>
      </nav>
      <div className="arcade-player" aria-label="Player statistics">
        <div>
          <Zap aria-hidden="true" />
          <span>
            <strong>{progress.xp} XP</strong>
            <small>Player level {Math.floor(progress.xp / 100) + 1}</small>
          </span>
        </div>
        <div>
          <Gamepad2 aria-hidden="true" />
          <span>
            <strong>
              {played}/{gameIds.length} played
            </strong>
            <small>{progress.rounds} total rounds</small>
          </span>
        </div>
        <div>
          <Award aria-hidden="true" />
          <span>
            <strong>{badges} distinctions</strong>
            <small>Score 85 or higher</small>
          </span>
        </div>
        <div>
          <Target aria-hidden="true" />
          <span>
            <strong>{daily}/3 daily rounds</strong>
            <small>
              {daily === 3
                ? "Daily challenge complete"
                : `${progress.completedDays} daily challenges completed`}
            </small>
          </span>
        </div>
      </div>
      <section className="arcade-library" aria-labelledby="arcade-catalogue">
        <div className="arcade-library-heading">
          <div><strong>Legacy Collection</strong><h2 id="arcade-catalogue">Game catalogue</h2></div>
          <label className="arcade-search">
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              aria-label="Search games"
              placeholder="Search games"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
        </div>
        <div
          className="arcade-categories"
          role="group"
          aria-label="Game categories"
        >
          {["All games", "Featured", "Recently played", ...categories, "Favorites"].map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={category === name}
              onClick={() => setCategory(name)}
            >
              {name}
            </button>
          ))}
        </div>
        {category === "Casino" && <p className="arcade-fiction">{fiction}</p>}
        {visible.length === 0 && (
          <p role="status" className="arcade-empty">
            {category === "Favorites" && !search
              ? "Choose the heart on a game to save it here."
              : category === "Recently played" && !search
                ? "Games you start will appear here."
                : "No games match your search."}
          </p>
        )}
        <div className="arcade-catalog-grid">
          {visible.map((game) => {
            const best = progress.best[game.key];
            const wins = progress.wins?.[game.key];
            const label = favorites.has(game.key)
              ? "Remove from favorites"
              : "Add to favorites";
            return (
              <article
                className="arcade-game-card"
                style={artwork(game)}
                key={game.key}
              >
                <div className="arcade-card-art">
                  <img
                    src={coverPath(game.key)}
                    alt=""
                    width={800}
                    height={450}
                    loading={game === featured ? "eager" : "lazy"}
                    decoding="async"
                  />
                  <div className="arcade-card-flags">
                    <span>{game.type}</span>
                    <button
                      type="button"
                      aria-label={`${label} · ${game.title}`}
                      title={label}
                      aria-pressed={favorites.has(game.key)}
                      onClick={() => { if (!toggleGameFavorite(game.key)) setStorageNotice(true); }}
                    >
                      <Heart
                        size={17}
                        fill={favorites.has(game.key) ? "currentColor" : "none"}
                      />
                    </button>
                  </div>
                </div>
                <div className="arcade-card-copy">
                  <h3>{game.title}</h3>
                  <p>{game.objective}</p>
                  <div>
                    <button
                      type="button"
                      aria-label={"Play " + game.title}
                      onClick={(event) => open(game, event.currentTarget)}
                    >
                      Play <ArrowRight size={15} />
                    </button>
                    {best !== undefined && (
                      <span>
                        {best >= 85 && (
                          <Award size={16} aria-label="Distinction" />
                        )}
                        Best {best}
                        {wins
                          ? ` · ${wins} ${wins === 1 ? "win" : "wins"}`
                          : ""}
                      </span>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
      {storageNotice && (
        <p role="status">This browser could not save your progress.</p>
      )}
      {query.has("game") && !selected && (
        <p role="status">
          This game has been retired. Choose another game from the catalogue.
        </p>
      )}
      {selected && (
        <PlayRoom
          key={selected.key}
          game={selected}
          close={close}
          visit={visit}
          record={record}
          storageNotice={storageNotice}
          gardens={progress.gardens?.version === 1 ? progress.gardens : undefined}
          save={checkpoint => {
            void playerProgress({checkpoint}).then(setProgress).catch(()=>setStorageNotice(true));
          }}
          started={started}
        />
      )}
    </section>
  );
}
