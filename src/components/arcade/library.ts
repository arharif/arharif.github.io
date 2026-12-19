import { safeStorage } from "@/lib/storage";
import { activeGames, type ArcadeId } from "./entertainment/catalogue";

export const gameIds = activeGames.map((game) => game.key);
export const recentKey = (id: ArcadeId) => "x1-arcade-started:" + id;
export const recentGames = () =>
  gameIds
    .map((id) => ({ id, startedAt: Number(safeStorage.get(recentKey(id))) }))
    .filter((row) => Number.isFinite(row.startedAt) && row.startedAt > 0)
    .sort((left, right) => right.startedAt - left.startedAt)
    .map((row) => row.id);
const priorIds: Partial<Record<ArcadeId, string[]>> = {
  "neon-racing": ["neon-velocity", "x1-racing"],
  "x1-super-adventure": ["x1-platform-adventure"],
  "skyline-runner": ["phantom-dash"],
  "neon-maze": ["neon-maze-escape"],
};
export const isFavorite = (id: ArcadeId) =>
  safeStorage.get("x1-arcade-favorite:" + id) === "1" ||
  (!safeStorage.get("x1-arcade-favorite:" + id) &&
    priorIds[id]?.some((old) => safeStorage.get("x1-arcade-favorite:" + old) === "1") === true);

export const favoriteChanged = "x1:favorite";
export function toggleGameFavorite(id: ArcadeId) {
  const next = !isFavorite(id);
  safeStorage.set("x1-arcade-favorite:" + id, next ? "1" : "0");
  window.dispatchEvent(new Event(favoriteChanged));
  return isFavorite(id) === next;
}
