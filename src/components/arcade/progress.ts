import { validCheckpoint, type Checkpoint, type StageRecord } from "./odyssey.ts";

export interface Progress {
  gardens?: { version: 1; checkpoint?: Checkpoint; records: Record<number, StageRecord> };
  rounds: number;
  xp: number;
  best: Record<string, number>;
  wins?: Record<string, number>;
  day: string;
  daily: number;
  completedDays: number;
}
export const emptyProgress: Progress = {
  rounds: 0,
  xp: 0,
  best: {},
  day: "",
  daily: 0,
  completedDays: 0,
};
export const utcDay = () => new Date().toISOString().slice(0, 10);
export function addRound(
  previous: Progress,
  game: string,
  score: number,
  day = utcDay(),
  won?: boolean,
  result?: StageRecord,
): Progress {
  if (!Number.isSafeInteger(score) || score < 0 || score > 1e8) throw new Error("Invalid round score");
  let gardens = previous.gardens;
  if (game === "x1-super-adventure" && won && result) {
    const { stage, stars, seconds } = result;
    if (
      !Number.isInteger(stage) ||
      stage < 0 ||
      stage > 2 ||
      !Number.isInteger(stars) ||
      stars < 1 ||
      stars > 3 ||
      !Number.isFinite(seconds) ||
      seconds <= 0
    )
      throw Error("Invalid stage result");
    const prior = gardens?.records?.[stage];
    gardens = {
      version: 1,
      checkpoint: gardens?.checkpoint?.stage === stage ? undefined : gardens?.checkpoint,
      records: {
        ...gardens?.records,
        [stage]: {
          stage,
          stars: Math.max(stars, prior?.stars ?? 0),
          seconds: Math.min(seconds, prior?.seconds ?? Infinity),
        },
      },
    };
  }
  const daily = (day === previous.day ? previous.daily : 0) + 1;
  return {
    ...(gardens ? { gardens } : {}),
    rounds: previous.rounds + 1,
    xp: previous.xp + 10 + Math.min(100, Math.floor(score / 10)),
    best: {
      ...previous.best,
      [game]: Math.max(previous.best[game] || 0, score),
    },
    ...(won === undefined
      ? previous.wins
        ? { wins: previous.wins }
        : {}
      : { wins: { ...previous.wins, [game]: (previous.wins?.[game] ?? 0) + Number(won) } }),
    day,
    daily,
    completedDays: previous.completedDays + (daily === 3 ? 1 : 0),
  };
}
// Read and update inside one transaction so simultaneous tabs cannot lose a round.
export function playerProgress(
  round?:
    | {
        game: string;
        score: number;
        won?: boolean;
        stageRecord?: StageRecord;
      }
    | { checkpoint: Checkpoint },
): Promise<Progress> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("x1-arcade-v1", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("player");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction("player", round ? "readwrite" : "readonly");
      const store = tx.objectStore("player");
      let value = emptyProgress;
      const read = store.get("local");
      read.onsuccess = () => {
        value = read.result ?? emptyProgress;
        if (round) {
          try {
            if ("checkpoint" in round) {
              if (!validCheckpoint(round.checkpoint)) throw Error("Invalid checkpoint");
              value = {
                ...value,
                gardens: { version: 1, checkpoint: round.checkpoint, records: value.gardens?.records ?? {} },
              };
            } else value = addRound(value, round.game, round.score, utcDay(), round.won, round.stageRecord);
            store.put(value, "local");
          } catch {
            tx.abort();
          }
        }
      };
      tx.oncomplete = () => {
        db.close();
        resolve(value);
      };
      tx.onabort = () => {
        db.close();
        reject(tx.error || new Error("Storage unavailable"));
      };
    };
  });
}
