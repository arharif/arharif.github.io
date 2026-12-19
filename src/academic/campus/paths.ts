import designs from "./framework-designs.json";
import { editions, type Framework } from "../console/editions";
export const base = "/x1-academic";
export const studios = Object.fromEntries(
  designs.frameworks.map((d) => [d.id, d]),
) as Record<Framework, (typeof designs.frameworks)[number]>;
export const image = (id: Framework | number) =>
  "/art/campus/" + (typeof id === "number" ? id : studios[id].tile) + ".webp";
export function coverage(f: Framework) {
  return ["dora", "gdpr", "eu-ai-act"].includes(f)
    ? "Selected articles"
    : f === "itgc"
      ? "Illustrative workpapers"
      : f === "soc-2"
        ? "Readiness workpapers"
        : "Assessment catalogue";
}
export const audience: Record<Framework, string> = {
  "nist-csf-2": "Security leaders",
  "nist-800-53": "Control engineers",
  "iso-27001": "ISMS managers",
  "pci-dss": "Payment teams",
  itgc: "IT auditors",
  "soc-2": "Service providers",
  "iso-22301": "Continuity leads",
  dora: "Financial entities",
  gdpr: "Privacy teams",
  "nist-ai-rmf": "ML teams",
  "eu-ai-act": "AI governance leads",
};
export const stages = [
  ["Learn", "learn"],
  ["Scope", "scope"],
  ["Assess", "bench"],
  ["Validate", "evidence"],
  ["Plan", "planner"],
  ["Report", "brief"],
] as const;
export function go(
  f: Framework,
  v: string,
  mode?: "demo" | "work",
  id?: string,
) {
  const path =
    v === "learn"
      ? "explore"
      : v === "planner"
        ? "implement-plan"
        : "assess-simulate";
  return (
    base +
    "/" +
    path +
    "?standard=" +
    f +
    "&view=" +
    v +
    (mode === "demo" ? "&demo=1" : mode === "work" ? "&project=personal" : "") +
    (id ? "&item=" + encodeURIComponent(id) : "")
  );
}
export function catalogueEntry(id: Framework) {
  const e = editions[id],
    s = studios[id];
  return {
    id,
    title: s.title,
    group: s.group,
    summary: e.description,
    keywords: [
      e.name,
      e.edition,
      e.category,
      s.studio,
      audience[id],
      coverage(id),
    ],
  };
}
