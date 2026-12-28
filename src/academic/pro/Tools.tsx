import { lazy } from "react";
import { useTheme, useTone } from "@/lib/theme";
import { useDesk } from "./shared";
import "../console/console.css";
import "../campus/work.css";
const headings: Record<string, string> = {
  cases: "Case studies",
  guide: "Full learning guide",
  profile: "Advanced assessment",
  governance: "Governance review",
  graph: "Knowledge graph",
  flow: "Data flow map",
  experiment: "AI experiment",
  planner: "Detailed task register",
  assurance: "Assurance Studio",
  workpapers: "Practitioner workpapers",
  matrix: "Risk matrix",
  risk: "Risk analysis",
  executive: "Executive analysis",
  atlas: "Control Atlas",
  bench: "Assessment",
  scope: "Project scope",
  evidence: "Evidence review",
  brief: "Decision brief",
};
const tools = {
  cases: lazy(() => import("../campus/Cases")),
  guide: lazy(() =>
    import("../console/Controls").then((m) => ({ default: m.Learn })),
  ),
  profile: lazy(() =>
    import("../console/Controls").then((m) => ({ default: m.Profile })),
  ),
  governance: lazy(() =>
    import("../console/Controls").then((m) => ({ default: m.Governance })),
  ),
  graph: lazy(() =>
    import("../console/Maps").then((m) => ({ default: m.Knowledge })),
  ),
  flow: lazy(() =>
    import("../console/Maps").then((m) => ({ default: m.DataFlow })),
  ),
  experiment: lazy(() =>
    import("../console/Experiment").then((m) => ({ default: m.Experiment })),
  ),
  planner: lazy(() =>
    import("../console/Planner").then((m) => ({ default: m.Planner })),
  ),
  assurance: lazy(() => import("../console/Assurance")),
  workpapers: lazy(() => import("../enterprise/Practice")),
};
const Risk = lazy(() =>
  import("../console/Risks").then((m) => ({ default: m.RiskDashboard })),
);
const Studio = lazy(() => import("../campus/Studio"));
export default function Tools() {
  const { desk, link, p, message, classic } = useDesk(),
    [theme] = useTheme(),
    tone = useTone(),
    view = desk.slice(5);
  const Tool = Object.prototype.hasOwnProperty.call(tools, view)
    ? tools[view as keyof typeof tools]
    : null;
  return (
    <>
      <div className="line">
        <a
          className="external"
          href={link(view === "guide" ? "learn" : "resources")}
        >
          ← {view === "guide" ? "Course overview" : "Specialist tools"}
        </a>
        {["matrix", "risk", "executive"].includes(view) && (
          <a className="external" href={classic("planner")}>
            Detailed task register →
          </a>
        )}
        {view === "profile" && p.planIssue && message !== p.planIssue && (
          <p role="alert">{p.planIssue}</p>
        )}
      </div>
      <h1>{headings[view] ?? "Specialist tools"}</h1>
      <div className="xc embedded-tool" data-theme={theme} data-scheme={tone}>
        <div className={"xc-stage view-" + view}>
          {Tool ? (
            <Tool />
          ) : view === "matrix" || view === "risk" || view === "executive" ? (
            <Risk view={view} />
          ) : (
            <Studio view={view} />
          )}
        </div>
      </div>
    </>
  );
}
