import {isOpenRisk} from "../workspace/risk.ts";
import { today } from "../studio/model";
import { inherentScore, residualScore, type RiskRecord } from "../workspace/risk";
import { plan, riskControls, stats, type Project } from "./project";
import { decisionState, reviewState, taskValidated } from "./review";

export function traceProject(project: Project, day = today()) {
  const summary = stats(project);
  const schedule = plan(project.tasks, project.start);
  const risksById = new Map<string, RiskRecord[]>();
  for (const risk of project.risks) {
    for (const id of new Set(riskControls(risk.controls).map((id) => id.toUpperCase()))) {
      const list = risksById.get(id) ?? [];
      list.push(risk);
      risksById.set(id, list);
    }
  }
  const linkedRisks = (id: string) => risksById.get(id.toUpperCase()) ?? [];
  const rows = summary.applicable.map((control) => {
    const risks = linkedRisks(control.id);
    const gap = control.current === null ? null : Math.max(0, control.target - control.current);
    // A generated work package represents all gaps in its group even when
    // the bounded list of explicit task source IDs is full.
    const tasks = schedule.rows.filter(
      ({ task }) =>
        task.sourceIds.includes(control.id) ||
        (gap && task.id === "remediation:" + project.framework + ":" + control.group),
    );
    const exposure = Math.max(0, ...risks.filter((r) => isOpenRisk(r)).map(residualScore));
    const review = reviewState(control, day);
    const decision = decisionState(control, day);
    const needsDecision =
      Boolean(gap || control.finding.trim() || review === "Failed") &&
      (decision === "Pending" || decision === "Incomplete");
    return { control, risks, tasks, exposure, gap, review, decision, needsDecision };
  });
  // Keep the POA&M and Excel roadmap in sync, including group overflow.
  const taskRisks = new Map<string, Set<string>>();
  for (const { task } of schedule.rows) {
    const ids = task.sourceIds.flatMap(id => linkedRisks(id).map(risk => risk.id));
    taskRisks.set(task.id, new Set(ids));
  }
  for (const { risks, tasks } of rows) {
    for (const { task } of tasks) {
      for (const risk of risks) taskRisks.get(task.id)?.add(risk.id);
    }
  }
  const linkedTaskRisks = (taskId: string) => Array.from(taskRisks.get(taskId) ?? []);
  const current = rows.filter((r) => r.review === "Current pass");
  const requests = rows.filter((r) => r.review !== "Current pass" && r.review !== "Document review");
  const active = project.risks.filter((r) => isOpenRisk(r));
  return {
    day,
    summary,
    schedule,
    linkedRisks,
    linkedTaskRisks,
    rows,
    requests,
    current,
    supported: current.filter((r) => r.gap === 0),
    decisions: rows.filter((r) => r.needsDecision),
    validated: schedule.rows.filter((row) => taskValidated(row.task)),
    active,
    inherent: active.reduce((n, r) => n + inherentScore(r), 0),
    residual: active.reduce((n, r) => n + residualScore(r), 0),
  };
}
export type Trace = ReturnType<typeof traceProject>;
