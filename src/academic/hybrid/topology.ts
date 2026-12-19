import { industries, controls } from "../../experiences/industry.ts";

export const systems = [
  [
    ["shop", "office", "queue", "bank", "racks", "cloud"],
    "Alternate clearing",
    "Cloud relay",
    "Accept a limited batch after checking unique receipts.",
    "Retain a second path for merchant instructions.",
    [
      [5, 0],
      [1, 4],
      [4, 3],
    ],
  ],
  [
    ["tank", "plant", "pump", "office", "tank", "tower"],
    "Reserve terminal",
    "Telemetry link",
    "Separate the reserve vessels until operations signs off.",
    "Carry independent readings to the safety console.",
    [
      [5, 1],
      [1, 4],
      [4, 2],
    ],
  ],
  [
    ["cell", "plant", "factory", "office", "cell", "racks"],
    "Spare cell",
    "Control archive",
    "Hold a second line until safety clearance.",
    "Preserve the scheduling and quality history.",
    [
      [0, 4],
      [4, 2],
      [5, 3],
    ],
  ],
  [
    ["tower", "office", "racks", "cloud", "tower", "racks"],
    "Relay tower",
    "Backup core",
    "Extend coverage over a second radio link.",
    "Route priority sessions through a secondary core.",
    [
      [4, 5],
      [5, 3],
      [0, 5],
    ],
  ],
  [
    ["clinic", "office", "clinic", "racks", "office", "cloud"],
    "Downtime desk",
    "Record backup",
    "Keep an independent intake register.",
    "Check sampled records against the last clean copy.",
    [
      [0, 4],
      [4, 1],
      [5, 3],
      [5, 1],
    ],
  ],
  [
    ["cloud", "office", "racks", "store", "racks", "store"],
    "Zone B workers",
    "Replica store",
    "Replay identified jobs on the secondary pool.",
    "Preserve a separate versioned replica.",
    [
      [1, 4],
      [4, 5],
      [3, 5],
    ],
  ],
] as const;
export type Kind = (typeof systems)[number][0][number];
export type Health = "Online" | "Degraded" | "Disrupted" | "Standby" | "At risk" | "Restricted" | "On hold";
export interface NetworkState {
  sector: number;
  demand?: number;
  fault: number;
  flow: number;
  alternate: boolean;
  restored: boolean;
  hold: boolean;
}
export function topology({ sector, fault, flow, alternate, restored, hold }: NetworkState) {
  const [kinds, backup, support, backupRole, supportRole, extra] = systems[sector];
  const m = industries[sector];
  const links: number[][] = [[0, 1], [1, 2], [2, 3], ...extra.map((pair) => [...pair])];
  const labels = [...m.systems, backup, support];
  const roles = [...m.roles, backupRole, supportRole];
  const nodes = kinds.map((kind, i) => {
    const spare = i >= 4;
    const status: Health = spare
      ? alternate
        ? "Online"
        : "Standby"
      : restored || i < fault
        ? "Online"
        : i > fault
          ? "At risk"
          : hold
            ? "On hold"
            : flow === 0
              ? "Disrupted"
              : alternate
                ? "Restricted"
                : "Degraded";
    const load = spare ? (alternate ? flow : 0) : restored || i < fault ? 100 : flow;
    return {
      kind,
      label: labels[i],
      id: "S" + (sector + 1) + "-0" + (i + 1),
      role: roles[i],
      status,
      load,
      control: controls[[0, 1, 2, 3, 2, 3][i]],
      inputs: links.filter(([, to]) => to === i).map(([from]) => labels[from]),
      outputs: links.filter(([from]) => from === i).map(([, to]) => labels[to]),
    };
  });
  return { nodes, links };
}
export type Graph = ReturnType<typeof topology>;
export const colours: Record<Health, string> = {
  Online: "#43f5ce",
  Degraded: "#ffbb54",
  Disrupted: "#ff7886",
  Standby: "#bdc9d8",
  "At risk": "#ffd488",
  Restricted: "#ffbb54",
  "On hold": "#ff8799",
};
