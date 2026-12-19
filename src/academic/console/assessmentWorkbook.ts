import { cases, catalogue, names } from "./catalogue";
import { editions, frameworkMetadata } from "./editions";
import { traceProject } from "./trace";
import { addDays } from "../studio/engines";
import { resources, type Project } from "./project";
import { band, inherentScore, residualScore } from "../workspace/risk";
import { isoClauses } from "../data/isoClauses";
import legislation from "../data/eu-article-index.json";
import { isEnterpriseFramework, practiceFields, practiceMetrics, recordFindings } from "../enterprise/workpapers";
import { download } from "../components/shared";

const mime = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
type Cell = string | number | null | undefined;
const safeCell = (value: Cell) => typeof value === "string" && /^[\s\u0000-\u001f]*[=+\-@]/.test(value) ? "'" + value : value ?? null;

export async function createAssessmentWorkbook(project: Project) {
  const { default: ExcelJS } = await import("exceljs");
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "X1 Academic";
  const edition = editions[project.framework];
  const metadata = frameworkMetadata[project.framework];
  const trace = traceProject(project);
  const { rows, applicable, scored, current, target, reviewed, gaps, met } = trace.summary;
  const { items } = catalogue(project.framework);
  const risks = project.risks;
  const law = project.framework === "gdpr" || project.framework === "dora" || project.framework === "eu-ai-act"
    ? project.framework : undefined;
  const officialReferences = law
    ? [...legislation[law].articles, ...(law === "eu-ai-act" ? legislation[law].inserted : [])]
        .map(([id, group, title]) => ["Article " + id, title, group, "Publisher index", null, "Reference", legislation[law].source])
    : project.framework === "iso-27001"
      ? Object.entries(isoClauses).flatMap(([group, clauses]) =>
          clauses.map(([id, prompt]) => ["Clause " + id, prompt, group, "Publisher clause reference", null, "Reference", edition.sources[0][1]]))
      : [];
  const label = project.demo ? "SAMPLE DATA · " + cases[project.framework].name : project.name;
  const scope = project.scope;
  const scopeDetails: Cell[][] = [["Scope", scope.context], ["Scope decision", scope.decision]];
  if (scope.decisionType) scopeDetails.push(["Applicability outcome", scope.decisionType]);
  if (scope.evidenceRef) scopeDetails.push(["Scope evidence", scope.evidenceRef]);
  if (project.framework === "nist-800-53") scopeDetails.push(
    ["SP 800-53B starting baseline", scope.baseline], ["Include privacy baseline", scope.privacy ? "Yes" : "No"],
    ["Overlay reference", scope.overlay], ["Tailored control additions", scope.added.join(", ")],
  );
  if (project.framework === "nist-csf-2") scopeDetails.push(["Current Tier", scope.tier], ["Target Tier", scope.targetTier]);
  function sheet(name: string, headers: string[], data: Cell[][]) {
    const tab = workbook.addWorksheet(name, { views: [{ state: "frozen", ySplit: 2 }] });
    tab.mergeCells(1, 1, 1, headers.length);
    tab.getCell("A1").value = safeCell(`${names[project.framework]} · ${label}`);
    tab.getRow(1).height = 24;
    tab.getRow(1).font = { color: { argb: "FFFFFFFF" }, bold: true, size: 13 };
    tab.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF192039" } };
    tab.addRow(headers);
    const header = tab.getRow(2);
    header.font = { bold: true, color: { argb: "FFFFFFFF" } };
    header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF374569" } };
    data.forEach(values => tab.addRow(values.map(safeCell)));
    tab.autoFilter = { from: { row: 2, column: 1 }, to: { row: 2, column: headers.length } };
    tab.columns.forEach((column, index) => {
      const width = Math.max(headers[index].length + 3, ...data.map(row => String(row[index] ?? "").length + 2));
      column.width = Math.min(58, Math.max(16, width));
      column.alignment = { vertical: "top", wrapText: true };
    });
    return tab;
  }
  sheet("Assessment Summary", ["Metric", "Value"], [
    ["Project", label], ["Edition", edition.edition], ...scopeDetails,
    ["Applicable items", applicable.length], ["Excluded items", rows.length - applicable.length],
    ["Rated applicable items", scored.length], ["Below target", gaps.length], ["At or above target", met],
    ["Evidence reviewed or tested", reviewed.length], ["Mean X1 implementation index", scored.length ? current : null],
    ["Mean target index", applicable.length ? target : null],
    ["Snapshot date (UTC)", trace.day], ["Current passes", trace.current.length],
    ["Supported at target", trace.supported.length], ["Evidence requests", trace.requests.length],
    ["Decisions due", trace.decisions.length], ["Validated tasks", trace.validated.length],
    ["Planned cost (USD)", trace.schedule.cost], ["Schedule warning", project.planIssue],
    ["Recorded risks", risks.length], ["Active risks", trace.active.length],
    ["Active inherent exposure", trace.active.length ? trace.inherent : null],
    ["Active residual exposure", trace.active.length ? trace.residual : null],
    ["Verified source date", metadata.verified],
    ...(isEnterpriseFramework(project.framework) ? practiceMetrics(project.framework, project.workpapers) : []),
  ]);
  sheet("Framework Requirements", ["Identifier", "Title", "Group", "Category", "Parent", "Status", "Publisher"],
    [
      ...items.map(row => [row.id, row.title, row.group, row.category, row.parent,
        row.withdrawn ? "Withdrawn" : row.id.startsWith("PCI-") ? "Legacy aggregate" : "Assessment item", edition.sources[0][1]]),
      ...officialReferences.filter(([id]) => !items.some(item => item.id.replace("Art. ", "Article ") === id)),
    ]);
  const framework = project.framework;
  if (isEnterpriseFramework(framework)) {
    sheet("Practitioner Workpapers", ["Record", "Workpaper", "Updated", "Field", "Value", "Review observation"],
      project.workpapers.flatMap(row => {
        const tool = practiceFields(framework,row.tool);
        return row.values.flatMap((value,i) => value ? [[row.values[0],tool?.title ?? row.tool,row.updated,tool?.fields[i]?.label ?? `Field ${i+1}`,value,recordFindings(row.tool,row.values)]] : []);
      }));
  }
  if (items.some(item => item.details)) sheet("Practitioner Guidance", ["Identifier", "Topic", "Guidance"],
    items.flatMap(item => (item.details ?? []).map(([label, value]) => [item.id, label, value])));
  sheet("Applicability and Status", ["Identifier", "Item", "Applicability", "Exclusion rationale", "Current", "Target", "Owner", "SoA decision", "Treatment", "Tailoring rationale", "Implementation responsibility", "Business unit", "Location", "Asset"],
    rows.map(row => [row.id, row.title, row.applicability, row.exclusion, row.current, row.target, row.owner, row.soa, row.treatment, row.tailoring, row.selection, row.unit, row.location, row.asset]));
  sheet("Evidence Register", ["Identifier", "Evidence status", "Evidence reference", "Owner"],
    rows.filter(row => row.note || row.evidence !== "Missing").map(row => [row.id, row.evidence, row.note, row.owner]));
  sheet("Gaps and Findings", ["Identifier", "Item", "Current", "Target", "Gap", "Finding", "Recommendation", "Linked risk IDs"],
    rows.filter(row => row.finding || (row.applicability === "Applicable" && row.current !== null && row.current < row.target)).map(row => [
      row.id, row.title, row.current, row.target, row.applicability === "Applicable" && row.current !== null ? Math.max(0, row.target - row.current) : null,
      row.finding, row.example, trace.linkedRisks(row.id).map(risk => risk.id).join(", "),
    ]));
  sheet("Risk Register", ["Risk ID", "Asset", "Scenario", "Impact rationale", "Inherent", "Residual", "Band", "Requirements", "Treatment", "Owner", "Status", "Evidence", "Inherent likelihood", "Inherent impact", "Residual likelihood", "Residual impact", "Vulnerability", "Business unit", "Opened", "Review date"],
    risks.map(risk => [risk.id, risk.asset, risk.threat, risk.businessImpact, inherentScore(risk), residualScore(risk), band(residualScore(risk)), risk.controls, risk.treatment, risk.owner, risk.status, risk.evidence, risk.likelihood, risk.impact, risk.residualLikelihood, risk.residualImpact, risk.vulnerability, risk.unit, risk.openedDate, risk.reviewDate]));
  const catalogueEvidence = new Map(items.map(c => [c.id, c.evidence]));
  sheet("Evidence Requests", ["Requirement", "Subject", "Control owner", "Review state", "Evidence to request", "Existing reference", "Valid through"],
    trace.requests.map(({control:c,review}) => [c.id, c.title, c.owner, review, c.evidence === "Tested" && review === "Failed" ? "Retest after remediation. " + catalogueEvidence.get(c.id) : catalogueEvidence.get(c.id), c.note, c.validUntil]));
  sheet("Control Tests", ["Requirement", "Reference", "Reviewer", "Reviewed", "Valid through", "Procedure and sample", "Outcome", "Review state", "Finding", "Linked risks", "Linked tasks"],
    trace.rows.map(({control:c,review,risks,tasks}) => [c.id, c.note, c.reviewer, c.reviewedOn, c.validUntil, c.procedure, c.outcome, review, c.finding, risks.map(r => r.id).join(", "), tasks.map(t => t.task.id).join(", ")]));
  sheet("Management Decisions", ["Requirement", "Finding", "Current", "Target", "Owner", "Response", "Decision maker", "Decision date", "Rationale", "Action required"],
    trace.rows.filter(r => r.needsDecision || r.control.finding || r.gap || r.control.decisionNote || r.control.decisionBy || r.control.decisionDate || r.decision !== "Pending")
      .map(({control:c,decision,needsDecision}) => [c.id, c.finding, c.current, c.target, c.owner, decision, c.decisionBy, c.decisionDate, c.decisionNote, needsDecision ? "Yes" : "No"]));
  sheet("Remediation Roadmap", ["Task ID", "Workstream", "Activity", "Owner", "Status", "Progress (%)", "Start", "Finish", "Deadline", "Effort (hours)", "Cost (USD)", "Dependencies", "Source IDs", "Evidence", "Validation", "Reviewer", "Resource", "Milestone", "Linked risks"],
    trace.schedule.rows.map(({task:t, start, end, cost}) => [t.id, t.stage, t.title, t.owner, t.status, t.progress, start, end, t.deadline, t.effort, cost, t.dependencies.join(", "), t.sourceIds.join(", "), t.evidence, t.validation, t.reviewer, t.resourceId, t.milestone ? "Yes" : "No", trace.linkedTaskRisks(t.id).join(", ")]));
  if (trace.schedule.rows.length) {
    const days = Math.round((Date.parse(trace.schedule.finish) - Date.parse(project.start)) / 86400000) + 1;
    const period = 7 * Math.ceil(days / (7 * 26));
    const dates = Array.from({length: Math.ceil(days / period)}, (_,i) => addDays(project.start, i * period));
    const gantt = sheet("Gantt", ["Activity", "Owner", "Start", "Finish", ...dates],
      trace.schedule.rows.map(({task:t,start,end}) => [t.title, t.owner, start, end,
        ...dates.map(date => date <= end && addDays(date, period - 1) >= start ? t.milestone ? "◆" : "●" : null)]));
    gantt.views = [{state:"frozen", xSplit:2, ySplit:2}];
    gantt.eachRow((row,i) => {
      if (i <= 2) return;
      row.eachCell((cell,col) => {
        if (col < 5 || !cell.value) return;
        cell.alignment = {horizontal:"center"};
        cell.font = {color:{argb:"FFFFFFFF"}};
        cell.fill = {type:"pattern",pattern:"solid",fgColor:{argb:cell.value === "◆" ? "FF754995" : "FF096A66"}};
      });
    });
  }
  sheet("Method and Sources", ["Topic", "Method or source"], [
    ["Implementation scale", "0 absent, 1 planned, 2 partial, 3 operating, 4 consistently operating. Ratings are user assertions."],
    ["Implementation index", "Arithmetic mean of rated applicable entries. Withdrawn, excluded and unrated entries are omitted."],
    ["Target index", "Arithmetic mean of target ratings for all applicable entries."],
    ["Gap", "Applicable and rated entries only. Gap = max(0, target minus current)."],
    ["Evidence", "Current pass requires a named reviewer, dated and unexpired reference, procedure, Tested status and passed result. Document review alone does not count as a pass."],
    ["Decision", "A gap, finding or failed test requires a dated, named management response with rationale."],
    ["Gantt", "Column labels are period starts in calendar days. Filled circles show activity spans, diamonds mark milestones. Use the roadmap for exact scheduled dates."],
    ["Schedule", "Monday to Friday, no holidays. Cost is planned hours multiplied by the assigned hourly rate. Zero effort milestones cost zero."],
    ...resources.map(r => [r.id, r.name + " · " + r.hoursPerDay + " hours/day · USD " + r.rate + "/hour"]),
    ["Risk score", "Likelihood × impact on separate integer scales from 1 to 5. Residual ratings are separately recorded."],
    ["Risk bands", "Scores 1–4 are Low, 5–9 Medium, 10–16 High and 17–25 Critical."],
    ["Interpretation", "Implementation ratings, evidence coverage and risk are distinct measures. Publisher and legal criteria govern formal assurance."],
    ["Applicability", edition.application], ["Use and licence", metadata.reuse], ["Version", edition.edition],
    ["Source verification", metadata.verified], ...edition.sources,
  ]);
  if(project.practice||project.briefing)sheet("Practice notes",["Field","Value"],[...Object.entries(project.practice??{}),["Executive commentary",project.briefing]]);
  if(project.mappings?.length)sheet("Reviewed links",["Origin","Edition","Relationship","Target","Target edition","Rationale","Reviewer","Review date"],project.mappings.map(m=>[m.origin,m.sourceEdition,m.relation,m.destination,m.targetEdition,m.reason,m.reviewer,m.date]));
  const decisions=rows.filter(c=>c.rationale||c.nextAction||c.design||c.operation||c.passport||c.provenance||c.confidence);
  if(decisions.length)sheet("Decision detail",["Control","Rationale","Next action","Design","Operation","Passport","Source","Confidence"],decisions.map(c=>[c.id,c.rationale,c.nextAction,c.design,c.operation,c.passport,c.provenance,c.confidence]));
  const history = rows.flatMap(c=>(c.reviewLog??[]).map(r=>[c.id,r.date,r.reference,r.result,r.reviewer]));
  if(history.length)sheet("Review history",["Control","Snapshot date","Reference","Review result","Reviewer"],history);
  return workbook;
}

export async function downloadAssessment(project: Project) {
  const workbook = await createAssessmentWorkbook(project);
  const bytes = await workbook.xlsx.writeBuffer();
  download(`${project.framework}-${project.demo ? "sample-" : ""}assessment.xlsx`, new Blob([bytes], { type: mime }), mime);
}
