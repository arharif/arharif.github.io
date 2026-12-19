import { names } from "./editions";
import type { Project } from "./project";
import type { Trace } from "./trace";

type Page = { title: string; metrics: [string, string, string][]; note: string };
export function reportData(project: Project, trace: Trace) {
  const { summary: s, schedule, rows, active } = trace;
  const total = rows.length;
  const ratio = (count: number, base = total) => (base ? count + " / " + base : "N/A");
  const high = active.filter((r) => r.residualLikelihood * r.residualImpact >= 10);
  const hours = project.tasks.reduce((n, t) => n + t.effort, 0);
  const ownersNeeded = s.gaps.filter((c) => !c.owner.trim() || c.owner.trim().toLowerCase() === "unassigned");
  const pages: Page[] = [
    {
      title: "Assessment coverage",
      metrics: [
        ["Rated requirements", ratio(s.scored.length), "Applicable items with a current rating"],
        ["At or above target", ratio(s.met), "Self-assessment against selected targets"],
        ["Current passes", ratio(trace.current.length), "Dated tests with reviewer and reference"],
        ["Supported at target", ratio(trace.supported.length), "At target with a current passing test"],
      ],
      note: total
        ? "X1 ratings range from 0 to 4. Unrated items remain in scope. NIST CSF Tiers are separate."
        : "No applicable items. Review the assessment scope before drawing conclusions.",
    },
    {
      title: "Risk and oversight",
      metrics: [
        ["Active risks", String(active.length), "All recorded risks except closed items"],
        [
          "Inherent to residual",
          active.length ? trace.inherent + " to " + trace.residual : "N/A",
          "Sum of likelihood x impact indices",
        ],
        [
          "High or critical",
          ratio(high.length, active.length),
          "Active risks with a residual score of 10 or more",
        ],
        [
          "Decisions due",
          String(trace.decisions.length),
          "Gaps, findings or failed tests awaiting a response",
        ],
      ],
      note: "Risk scores use two 1-5 scales. Review the highest residual exposures individually. Totals are ordinal indices.",
    },
    {
      title: "Remediation plan",
      metrics: [
        ["Rated gaps", String(s.gaps.length), ownersNeeded.length + " without a control owner"],
        ["Evidence requests", String(trace.requests.length), "Missing, failed, incomplete or stale reviews"],
        [
          "Validated tasks",
          ratio(trace.validated.length, project.tasks.length),
          "Complete tasks with a reviewer and passed test",
        ],
        [
          "Estimated cost",
          project.tasks.length ? "USD " + Math.round(schedule.cost).toLocaleString("en-US") : "N/A",
          project.tasks.length
            ? hours.toLocaleString("en-US") + " planned hours to " + schedule.finish
            : "No tasks scheduled",
        ],
      ],
      note: project.planIssue
        ? "Schedule update failed. Figures reflect the last valid plan. Review the planner before approval."
        : "Cost uses assigned resource rates of USD 95, 110 or 120 per hour. Capacity is eight hours per weekday.",
    },
  ];
  return {
    title: names[project.framework],
    projectName: project.name.replace(/[\u0000-\u001f]/g, " ").trim(),
    stamp: (project.demo ? "FICTIONAL SAMPLE" : "LOCAL ASSESSMENT") + "   /   " + trace.day + " UTC",
    disclaimer: "Self-reported project records. No certification or independent assurance is provided.",
    filename: project.framework + (project.demo ? "-sample" : "") + "-executive",
    pages,
  };
}
