import { useState } from "react";
import { safeStorage } from "@/lib/storage";
import { valid } from "@/experiences/cyber/engine";
import {
  actions,
  defaultKeys,
  keyMap,
  keyPrefs,
  validKeys,
} from "./entertainment/controls";
import { schema, slot } from "./puzzleState";
import { destinations as catalog } from "./playverse";
import {
  playerProgress,
  emptyProgress,
  validProgress,
  type Progress,
} from "./progress";

const additional = [slot, "x1:arcade:2048:favorite", "x1:arcade:appearance"];
const allowed = new Set([
  ...additional,
  "x1-arcade-video",
  "x1-arcade-sound",
  "x1-arcade-lite",
  "x1-arcade-daily",
  keyPrefs,
  ...catalog.flatMap((c) => [
    "x1-arcade-started:" + c.key,
    "x1-arcade-favorite:" + c.key,
  ]),
  ...[
    "neon-velocity",
    "x1-racing",
    "x1-platform-adventure",
    "phantom-dash",
    "neon-maze-escape",
  ].map((id) => "x1-arcade-favorite:" + id),
  ...Array.from(
    { length: 18 },
    (_, i) => "x1:cyber-worlds:v1:" + Math.floor(i / 3) + "-" + (i % 3),
  ),
  ...Array.from(
    { length: 18 },
    (_, i) => "x1-arcade-sky:" + Math.floor(i / 2) + ":" + ((i % 2) + 1),
  ),
]);
function check(key: string, s: string) {
  if (!allowed.has(key) || typeof s !== "string" || s.length > 4096)
    return false;
  if (key === slot) return schema.safeParse(JSON.parse(s)).success;
  if (key === "x1:arcade:appearance") return s === "summer" || s === "classic";
  if (key === keyPrefs) return validKeys(JSON.parse(s));
  if (key.startsWith("x1:cyber")) {
    const [i, l] = key.slice(-3).split("-").map(Number),
      v = JSON.parse(s);
    return (
      v &&
      Number.isInteger(v.seed) &&
      v.seed >= 0 &&
      v.seed < 100000 &&
      Number.isInteger(v.best) &&
      v.best >= 0 &&
      v.best < 1000 &&
      valid(i, l, v.moves, v.seed)
    );
  }
  if (key.startsWith("x1-arcade-sky:")) {
    const v = JSON.parse(s),
      stage = Number(key.split(":")[1]);
    return (
      v?.v === 1 &&
      Number.isInteger(v.found) &&
      v.found >= 1 &&
      v.found <= stage + 4 &&
      Number.isInteger(v.hearts) &&
      v.hearts >= 1 &&
      v.hearts <= 4 &&
      Number.isFinite(v.time) &&
      v.time >= 0 &&
      v.time < 86400
    );
  }
  if (key.endsWith("video"))
    return ["performance", "balanced", "high"].includes(s);
  if (key.endsWith("daily"))
    return s.length <= 24 && Number.isFinite(Date.parse(s));
  if (key.includes("started:")) return /^\d{1,15}$/.test(s);
  return s === "1" || s === "0";
}
const snapshot = () =>
  Object.fromEntries(
    [...allowed].flatMap((k) => {
      const v = localStorage.getItem(k);
      return v === null ? [] : [[k, v]];
    }),
  );
type Backup = {
  extension?: 2;
  version: 1;
  data: Record<string, string>;
  progress: Progress;
};
function apply(data: Backup["data"], replaceAll = false) {
  for (const k of allowed) {
    if (Object.prototype.hasOwnProperty.call(data, k))
      localStorage.setItem(k, data[k]);
    // A pre-V7 file cannot know whether these newer saves exist.
    else if (replaceAll || !additional.includes(k)) localStorage.removeItem(k);
  }
}
export function Preferences({ done }: { done: () => void }) {
  const [message, set] = useState("Changes apply to this browser.");
  const [keys, assign] = useState(keyMap);
  const [pending, stage] = useState<Backup | null>(null);
  async function save() {
    try {
      const archive: Backup = {
        version: 1,
        extension: 2,
        data: snapshot(),
        progress: await playerProgress(),
      };
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([JSON.stringify(archive)], { type: "application/json" }),
      );
      a.download = "playverse-local.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      set("Backup created.");
    } catch {
      set("Could not read local data. Your existing saves are unchanged.");
    }
  }
  async function read(file?: File) {
    stage(null);
    if (!file) return;
    try {
      if (file.size > 131072) throw Error();
      const backup = JSON.parse(await file.text());
      if (
        backup.version !== 1 ||
        !validProgress(backup.progress) ||
        !backup.data ||
        typeof backup.data !== "object" ||
        Array.isArray(backup.data) ||
        !Object.keys(backup.data).every((k) => check(k, backup.data[k]))
      )
        throw Error();
      stage(backup);
      set("Backup validated. Replace the Arcade library on this browser?");
    } catch {
      set("Invalid or unsupported backup. No changes made.");
    }
  }
  async function restore(b: Backup) {
    stage(null);
    try {
      const previous = snapshot();
      try {
        apply(b.data, b.extension === 2);
        await playerProgress({ replace: b.progress });
      } catch {
        apply(previous, true);
        throw Error();
      }
      location.reload();
    } catch {
      set("Unable to restore. Check storage space and browser permissions.");
    }
  }
  function store(next: string[]) {
    if (!validKeys(next)) {
      set(
        "Use unique letters, digits, Shift, Space, Enter or arrows. P is reserved for pause.",
      );
      return;
    }
    const raw = JSON.stringify(next);
    safeStorage.set(keyPrefs, raw);
    if (safeStorage.get(keyPrefs) !== raw) {
      set("Storage unavailable.");
      return;
    }
    assign(next);
    set("Controls saved.");
  }
  return (
    <section aria-label="Arcade preferences" className="pv-settings">
      <details>
        <summary>Keyboard controls</summary>
        <p>Focus a binding and press the new key. P pauses the game.</p>
        <div>
          {keys.map((k, i) => (
            <button
              key={i}
              onKeyDown={(e) => {
                if (
                  ["Escape", "Tab"].includes(e.code) ||
                  e.ctrlKey ||
                  e.altKey ||
                  e.metaKey
                )
                  return;
                e.preventDefault();
                store(keys.map((v, j) => (i === j ? e.code : v)));
              }}
            >
              P{i < 6 ? 1 : 2} {actions[i % 6]} · {k.replace(/^Key/, "")}
            </button>
          ))}
          <button onClick={() => store(defaultKeys)}>Default keys</button>
        </div>
      </details>
      <div>
        <button onClick={save}>Export local data</button>
        <label>
          Import backup{" "}
          <input
            type="file"
            accept=".json"
            onChange={(e) => {
              void read(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
        <button
          onClick={() => {
            set(
              "Erase Arcade progress, records, favourites and settings on this browser?",
            );
            stage({
              version: 1,
              extension: 2,
              data: {},
              progress: emptyProgress,
            });
          }}
        >
          Reset Arcade
        </button>
        <button onClick={done}>Done</button>
      </div>
      <p role="status">{message}</p>
      {pending && (
        <div>
          <button onClick={() => restore(pending)}>Confirm replacement</button>
          <button
            onClick={() => {
              stage(null);
              set("Cancelled.");
            }}
          >
            Cancel
          </button>
        </div>
      )}
    </section>
  );
}
