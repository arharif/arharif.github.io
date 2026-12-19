// A stable UTC week number lets visitors return to a specific edition.
const span = 604800000;
const origin = Date.UTC(2026, 0, 5);
export const weekOf = (now = Date.now()) => Math.floor((now - origin) / span);
export const weekDate = (w: number) => new Date(origin + w * span).toISOString().slice(0, 10);
export const missions = [
  ["The resilient society", 3, 0, 2, "Protect a public service when a shared dependency fails."],
  ["Trust under pressure", 0, 4, 0, "Follow a chain of trust from authorisation to connectivity."],
  ["Signals and noise", 1, 7, 3, "Distinguish a reliable observation from a misleading pattern."],
  ["Thinking in systems", 5, 2, 1, "Separate a logical constraint from an assumption."],
  ["The limits of automation", 2, 5, 2, "Decide when a human operator should take control."],
  ["Designing for failure", 4, 6, 0, "Build a route that still delivers when conditions change."],
] as const;
export const mission = (w: number) => missions[((w % missions.length) + missions.length) % missions.length];
export const stages = ["Think", "Master", "Play"] as const;
export type Stage = (typeof stages)[number];
export function assignment(w: number, stage: Stage) {
  const [, think, master, play] = mission(w);
  const i = stages.indexOf(stage);
  return { id: [think, master, play][i], path: ["/idea-museum", "/crisis-room", "/arcade-trials"][i] };
}
export function validWeek(input: string | null) {
  const w = Number(input),
    now = weekOf();
  return input !== null && Number.isInteger(w) && w <= now && w >= now - 260 ? w : now;
}
