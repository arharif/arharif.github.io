export const areas = {
  academic: ["Master", "X1 Academic", "/x1-academic"],
  insights: ["Think", "X1 Insights & Innovation", "/insights-innovation"],
  games: ["Play", "X1 Arcade", "/games"],
  field: ["Think · Master · Play", "X1 Universe", "/"],
} as const;

function entry(
  path: string,
  area: keyof typeof areas,
  title: string,
  description: string,
  guide: string,
  terms: string[],
) {
  return {
    path: "/" + path,
    id: path,
    area,
    title,
    description,
    guide,
    terms,
    art: area === "field" ? "academic" : area,
  };
}
export const routes = [
  entry(
    "crisis-room",
    "academic",
    "Crisis Room",
    "Lead a fictional incident team through containment, communication and recovery.",
    "Start untimed. Compare the impact of each decision with the service deadline, then inspect the six-part debrief.",
    ["ransomware", "incident response", "crisis", "outage"],
  ),
  entry(
    "evidence-passport",
    "academic",
    "Evidence Passport",
    "Trace evidence across control references and plan the next review.",
    "Choose a record, check its scope and review dates, then open the matching assessment. A link indicates potential relevance only.",
    ["passport", "map evidence", "control mapping"],
  ),
  entry(
    "industry-twins",
    "academic",
    "Industry Digital Twins",
    "Interrupt a service in six fictional industries and compare recovery paths.",
    "Select a component on the map. Compare baseline recovery against failover and check the service objective.",
    ["digital twin", "industry twins", "dependency map"],
  ),
  entry(
    "boardroom",
    "academic",
    "Executive Boardroom",
    "Allocate a security budget and challenge its assumptions.",
    "Choose an organisation, adjust spending and pin a comparison before exporting the decision memo.",
    ["investment", "security budget", "boardroom"],
  ),
  entry(
    "idea-museum",
    "insights",
    "Idea Museum",
    "Explore six illustrated exhibitions on trust, intelligence and human decisions.",
    "Choose an exhibition and move through its three chapters. Each closing question leads to a paired debate.",
    ["museum", "exhibition", "architecture of trust"],
  ),
  entry(
    "observatory",
    "insights",
    "Research Observatory",
    "Experiment with synthetic data, classification errors and distribution shift.",
    "Increase the decision threshold and compare missed detections with false alerts. Check the holdout results before drawing conclusions.",
    ["observatory", "experiment", "generalisation", "class imbalance", "false positive"],
  ),
  entry(
    "counterargument",
    "insights",
    "Counterargument",
    "Consider competing claims and keep a personal reflection on this device.",
    "Read both cases, follow their sources and write what evidence would change your mind. Saving is optional.",
    ["debate", "counterargument", "reflections"],
  ),
  entry(
    "arcade-trials",
    "games",
    "Arcade Trials",
    "Solve Network Architect, Logic Chamber, City Guardian and Memory Matrix.",
    "Choose a trial. Use Tab and Enter or tap the controls. Pause hides the board. Memory Matrix has an untimed study option. Sound is off by default.",
    ["trials", "logic chamber", "city guardian", "memory matrix", "network architect", "accessible games"],
  ),
  entry(
    "world-tour",
    "games",
    "World Tour",
    "Explore five connected worlds, 20 AI Guardian missions and the original cyber challenges.",
    "Select a destination, choose a stage and play. Use Legacy Trials for the original crest challenges.",
    ["world tour", "worlds", "unlock", "cyber city guardian", "network architect", "packet courier", "logic chamber", "resilience rescue", "memory matrix"],
  ),
  entry(
    "field-missions",
    "field",
    "Field Missions",
    "Take a weekly journey through an exhibition, a crisis and a puzzle.",
    "Follow the three links and complete their objectives. Progress stays on this device. A new mission opens each Monday at 00:00 UTC.",
    ["weekly", "field mission", "archive"],
  ),
];
export type Destination = (typeof routes)[number];
export const routeFor = (path: string) => routes.find((r) => r.path === path.replace(/\/+$/, ""));
