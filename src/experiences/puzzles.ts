export const trials = ["Network Architect", "Logic Chamber", "City Guardian", "Memory Matrix"];
export const rules = [
  "Rotate each junction clockwise until every relay connects to the top-left power source. A line needs a matching port on its neighbour. Lit tiles carry power.",
  "Light every panel. Pressing a switch flips that panel and its immediate neighbours above, below, left and right. A second press reverses it.",
  "Assign crews to meet the service target within your reserve. Each service needs its full crew. The hospital also needs water. Transit needs power. Withdraw a crew to reallocate it.",
  "Study the numbered locations, then hide the pattern and select them in order from 1. An error reveals the pattern for another attempt. Study time is unlimited.",
];
export const rotate = (tile: number) => ((tile << 1) & 15) | (tile >> 3);
const ports = [1, 2, 4, 8];
function neighbour(i: number, d: number, n: number) {
  const j = i + [-n, 1, n, -1][d];
  return j >= 0 && j < n * n && (!(d % 2) || Math.floor(i / n) === Math.floor(j / n)) ? j : -1;
}
export function network(n: number) {
  const path = Array.from({ length: n * n }, (_, i) => (Math.floor(i / n) % 2 ? i + n - 1 - 2 * (i % n) : i));
  return path.map((_, i) =>
    ports.reduce((mask, p, d) => {
      const j = neighbour(i, d, n);
      return j >= 0 && Math.abs(path.indexOf(i) - path.indexOf(j)) === 1 ? mask | p : mask;
    }, 0),
  );
}
export function powered(board: number[], n: number) {
  const on = new Set([0]);
  for (const i of on)
    ports.forEach((p, d) => {
      const j = neighbour(i, d, n);
      if (board[i] & p && board[j] & ports[(d + 2) % 4]) on.add(j);
    });
  return on;
}
export function flip(board: number[], i: number, n: number) {
  const affected = ports.map((_, d) => neighbour(i, d, n));
  return board.map((v, j) => (j === i || affected.includes(j) ? 1 - v : v));
}
export const services = ["Water", "Power", "Hospital", "Transit", "Radio"];
export const cities = [
  { cost: [2, 2, 2, 1, 1], points: [2, 3, 6, 3, 1], budget: 5, goal: 9 },
  { cost: [2, 3, 3, 2, 2], points: [3, 3, 5, 7, 2], budget: 7, goal: 13 },
  { cost: [3, 3, 3, 2, 1], points: [4, 5, 9, 7, 2], budget: 9, goal: 18 },
];
export function cityStatus(board: number[], stage: number) {
  const city = cities[stage];
  const full = board.map((v, i) => v === city.cost[i]);
  const on = full.map((v, i) => v && (i === 2 ? full[0] : i === 3 ? full[1] : true));
  return {
    on,
    left: city.budget - board.reduce((a, b) => a + b, 0),
    score: on.reduce((s, v, i) => s + (v ? city.points[i] : 0), 0),
  };
}
export function initial(id: number, stage: number, seed: number) {
  const n = stage + 3;
  let x = seed;
  const random = (m: number) => {
    x = (Math.imul(1664525, x) + 1013904223) >>> 0;
    return Math.floor((x * m) / 4294967296);
  };
  if (id === 0) {
    const solved = network(n);
    return solved.map((v, i) => {
      let steps = i ? random(4) : 1;
      while (steps-- > 0) v = rotate(v);
      return v;
    });
  }
  if (id === 1) {
    const solved = Array<number>(n * n).fill(1);
    let board = solved;
    for (let j = 0; j < stage * 3 + 2; j++) board = flip(board, random(board.length), n);
    return board.every(Boolean) ? flip(board, 0, n) : board;
  }
  if (id === 2) return services.map(() => 0);
  const board = Array<number>(n * n).fill(0);
  const free = board.map((_, i) => i);
  for (let j = 1; j <= 4 + stage * 2; j++) board[free.splice(random(free.length), 1)[0]] = j;
  return board;
}
