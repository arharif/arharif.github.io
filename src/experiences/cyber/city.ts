export const CITY_NODES = [
  { id: "grid", label: "Power grid", kind: "tank", x: -2.5, z: -1.8, deps: [] },
  {
    id: "gateway",
    label: "City gateway",
    kind: "server",
    x: 0,
    z: -1.8,
    deps: ["grid"],
  },
  {
    id: "network",
    label: "Core network",
    kind: "tower",
    x: 2.5,
    z: -1.8,
    deps: ["gateway"],
  },
  {
    id: "sensor",
    label: "IoT sensor hub",
    kind: "cell",
    x: -2.5,
    z: 1.7,
    deps: ["grid"],
  },
  {
    id: "hospital",
    label: "Hospital services",
    kind: "clinic",
    x: 0,
    z: 1.7,
    deps: ["grid", "network"],
  },
  {
    id: "traffic",
    label: "Traffic control",
    kind: "bank",
    x: 2.5,
    z: 1.7,
    deps: ["network", "sensor"],
  },
] as const;
export type NodeId = (typeof CITY_NODES)[number]["id"];
export type LocalHealth = "operational" | "fault" | "isolated";
export type Health = LocalHealth | "blocked";
export type Action = { kind: "isolate" | "restore"; node: NodeId };
export type CityState = {
  version: 1;
  budget: number;
  maxBudget: number;
  local: Record<NodeId, LocalHealth>;
  history: string[];
};
export type Outcome = "playing" | "won" | "lost";
const ids = CITY_NODES.map((n) => n.id);
export function initialCity(budget = 6): CityState {
  if (!Number.isInteger(budget) || budget < 1 || budget > 20)
    throw new Error("Invalid action budget");
  return {
    version: 1,
    budget,
    maxBudget: budget,
    local: {
      grid: "operational",
      gateway: "fault",
      network: "operational",
      sensor: "fault",
      hospital: "operational",
      traffic: "operational",
    },
    history: [],
  };
}
export function healthAt(state: CityState, id: NodeId): Health {
  if (state.local[id] !== "operational") return state.local[id];
  const node = CITY_NODES.find((n) => n.id === id)!;
  return node.deps.some((dep) => healthAt(state, dep) !== "operational")
    ? "blocked"
    : "operational";
}
export function outcome(state: CityState): Outcome {
  if (ids.every((id) => healthAt(state, id) === "operational")) return "won";
  return state.budget <= 0 ? "lost" : "playing";
}
export function act(
  state: CityState,
  action: Action,
): { state: CityState; message: string; changed: boolean } {
  const deny = (message: string) => ({ state, message, changed: false });
  if (outcome(state) !== "playing")
    return deny("This run has ended. Start a new run.");
  if (!ids.includes(action.node)) return deny("Unknown component.");
  const local = state.local[action.node];
  if (action.kind === "isolate" && local === "isolated")
    return deny("This component is already isolated.");
  if (action.kind === "restore" && local !== "isolated")
    return deny("Isolate a component before restoring it.");
  if (action.kind !== "restore" && action.kind !== "isolate")
    return deny("Unknown action.");
  const next: LocalHealth =
    action.kind === "isolate" ? "isolated" : "operational";
  const label = CITY_NODES.find((n) => n.id === action.node)!.label;
  const message = `${label}: ${next}.`;
  const updated: CityState = {
    ...state,
    budget: state.budget - 1,
    local: { ...state.local, [action.node]: next },
    history: [...state.history, message],
  };
  return { state: updated, message, changed: true };
}
export function parseCity(raw: string | null): CityState | null {
  if (!raw) return null;
  try {
    const s = JSON.parse(raw);
    if (
      s.version !== 1 ||
      !Number.isInteger(s.budget) ||
      !Number.isInteger(s.maxBudget) ||
      s.budget < 0 ||
      s.maxBudget < 1 ||
      s.maxBudget > 20 ||
      s.budget > s.maxBudget ||
      !Array.isArray(s.history) ||
      s.history.length !== s.maxBudget - s.budget ||
      !s.history.every(
        (x: unknown) => typeof x === "string" && x.length <= 200,
      ) ||
      !s.local ||
      !ids.every((id) =>
        ["operational", "fault", "isolated"].includes(s.local[id]),
      )
    )
      return null;
    return {
      version: 1,
      budget: s.budget,
      maxBudget: s.maxBudget,
      local: Object.fromEntries(
        ids.map((id) => [id, s.local[id]]),
      ) as CityState["local"],
      history: s.history.slice(),
    };
  } catch {
    return null;
  }
}
