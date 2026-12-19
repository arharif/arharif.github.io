import { CITY_NODES, act, initialCity, healthAt, outcome } from "./city.ts";
export const worlds = [
  "Cyber City",
  "Forgotten Library",
  "Space Station",
  "Quantum Laboratory",
  "Lost Civilization",
];
export const titles = [
  "Cyber City Guardian",
  "Network Architect",
  "Packet Courier",
  "Logic Chamber",
  "Resilience Rescue",
  "Memory Matrix",
];
export const home = [0, 0, 2, 3, 4, 1];
export const art = [0, 1, 3, 2, 5, 4];
export const emblems = [
  "City sentinel",
  "Bridge builder",
  "Orbit runner",
  "Gate keeper",
  "Sun keeper",
  "Archivist",
];
export const goals = [
  "Bring every city service online.",
  "Connect all nine zones through a filtered gateway.",
  "Deliver the entire queue before its deadlines.",
  "Open every lock in the quantum vault.",
  "Keep priority services supplied through the outage.",
  "Rebuild the lost inscription from memory.",
];
export const guide = [
  "Tap a fault to isolate it, then tap again to restore. Blocked sites recover when their suppliers return. Taking healthy sites offline also costs actions. Start with the gateway.",
  "Each tap rotates one pipe clockwise. Match both ends to carry power from 1. Tap the centre to install a filter. The first row must connect to the bottom only via that filter. Numbers run left to right, then down.",
  "Choose a lane for the first packet. Each dispatch advances one tick. The express lane takes one tick and needs a recharge tick. The other lanes take two or three ticks. Deadlines include travel. Reserve express for urgent traffic.",
  "Tap A, B or C to flip a bit. Submit when both gate outputs match the target pair in order. AND needs both bits. OR needs either. XOR needs exactly one. A wrong submission spends one attempt.",
  "Select sites to assign reserve power, then advance one shift. Cover every star without overloading the reserve. Meet the total service target too. Reassign after each shift as priorities change.",
  "Study the named symbols for as long as you need. Hide the pattern, then tap the tiles in the requested order. A wrong tile costs one life. The last stage starts with the second symbol and ends with the first.",
];
export const lesson = [
  "Upstream recovery restores multiple dependants. Avoid taking healthy services offline.",
  "A single filtered crossing separates trust zones. A bypass defeats the filter.",
  "Short queues can still miss deadlines. Protect fast capacity for urgent traffic.",
  "Solve one gate first, then check how its shared bit affects the next gate.",
  "Serving every priority site first protects the recovery objective. Use spare capacity for other sites.",
  "Group symbols in pairs before reversing or shifting the sequence.",
];
export type Cell = { name: string; detail: string; on: boolean; mask?: number };
const cell = (
  name: string,
  detail: string,
  on = false,
  mask?: number,
): Cell => ({ name, detail, on, mask });
const rotate = (m: number) => ((m << 1) & 15) | (m >> 3);
export const glyphs = ["Moon", "Flame", "Crown", "Leaf", "Star", "Wave"];
export function run(g: number, l: number, moves: number[], seed = 0) {
  let cells: Cell[] = [],
    links: number[][] = [],
    info = "",
    meter = "",
    feedback = "",
    extra = "",
    won = false,
    lost = false,
    progress = 0,
    bonus = 0;
  const n = moves.length;
  if (g === 0) {
    let s = initialCity([6, 7, 8][l]);
    if (l) s.local.grid = "fault";
    if (l === 2) s.local.network = "fault";
    for (const i of moves) {
      const node = CITY_NODES[i].id;
      const r = act(s, {
        node,
        kind: s.local[node] === "isolated" ? "restore" : "isolate",
      });
      s = r.state;
      feedback = r.message;
    }
    cells = CITY_NODES.map(({ label, id, deps }, i) => {
      const h = healthAt(s, id);
      for (const d of deps)
        links.push([CITY_NODES.findIndex((c) => c.id === d), i]);
      return cell(
        label,
        h === "blocked"
          ? "Needs " +
              deps.filter((d) => healthAt(s, d) !== "operational").join(" + ")
          : h,
        h === "operational",
      );
    });
    meter = s.budget + " actions left";
    won = outcome(s) === "won";
    lost = outcome(s) === "lost";
    info =
      "Grid → Gateway → Network → Hospital. Traffic needs both network and sensors.";
    progress = cells.filter((c) => c.on).length / 6;
    bonus = s.budget;
  } else if (g === 1) {
    // N E S W ports. The middle column is the only bridge between rows.
    const masks = [2, 14, 8, 2, 15, 8, 2, 11, 8];
    for (let i = 0; i < 9; i++)
      if (i !== 4)
        for (let j = 0; j < (i * 3 + 1 + l) % 4; j++)
          masks[i] = rotate(masks[i]);
    let filter = false;
    for (const i of moves) {
      if (i === 4) filter = !filter;
      else masks[i] = rotate(masks[i]);
    }
    const power = new Set([0]);
    for (let i = 0; i < 9; i++)
      for (const [d, b, o] of [
        [1, 2, 8],
        [3, 4, 1],
      ])
        if ((d !== 1 || i % 3 !== 2) && masks[i] & b && masks[i + d] & o)
          links.push([i, i + d]);
    for (const i of power)
      for (const [a, b] of links) {
        if (a === i) power.add(b);
        if (b === i) power.add(a);
      }
    const bypass = links.some(([a, b]) => b - a === 3 && a % 3 !== 1);
    cells = masks.map((m, i) =>
      cell(
        i === 4 ? "Gateway" : "Zone " + (i + 1),
        i === 4
          ? filter
            ? "Filtered"
            : "Unfiltered"
          : [1, 2, 4, 8].map((b, j) => (m & b ? "NESW"[j] : "")).join("") +
              (power.has(i) ? " • live" : ""),
        power.has(i),
        m,
      ),
    );
    bonus = [19, 16, 13][l] - n;
    meter = bonus + " moves left";
    info =
      power.size +
      "/9 powered · " +
      (filter ? "Filter installed" : "Install filter at 5") +
      (bypass ? " · Bypass detected" : "");
    won = power.size === 9 && filter && !bypass;
    lost = bonus <= 0;
    progress = (power.size + Number(filter)) / 10;
  } else if (g === 2) {
    const queue = [
      [3, 1, 3, 1],
      [1, 3, 2, 1, 3, 1],
      [3, 1, 2, 1, 2, 1, 3, 1],
    ][l];
    const free = [0, 0, 0];
    let good = 0;
    for (const [t, i] of moves.entries()) {
      const arrival = Math.max(t, free[i]) + i + 1;
      free[i] = arrival + (i === 0 ? 1 : 0);
      lost = arrival > t + queue[t];
      feedback =
        "Packet " +
        (t + 1) +
        " arrived at " +
        arrival +
        " · due " +
        (t + queue[t]);
      if (!lost) good++;
    }
    cells = ["Express", "Relay", "Freight"].map((name, i) =>
      cell(
        name,
        "ETA " +
          (Math.max(n, free[i]) + i + 1) +
          " · " +
          (free[i] > n ? "busy" : "ready"),
        free[i] <= n,
      ),
    );
    progress = good / queue.length;
    won = good === queue.length;
    meter = "Tick " + n + " · " + good + "/" + queue.length + " delivered";
    info =
      "Deadlines in dispatch order · " +
      (queue
        .slice(n)
        .map((v, i) => n + i + v)
        .join(" → ") || "Queue closed");
    bonus = moves.filter((i) => i === 2).length;
  } else if (g === 3) {
    let bits = [0, 0, 0],
      k = 0,
      lives = 3 - l;
    const pairs = [
      [1, 3],
      [2, 1, 3],
      [3, 0, 2, 1],
    ][l];
    const read = () =>
      2 * (bits[0] ^ bits[1]) +
      (l === 0 ? bits[1] | bits[2] : bits[1] & bits[2]);
    for (const i of moves)
      if (i < 3) bits[i] ^= 1;
      else if (read() === pairs[k]) {
        k++;
        feedback = "Lock " + k + " opened.";
      } else {
        lives--;
        feedback = "Mismatch. Check both outputs.";
      }
    cells = bits.map((b, i) => cell("ABC"[i], b ? "1 · On" : "0 · Off", !!b));
    links = [
      [0, 1],
      [1, 2],
    ];
    extra = "Submit bits";
    const bin = (v: number) => v.toString(2).padStart(2, "0");
    info =
      "A XOR B · B " +
      (l ? "AND" : "OR") +
      " C → " +
      bin(read()) +
      "  /  Target " +
      (k === pairs.length ? "met" : bin(pairs[k]));
    meter = k + "/" + pairs.length + " locks · " + lives + " lives";
    won = k === pairs.length;
    lost = !lives;
    progress = k / pairs.length;
    bonus = lives;
  } else if (g === 4) {
    let k = 0,
      score = 0,
      used = 0;
    const on = new Set<number>(),
      rounds = 3 + l,
      cost = [3, 2, 2, 1, 1, 3],
      limit = 7 - l,
      target = [10, 12, 13][l];
    const priorities = [
      [0, 3],
      [1, 2],
      [5, 4],
      [0, 1],
      [2, 5],
    ];
    for (const i of moves)
      if (i === 6) {
        lost = used > limit || !priorities[k].every((v) => on.has(v));
        feedback =
          used > limit
            ? "Reserve overloaded."
            : lost
              ? "An essential site lost power."
              : "Shift secured · " + on.size + " sites served.";
        if (!lost) score += on.size;
        k++;
        on.clear();
        used = 0;
      } else if (on.has(i)) {
        on.delete(i);
        used -= cost[i];
      } else {
        on.add(i);
        used += cost[i];
      }
    cells = ["Clinic", "Wells", "Radio", "Docks", "Shelter", "Rail"].map(
      (s, i) =>
        cell(
          (priorities[k]?.includes(i) ? "★ " : "") + s,
          cost[i] + " MW · " + (on.has(i) ? "On" : "Off"),
          on.has(i),
        ),
    );
    meter =
      "Shift " +
      Math.min(k + 1, rounds) +
      "/" +
      rounds +
      " · " +
      used +
      "/" +
      limit +
      " MW";
    info =
      "Supply both ★ sites each shift. Total sites served " +
      score +
      "/" +
      target +
      ".";
    extra = "Advance shift";
    progress = Math.min(1, score / target);
    won = k === rounds && score >= target && !lost;
    lost ||= k === rounds && !won;
    bonus = score;
  } else {
    let v = seed + 143 + l * 41;
    const pattern = Array.from({ length: 4 + l * 2 }, () => {
      v = (v * 16807) % 2147483647;
      return v % 6;
    });
    const order =
      l === 1
        ? [...pattern].reverse()
        : l === 2
          ? [...pattern.slice(1), pattern[0]]
          : pattern;
    let k = 0,
      lives = 3 - l;
    for (const i of moves.slice(1))
      if (order[k] === i) {
        k++;
        feedback = "Matched " + k + " of " + order.length;
      } else {
        lives--;
        feedback = "Try that position again.";
      }
    cells = glyphs.map((s, i) =>
      cell(s, n ? "Recall" : "Observe", n > 1 && moves[n - 1] === i),
    );
    extra = n ? "" : "Hide pattern";
    meter = k + "/" + order.length + " matched · " + lives + " lives";
    info =
      ["Forward", "Reverse", "Shift left"][l] +
      " · " +
      (n
        ? order
            .slice(0, k)
            .map((i) => glyphs[i])
            .join(" → ") || "Choose the first symbol"
        : pattern.map((i) => glyphs[i]).join(" → "));
    progress = k / order.length;
    won = k === order.length;
    lost = !lives;
    bonus = lives;
  }
  const status = won ? "won" : lost || n >= 100 ? "lost" : "playing";
  return {
    cells,
    links,
    extra,
    info,
    meter,
    feedback,
    progress,
    status,
    score: won ? 100 * (l + 1) + bonus * 10 + Math.max(0, 60 - n) : 0,
  };
}
export function valid(g: number, l: number, m: number[], seed: number) {
  if (!Array.isArray(m) || m.length > 100) return false;
  for (let i = 0; i < m.length; i++) {
    const r = run(g, l, m.slice(0, i), seed);
    if (
      r.status !== "playing" ||
      !Number.isInteger(m[i]) ||
      m[i] < 0 ||
      m[i] >= r.cells.length + Number(!!r.extra) ||
      (g === 5 && !i && m[i] !== 6)
    )
      return false;
  }
  return true;
}
