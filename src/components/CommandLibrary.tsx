import {remap} from "@/academic/pro/labIndex";
import { Bookmark, Volume2, VolumeX } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { Link } from "react-router-dom";
import { names } from "@/academic/console/editions";
import { savedPersonalProjects } from "@/academic/console/savedProjects";
import { safeStorage } from "@/lib/storage";
import type { Result } from "@/lib/siteSearch";
import { arcadeGame } from "./arcade/entertainment/catalogue";
import { isFavorite, recentGames, toggleGameFavorite } from "./arcade/library";

function storageKey(group: string, item: Result) {
  return group === "Articles" ? "x1-bookmark:" + item.id : "x1:saved:" + group + ":" + item.id;
}
export function saved(group: string, item: Result) {
  const game = group === "Games" && arcadeGame(item.id);
  if (game) return isFavorite(game.key);
  const value = safeStorage.get(storageKey(group,item));
  if (value===null && group==="Tools" && item.id.startsWith("lab-")) {
    return Object.entries(remap).some(([old,current])=>item.id==="lab-"+current && safeStorage.get("x1:saved:Tools:lab-"+old)==="1");
  }
  return value==="1";
}

export function SaveResult({
  group,
  item,
  refresh,
}: {
  group: string;
  item: Result;
  refresh: (ok: boolean) => void;
}) {
  const active = saved(group, item);
  const toggle = () => {
    const game = group === "Games" && arcadeGame(item.id);
    if (game) return refresh(toggleGameFavorite(game.key));
    const key = storageKey(group, item);
    if (active && group==="Tools" && item.id.startsWith("lab-")) safeStorage.set(key,"0");
    else if (active) safeStorage.remove(key);
    else safeStorage.set(key, "1");
    if (group === "Articles") window.dispatchEvent(new Event("x1:bookmark"));
    refresh(saved(group, item) !== active);
  };
  return (
    <button
      type="button"
      aria-label={(active ? "Unsave " : "Save ") + item.title}
      aria-pressed={active}
      onClick={toggle}
    >
      <Bookmark size={16} fill={active ? "currentColor" : "none"} />
    </button>
  );
}

export function ContinueLinks({ articles, close }: { articles: Result[]; close: () => void }) {
  const article = articles.find((row) => row.id === safeStorage.get("x1:last-reading"));
  const projects = savedPersonalProjects().map(({ framework }) => ({
    title: names[framework] + " · Personal assessment",
    path: "/x1-academic/?desk=assess&standard=" + framework + "&mode=work",
  }));
  const games = recentGames()
    .slice(0, 5)
    .map((id) => ({
      title: arcadeGame(id)!.title + " · Open game",
      path: "/games?game=" + id,
    }));
  // Rebuild URLs from known catalogue IDs. Never replay arbitrary local URLs or auth queries.
  const items = [
    ...projects,
    ...(article ? [{ title: article.title, path: article.reader! }] : []),
    ...games,
  ];
  return (
    <section className="command-wide">
      <h3>Continue on this device</h3>
      {items.length ? (
        items.map((item) => (
          <Link key={item.path} to={item.path} onClick={close}>
            {item.title}
          </Link>
        ))
      ) : (
        <p>Personal assessments, your last article and recently played games will appear here.</p>
      )}
    </section>
  );
}

let ambience: AudioContext | undefined;
const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
function stop() {
  const audio = ambience;
  ambience = undefined;
  if (audio) void audio.close().catch(() => undefined);
  listeners.forEach((listener) => listener());
  document.removeEventListener("visibilitychange", stop);
  window.removeEventListener("x1-play-room", stop);
  window.removeEventListener("pagehide", stop);
}
export function AmbientSound() {
  const playing = useSyncExternalStore(subscribe, () => !!ambience);
  const [failed, setFailed] = useState(false);
  async function toggle() {
    if (ambience) return stop();
    try {
      const audio = (ambience = new AudioContext());
      const level = audio.createGain();
      level.gain.value = 0;
      level.gain.linearRampToValueAtTime(0.012, audio.currentTime + 1.8);
      level.connect(audio.destination);
      for (const frequency of [110, 164.81, 220.25, 329.63]) {
        const source = audio.createOscillator();
        source.frequency.value = frequency;
        source.connect(level);
        source.start();
      }
      document.addEventListener("visibilitychange", stop);
      window.addEventListener("x1-play-room", stop);
      window.addEventListener("pagehide", stop);
      await audio.resume();
      listeners.forEach((listener) => listener());
    } catch {
      stop();
      setFailed(true);
    }
  }
  if (failed) return <span role="status">Audio unavailable</span>;
  return (
    <button
      type="button"
      title="Ambient sound"
      aria-label="Ambient sound"
      aria-pressed={playing}
      onClick={toggle}
    >
      {playing ? <Volume2 size={18} /> : <VolumeX size={18} />}
    </button>
  );
}
