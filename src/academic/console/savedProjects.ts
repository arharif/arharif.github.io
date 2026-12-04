import { safeStorage } from "@/lib/storage";
import { frameworkIds, type Framework } from "./editions";

export const consoleProjectKey = (framework: Framework) => "x1-academic-console-v1-" + framework;

export function markPersonalProjectSaved(framework: Framework) {
  safeStorage.set(consoleProjectKey(framework) + "-work-saved", new Date().toISOString());
}

export function savedPersonalProjects() {
  return frameworkIds.flatMap((framework) => {
    const key = consoleProjectKey(framework) + "-work";
    const raw = safeStorage.get(key);
    if (!raw || raw.length > 3_000_000) return [];
    try {
      const project = JSON.parse(raw);
      if (project?.framework !== framework || project.demo !== false ||
          typeof project.name !== "string" || !project.name.trim()) return [];
      const savedAt = safeStorage.get(key + "-saved");
      const timestamp = savedAt ? Date.parse(savedAt) : 0;
      return [{ framework, name: project.name, timestamp: Number.isFinite(timestamp) ? timestamp : 0 }];
    } catch {
      return [];
    }
  }).sort((left, right) => right.timestamp - left.timestamp);
}
