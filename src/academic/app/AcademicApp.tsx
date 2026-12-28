import { lazy } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { frameworkIds, type Framework } from "../console/editions";
import { consoleProjectKey } from "../console/savedProjects";
import { safeStorage } from "@/lib/storage";
import Professional from "../pro/Professional";
const Resources = lazy(() => import("./LegacyAcademy"));
const paths: Record<string, string> = {
  "": "home",
  explore: "learn",
  "assess-simulate": "assess",
  "implement-plan": "plan",
  "knowledge-graph": "tool-graph",
  frameworks: "frameworks",
};
const views: Record<string, string> = {
  learn: "learn",
  risk: "risks",
  bench: "assess",
  brief: "board",
  evidence: "evidence",
  scope: "scope",
  profile: "tool-profile",
  planner: "tool-planner",
  experiment: "tool-experiment",
  matrix: "tool-matrix",
  graph: "tool-graph",
  governance: "tool-governance",
  assurance: "tool-assurance",
  flow: "tool-flow",
  workpapers: "tool-workpapers",
  atlas: "tool-atlas",
  executive: "tool-executive",
};
export default function AcademicApp() {
  const loc = useLocation(),
    q = new URLSearchParams(loc.search);
  const path = loc.pathname
    .replace(/^\/x1-academic\/?/, "")
    .replace(/\/+$/, "");
  const id = path.startsWith("frameworks/") ? path.split("/")[1] : null;
  const requested = (id ||
    q.get("standard") ||
    q.get("framework") ||
    frameworkIds[0]) as Framework;
  const direct: Record<string, string> = {
    implement: "plan",
    assess: "assess",
    simulate: "risks",
    "risk-register": "risks",
    report: "board",
    "simulate/privacy": "tool-flow",
    standards: "frameworks",
  };
  const simple =
    Object.prototype.hasOwnProperty.call(direct, path) &&
    !loc.hash &&
    [...q.keys()].every((k) =>
      ["standard", "project", "mode", "demo", "engagement"].includes(k),
    );
  if (
    !simple &&
    !Object.prototype.hasOwnProperty.call(paths, path) &&
    !(id && frameworkIds.includes(requested))
  )
    return (
      <Professional>
        <Resources />
      </Professional>
    );
  if (!frameworkIds.includes(requested))
    return (
      <Professional>
        <p role="alert">
          Unknown framework.{" "}
          <a href="/x1-academic/?desk=frameworks">Choose a framework</a>
        </p>
      </Professional>
    );
  const v = q.get("view") || "";
  const desk =
    q.get("area") === "work"
      ? "workspaces"
      : q.get("area") === "cases"
        ? "tool-cases"
        : q.has("coverage") || q.has("goal")
          ? "frameworks"
          : Object.prototype.hasOwnProperty.call(views, v)
            ? views[v]
            : id
              ? "learn"
              : simple
                ? direct[path]
                : paths[path];
  const personal =
    q.has("engagement") ||
    q.get("project") === "personal" ||
    q.get("mode") === "work";
  const demo =
    !personal &&
    (q.get("demo") === "1" ||
      q.get("mode") === "demo" ||
      safeStorage.get(consoleProjectKey(requested)) === "demo");
  if (q.has("classic")) q.set("guide", "1");
  q.set("standard", requested);
  q.set("desk", desk);
  q.set("mode", demo ? "demo" : "work");
  for (const key of ["classic", "view", "demo", "previous", "project"])
    q.delete(key);
  return <Navigate replace to={"/x1-academic/?" + q + loc.hash} />;
}
