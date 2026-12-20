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
    | { checkpoint: Checkpoint } | { replace:Progress },
): Promise<Progress> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("x1-arcade-v1", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("player");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      if(!db.objectStoreNames.contains("player")){db.close();reject(new Error("Unknown Arcade database"));return}
      const tx = db.transaction("player", round ? "readwrite" : "readonly");
      const store = tx.objectStore("player");
      let value = emptyProgress;
      const read = store.get("local");
      read.onsuccess = () => {
        value=read.result??emptyProgress
        if(round&&"replace" in round){
          if(!validProgress(round.replace)){tx.abort();return}
          value=round.replace
          store.put(value,"local");return
        }
        if(!validProgress(value)){tx.abort();return}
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

export function validProgress(value:unknown):value is Progress{
 if(!value||typeof value!=="object")return false
 const s=value as Progress
 const natural=(n:number)=>Number.isSafeInteger(n)&&n>=0&&n<=1e9
 const records=(r:Record<string,number>)=>r&&typeof r==="object"&&!Array.isArray(r)&&Object.keys(r).length<=150&&Object.entries(r).every(([key,n])=>/^[a-z0-9-]{1,60}$/.test(key)&&natural(n))
 if(![s.rounds,s.xp,s.daily,s.completedDays].every(natural)||typeof s.day!=="string"||!/^($|\d{4}-\d\d-\d\d$)/.test(s.day)||!records(s.best)||(s.wins!==undefined&&!records(s.wins)))return false
 if(s.gardens===undefined)return true
 const g=s.gardens
 return !!g&&g.version===1&&(g.checkpoint===undefined||validCheckpoint(g.checkpoint))&&!!g.records&&typeof g.records==="object"&&Object.entries(g.records).every(([id,r])=>!!r&&/^[0-2]$/.test(id)&&r.stage===Number(id)&&Number.isInteger(r.stars)&&r.stars>=1&&r.stars<=3&&Number.isFinite(r.seconds)&&r.seconds>0&&r.seconds<=86400)
}
