export const rooms = [
  [
    "agent",
    "AI Agent Security",
    "Separate untrusted requests from policy and contain delegated tool access.",
  ],
  [
    "model",
    "AI Model & Data Assurance",
    "Validate a synthetic dataset and decide when to promote or roll back a model.",
  ],
  [
    "network",
    "Network Defence",
    "Segment the office, preserve authorised service and recover a quarantined endpoint.",
  ],
  [
    "pipeline",
    "DevSecOps Pipeline",
    "Protect a release from review to monitored rollout and recovery.",
  ],
] as const;
export type RoomId = (typeof rooms)[number][0];
export const remap: Readonly<Record<string, RoomId>> = {
  "threat-model": "agent",
  basics: "agent",
  atlas: "agent",
  oversight: "model",
  assurance: "model",
  executive: "model",
  twins: "network",
  crisis: "network",
  network: "network",
  decision: "pipeline",
  field: "pipeline",
};
export function destination(id: string) {
  return Object.prototype.hasOwnProperty.call(remap, id)
    ? remap[id]
    : rooms.find((r) => r[0] === id)?.[0];
}
