// 4 by 4 courier boards. Each layout has a known safe path containing both checks.
const paths = [
  [12, 8, 4, 5, 9, 10, 6, 2, 3],
  [12, 13, 14, 10, 9, 5, 1, 2, 3],
  [12, 8, 9, 13, 14, 15, 11, 7, 3],
  [12, 8, 4, 0, 1, 5, 6, 7, 3],
  [12, 13, 9, 8, 4, 5, 6, 2, 3],
];
export function adjacent(a: number, b: number) {
  return (
    Math.abs((a % 4) - (b % 4)) +
      Math.abs(Math.floor(a / 4) - Math.floor(b / 4)) ===
    1
  );
}
export function relay(i: number) {
  const rotate = (n: number) => (n % 4) * 4 + 3 - Math.floor(n / 4);
  const path = paths[Math.floor(i / 4)].map((n) => {
    for (let turn = 0; turn < i % 4; turn++) n = rotate(n);
    return n;
  });
  const walls = Array.from({ length: 16 }, (_, n) => n).filter(
    (n) => !path.includes(n),
  );
  const first = path[2 + (i % 2)],
    second = path[5 + ((i + 1) % 2)];
  return {
    start: path[0],
    first,
    second,
    end: path[8],
    blocked: walls.filter((_, j) => (j + i) % 3 !== 0),
  };
}
export function checkRoute(i: number, trail: number[]) {
  const map = relay(i);
  if (!trail.length || trail[0] !== map.start) return "Start at the marker.";
  for (const [j, cell] of trail.entries()) {
    if (cell < 0 || cell > 15 || !Number.isInteger(cell))
      return "Outside the map.";
    if (map.blocked.includes(cell)) return "That crossing is closed.";
    if (j && !adjacent(trail[j - 1], cell))
      return "Move one square vertically or horizontally.";
    if (trail.indexOf(cell) !== j)
      return "This route cannot cross itself. Undo a step.";
    if (cell === map.second && !trail.slice(0, j).includes(map.first))
      return "Collect the first record before checking the second.";
    if (cell === map.end && !trail.slice(0, j).includes(map.second))
      return "Visit both records before returning to the witness.";
    if (cell === map.end && j !== trail.length - 1)
      return "The route is complete.";
  }
  return "";
}
