import { parseProject, type Project } from "./project";

// Keep the exact earlier bytes, including fields unknown to this release.
// Retain one generation per workspace. Never sweep unrelated browser keys.
export const checkpointKey = (slot: string) => "x1:recovery:1:" + slot;
export function checkpoint(slot: string, expected: string | null) {
  const raw = localStorage.getItem(slot);
  if (raw !== expected)
    throw Error("The saved copy changed. Reload before replacing it.");
  if (raw === null) return;
  parseProject(raw);
  const key = checkpointKey(slot);
  localStorage.setItem(key, raw);
  if (localStorage.getItem(key) !== raw || localStorage.getItem(slot) !== raw)
    throw Error("Recovery copy could not be verified. Replacement cancelled.");
}
export function preview(p: Project) {
  return [
    p.name,
    p.risks.length + " risks",
    (p.engagement?.tasks.length ?? 0) + " tickets",
    Object.keys(p.findings?.entries ?? {}).length + " assessment entries",
  ].join(" · ");
}
export function exportRaw(raw: string, name: string) {
  const url = URL.createObjectURL(
    new Blob([raw], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = name + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
