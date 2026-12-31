import { arcadeGame, type ArcadeId } from "./entertainment/catalogue";
import { safeStorage } from "@/lib/storage";
import { isFavorite } from "./library";
export const missions = [
  "guardian",
  "architect",
  "courier",
  "logic",
  "rescue",
  "memory",
] as const;
export const independent = new Set(["orbit-defender","chrono-jump","digital-maze"]);
const info = [
  ["x1-super-adventure", "NOVA Skybound", "Adventure", -1],
  ["x1-basketball", "X1 Basketball — Street Legends", "Sports", -1],
  ["neon-racing", "Neon Racing — Circuit Rivals", "Racing", -1],
  ["cyber-city-guardian", "Cyber City Guardian", "Cyber", 0],
  ["x1-football", "X1 Football — Stadium Rivals", "Sports", -1],
  ["network-architect", "Network Architect", "Cyber", 1],
  ["x1-chess", "X1 Chess", "Puzzles", -1],
  ["ocean-explorer", "Ocean Explorer", "Exploration", -1],
  ["x1-tennis", "X1 Tennis — Court Masters", "Sports", -1],
  ["x1-bowling", "X1 Bowling — Strike Club", "Sports", -1],
  ["billiards-pro", "Billiards Pro", "Sports", -1],
  ["air-hockey", "Air Hockey — Arena Clash", "Sports", -1],
  ["crazy-golf", "Crazy Golf — Island Circuit", "Sports", -1],
  ["grand-adventure", "Grand Adventure — Expedition Trails", "Adventure", -1],
  ["lost-kingdom", "Lost Kingdom — Rune of Dawn", "Adventure", -1],
  ["survival-island", "Survival Island — Castaway", "Adventure", -1],
  ["clockwork-courier", "Clockwork Courier", "Adventure", -1],
  ["skyline-runner", "Skyline Runner", "Adventure", -1],
  ["battle-arena", "Battle Arena — Robot Rivals", "Adventure", -1],
  ["scrap-carnival", "Scrap Carnival", "Adventure", -1],
  ["city-driver", "City Driver", "Racing", -1],
  ["speed-kart", "Speed Kart — Circuit Party", "Racing", -1],
  ["mountain-rider", "Mountain Rider", "Racing", -1],
  ["monster-trucks", "Monster Trucks — Terrain Titans", "Racing", -1],
  ["space-explorer", "Space Explorer", "Exploration", -1],
  ["flight-simulator", "Flight Simulator — Sky Trails", "Exploration", -1],
  ["neon-maze", "Neon Maze", "Puzzles", -1],
  ["gravity-shift", "Gravity Shift", "Puzzles", -1],
  ["midnight-service", "Midnight Service", "Simulation", -1],
  ["lockdown-relay", "Lockdown Relay", "Simulation", -1],
  ["dead-air", "Dead Air", "Simulation", -1],
  [
    "moroccan-carta",
    "Moroccan Carta — Moroccan Legends",
    "Cards & Classics",
    -1,
  ],
  ["x1-grand-casino", "X1 Classic Games Lounge", "Cards & Classics", -1],
  [
    "royal-blackjack",
    "Royal Blackjack — Free Practice",
    "Cards & Classics",
    -1,
  ],
  ["poker-royale", "Poker Royale — Friendly Cards", "Cards & Classics", -1],
  [
    "golden-roulette",
    "Golden Roulette — Probability Lab",
    "Cards & Classics",
    -1,
  ],
  ["lucky-arcade", "Lucky Arcade — Mini Challenges", "Cards & Classics", -1],
  ["packet-courier", "Packet Courier", "Cyber", 2],
  ["logic-chamber", "Logic Chamber", "Cyber", 3],
  ["resilience-rescue", "Resilience Rescue", "Cyber", 4],
  ["memory-matrix", "Memory Matrix", "Cyber", 5],
  ["orbit-defender","Orbit Defender","Adventure",-1],
  ["chrono-jump","Chrono Jump","Adventure",-1],
  ["digital-maze","Digital Maze","Puzzles",-1],
  ["world-campaign", "World — AI Guardian Adventure", "Adventure", -1],
] as const;
export const genres = [
  "All",
  "Cyber",
  "Adventure",
  "Sports",
  "Racing",
  "Puzzles",
  "Simulation",
  "Exploration",
  "Cards & Classics",
  "Normal games",
];
export const legends = new Set([
  "moroccan-carta",
  "city-driver",
  "x1-basketball",
]);
export const shared = new Set([
  "air-hockey",
  "x1-football",
  "x1-basketball",
  "x1-tennis",
  "neon-racing",
  "speed-kart",
  "x1-super-adventure",
  "battle-arena",
]);
export const turns = new Set([
  "x1-chess",
  "x1-bowling",
  "crazy-golf",
  "billiards-pro",
  "moroccan-carta",
  "cyber-city-guardian",
]);
export const destinations = info.map(([key, name, category, index]) => {
  const game = arcadeGame(key),
    mission = index < 0 ? undefined : missions[Number(index)];
  const title = key === "world-campaign" ? name : name.split(" — ")[0];
  return {
    key,
    name,
    title,
    category,
    mission,
    index,
    game,
    local: shared.has(key) || turns.has(key),
    cover: "/art/arcade/playverse/" + (mission || key) + ".webp",
  };
});
// Campaign and external titles have their own score systems.
export const catalog = destinations;
export type Entry = (typeof destinations)[number];
export const item = (key: string) => destinations.find((c) => c.key === key);
export const normalize = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
export function matches(entry: Entry, query: string) {
  const { game, key, name, category } = entry;
  const haystack = normalize(
    [
      name,
      game?.title,
      game?.type,
      category,
      game?.objective,
      key.replace(/-/g, " "),
      legends.has(key) ? "Morocco Moroccan Legends" : "",
      entry.local ? "two players local multiplayer" : "",
    ].join(" "),
  );
  return normalize(query)
    .split(/\s+/)
    .every((word) => haystack.includes(word));
}
export const fav = (c: Entry) =>
  c.game
    ? isFavorite(c.game.key)
    : safeStorage.get("x1-arcade-favorite:" + c.key) === "1";
export const recentTime = (c: Entry) =>
  Number(safeStorage.get("x1-arcade-started:" + c.key)) || 0;
const rotation=destinations.filter(c=>c.key!=="world-campaign"&&!independent.has(c.key));
export const dailyEntry = (day: Date) =>
  rotation[
    (Math.floor(
      Date.UTC(day.getFullYear(), day.getMonth(), day.getDate()) / 86400000,
    ) *
      17) %
      rotation.length
  ];
export const localMode = (id: ArcadeId) => shared.has(id) || turns.has(id);
