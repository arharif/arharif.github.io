export const settings = {
  failover: ["Failover time", "min", 0, 90, 1],
  validation: ["Service validation", "min", 0, 60, 1],
  backlog: ["Queue at restart", "items", 0, 12000, 100],
  arriving: ["Incoming work", "items/min", 0, 500, 10],
  capacity: ["Processing capacity", "items/min", 10, 800, 10],
  tolerance: ["Time limit", "min", 5, 240, 5],
} as const;
export type Lever = keyof typeof settings;
export type Scenario = Record<Lever, number>;
export const baseline: Scenario = {failover: 20, validation: 10, backlog: 3600, arriving: 200, capacity: 300, tolerance: 60};

export function readScenario(params: URLSearchParams): Scenario {
  const result = {...baseline};
  for (const key of Object.keys(settings) as Lever[]) {
    const raw = params.get(key);
    if (!raw || !/^\d{1,5}$/.test(raw)) continue;
    const value = Number(raw);
    const [, , min, max, step] = settings[key];
    if (value >= min && value <= max && (value - min) % step === 0) result[key] = value;
  }
  return result;
}

export function recovery(s: Scenario) {
  const restart = s.failover + s.validation;
  const spare = s.capacity - s.arriving;
  const drain = spare < 0 || (spare === 0 && s.backlog > 0)
    ? null : s.backlog === 0 ? 0 : Math.ceil(s.backlog / spare);
  const total = drain === null ? null : restart + drain;
  const margin = total === null ? null : s.tolerance - total;
  const action = margin === null ? "Add capacity or divert arrivals before restarting the queue."
    : margin >= 0 ? "Rehearse the cutover. Record timestamps, check for duplicate items and reconcile the final count."
    : restart >= s.tolerance ? "Shorten failover or validation before increasing throughput."
    : "Test at least " + (s.arriving + Math.ceil(s.backlog / (s.tolerance - restart))) + " items/min of sustained capacity, or reduce the starting queue.";
  return {restart, drain, total, margin, action};
}
