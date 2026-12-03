import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowUpRight, Award, Flag, Gamepad2, Heart, Radio, RotateCcw, Shield, X } from 'lucide-react';
import { activeGames } from './arcade/missionCatalogue';
import { safeStorage } from "@/lib/storage";
import { emptyProgress, playerProgress } from './arcade/progress';
import type { GameId } from './arcade/MissionGame';
import './arcade/arcade.css';
import './arcade/missions.css';

const MissionGame = lazy(() => import('./arcade/MissionGame'));
const gameIds: GameId[] = ['cyber-defense', 'human-firewall', 'zero-trust', 'critical-infrastructure', 'orbital-guardian', 'neon-velocity', 'quantum-escape'];
const getGame = (id: GameId) => activeGames.find(game => game.key === id)!;

function PlayRoom({ id, close, record }: { id: GameId; close: () => void; record: (id: GameId, score: number) => void }) {
  const [round, setRound] = useState(0);
  const [mood, setMood] = useState("selected");
  useEffect(() => { window.dispatchEvent(new Event("x1-play-room")); }, [mood]);
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const game = getGame(id);
  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    heading.current?.focus();
    window.dispatchEvent(new Event('x1-play-room'));
    return () => { node?.close(); window.dispatchEvent(new Event('x1-play-room')); };
  }, []);
  return <dialog className="play-room mission-dialog" data-mood={mood} ref={dialog} aria-labelledby="play-title" onCancel={event => {event.preventDefault(); close();}}>
    <header><div><small>{game.type}</small><h2 ref={heading} tabIndex={-1} id="play-title">{game.title}</h2></div><button onClick={close} aria-label="Exit game"><X size={20}/></button></header>
    <p>{game.objective}</p>
    <p className="mission-instructions">{game.instructions}</p>
    <div className="game-controls"><button onClick={() => { setRound(round + 1); setMood("playing"); }}>{round ? <><RotateCcw size={15}/> Restart</> : 'Start game'}</button></div>
    {round > 0 && <Suspense fallback={<p role="status">Loading mission…</p>}><MissionGame key={round} id={id} onFinish={score => { record(id, score); setMood(score >= 65 ? "win" : "loss"); }} /></Suspense>}
  </dialog>;
}

export function GamesHub() {
  const [query, setQuery] = useSearchParams();
  const selected = gameIds.find(id => id === query.get('game'));
  const [progress, setProgress] = useState(emptyProgress);
  const [storageNotice, setStorageNotice] = useState(false);
  const [filter, setFilter] = useState('all');
  const [favorites, setFavorites] = useState(() => new Set(gameIds.filter(id => safeStorage.get('x1-arcade-favorite:' + id) === '1')));
  useEffect(() => {
    document.documentElement.dataset.arcade = 'true';
    let current = true;
    void playerProgress().then(saved => { if (current) setProgress(saved); }).catch(() => { if (current) setStorageNotice(true); });
    return () => { current = false; delete document.documentElement.dataset.arcade; };
  }, []);
  function record(id: GameId, score: number) {
    void playerProgress({game:id, score}).then(setProgress).catch(() => setStorageNotice(true));
  }
  function toggleFavorite(id: GameId) {
    const next = new Set(favorites);
    if (next.has(id)) { next.delete(id); safeStorage.remove('x1-arcade-favorite:' + id); }
    else { next.add(id); safeStorage.set('x1-arcade-favorite:' + id, '1'); }
    setFavorites(next);
  }
  const shown = gameIds.filter(id => filter === 'all' || (filter === 'favorites' ? favorites.has(id) : ['neon-velocity','quantum-escape'].includes(id) ? filter === 'games' : filter === 'security'));
  const played = gameIds.filter(id => id in progress.best).length;
  const distinctions = gameIds.filter(id => (progress.best[id] ?? 0) >= 85).length;
  return <section className="mission-catalogue arcade-layout" aria-labelledby="mission-catalogue-title">
    <header className="mission-hero">
      <div><p className="mission-kicker"><Gamepad2 size={17} aria-hidden="true"/> X1 Games</p><h1 id="mission-catalogue-title">Train in 3D.</h1><p>Step into a security operations centre, defend an orbital relay or race through the midnight ring.</p><button onClick={() => setQuery({game: 'cyber-defense'})}>Play Cyber Defense <ArrowUpRight size={17}/></button></div>
      <img src="/art/x1-platform-adventure-small.webp" alt="" width="480" height="320" />
    </header>
    <div className="mission-library-header"><div><h2>Mission catalogue</h2><p>{played} of {gameIds.length} completed · {distinctions} distinctions</p></div>
      <label>Show <select value={filter} onChange={e => setFilter(e.target.value)}><option value="all">All missions</option><option value="security">Cybersecurity</option><option value="games">Racing and puzzles</option><option value="favorites">Favorites</option></select></label></div>
    <div className="mission-cards">
      {shown.length === 0 && <p>No favorite missions yet.</p>}
      {shown.map((id) => {
        const game = getGame(id);
        const Icon = id === 'neon-velocity' ? Flag : id === 'orbital-guardian' ? Radio : Shield;
        const best = progress.best[id];
        return <article key={id} className="mission-card" style={{borderTopColor:game.color}}>
          <div><Icon size={25} style={{color:game.color}} aria-hidden="true"/><button type="button" aria-label={`Favorite ${game.title}`} aria-pressed={favorites.has(id)} onClick={() => toggleFavorite(id)}><Heart size={16} fill={favorites.has(id) ? "currentColor" : "none"}/></button></div><p>{game.type}</p><h3>{game.title}</h3><p>{game.objective}</p>
          <div><button aria-label={`Play ${game.title}`} onClick={() => setQuery({game:id})}>Play <ArrowUpRight size={15} aria-hidden="true"/></button>{best !== undefined && <span>{best >= 85 && <Award size={16} aria-label="Distinction"/>} Best {best}/100</span>}</div>
        </article>;
      })}
    </div>
    {storageNotice && <p role="status">This browser could not save your progress.</p>}
    {query.has('game') && !selected && <p role="status">This game is unavailable. Choose a mission from the catalogue.</p>}
    {selected && <PlayRoom key={selected} id={selected} close={() => setQuery({})} record={record} />}
  </section>;
}
