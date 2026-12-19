export const domains = [
  "Governance",
  "Identity",
  "Data protection",
  "Vulnerabilities",
  "Monitoring",
  "Resilience",
  "Cloud security",
];
export const profiles = [
  { name: "Harbour · payment network", weights: [10, 20, 12, 10, 10, 28, 10] },
  { name: "Strata · cloud provider", weights: [8, 18, 12, 12, 15, 10, 25] },
  { name: "Lumen · health network", weights: [12, 17, 25, 14, 10, 15, 7] },
];
export const actions = [
  "Set service accountability",
  "Review privileged accounts",
  "Classify and protect records",
  "Prioritise exposed systems",
  "Rehearse alert triage",
  "Exercise restoration",
  "Validate tenant boundaries",
];
export function forecast(profile: number, budget: number, allocation: number[], effect: number) {
  const rows = profiles[profile].weights.map((weight, i) => {
    const spend = allocation[i];
    const benefit = (((weight * effect) / 100) * spend) / (50 + spend);
    return {
      domain: domains[i],
      spend,
      weight,
      benefit,
      residual: weight - benefit,
      action: actions[i],
      level: (4 * spend) / (100 + spend),
    };
  });
  return {
    rows,
    left: budget - allocation.reduce((a, b) => a + b, 0),
    score: rows.reduce((n, r) => n + r.residual, 0),
    level: rows.reduce((n, r) => n + r.level, 0) / rows.length,
  };
}
