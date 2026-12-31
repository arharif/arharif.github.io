import {pairedProfiles} from "./intelligence";
import { editions } from "../console/editions";
import { fraction } from "./advisory";
import { secondReview } from "./methods";
import type { Project } from "../console/project";
import { limitNotice, type Report } from "./intelligence";
type Data = {
  views:Array<{role:string;measure:string;detail:string}>;
  priorities: string[];
  name: string;
  framework: string;
  report: Report;
  register: Project["risks"];
  finance: Project["programmeFinance"];
  risks: Project["risks"];
  accepted: Project["risks"];
  engagement: Project["engagement"]; assets:Project["assets"];
  governance: NonNullable<Project["governance"]>;
  tasks: Array<Project["tasks"][number] & { rate: number }>;
};
const evidenceId = (r: Report, id: string) =>
  [r.identity?.id ?? "Legacy", r.f, id].join("/");
const coverage = (r: Report): string[][] => [
  ["Unresolved / scope", fraction(r.metrics.unknown, r.metrics.total)],
  ["Tested / applicable", fraction(r.metrics.assessed, r.metrics.applicable)],
  ["Tested / indexed", fraction(r.metrics.assessed, r.indexed)],
  ["Evidence-supported / assessed", fraction(r.supported, r.metrics.assessed)],
  [
    "Recorded second reviews / assessed",
    fraction(r.metrics.verified, r.metrics.assessed),
  ],
];
const summary = (d: Data) => [...d.report.summary,d.accepted.length+" accepted exposures · review separately"];
export async function xlsx(d: Data) {
  const Excel = (await import("exceljs")).default,
    book = new Excel.Workbook();
  function sheet(
    name: string,
    headers: string[],
    rows: (string | number | null)[][],
  ) {
    const ws = book.addWorksheet(name, {
      views: [{ state: "frozen", ySplit: 1 }],
    });
    ws.columns = headers.map((header) => ({ header, width: 25 }));
    for (const row of rows)
      ws.addRow(
        row.map((x) =>
          typeof x === "string" && /^\s*[=+@-]/.test(x) ? "'" + x : x,
        ),
      );
    ws.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: Math.max(1, rows.length + 1), column: headers.length },
    };
    ws.getRow(1).eachCell((c) => {
      c.font = { bold: true, color: { argb: "FFFFFFFF" } };
      c.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF102637" },
      };
    });
    return ws;
  }
  sheet(
    "Method",
    ["Project", "Edition", "Brief"],
    summary(d).map((t) => [d.name, d.framework, t]),
  );
  const r = d.report;
  sheet("Executive perspectives",["Role","Measure","Decision context"],d.views.map(v=>[v.role,v.measure,v.detail]));
  sheet(
    "Decision brief",
    ["Current priorities"],
    d.priorities.map((x) => [x]),
  );
  if(r.f==="nist-csf-2") sheet("Function profiles",["Function","Paired outcomes","Current achieved","Target achieved","Gaps"],pairedProfiles(r).map(g=>[g.title,g.n,g.n?g.current:"Unknown",g.n?g.target:"Unknown",g.gaps??"Unknown"]))
  if(d.engagement)sheet("Engagement",["Task","Owner","Start","End","Estimated hours","Actual hours","Percent","Predecessor","Finished"],d.engagement.tasks.map(t=>[t.title,t.owner,t.start,t.end,t.estimate,t.actual,t.percent,t.after,t.finished]))
  if(d.assets)sheet("Business scope",["Service","Asset","Owner","Scope","Dependency","Rationale","Reference"],d.assets.map(a=>[a.service,a.name,a.owner,a.scope,a.dependency,a.reason,a.evidence]))
  sheet("Corrective delivery",["Reference","Owner","Start","Due","Effort (hours)","Status","Blocked","Evidence","Retest","Approval"],r.actions.map(a=>[a.id,a.v.owner,a.v.start,a.v.due,a.v.effort,!a.open?"Closure recorded":a.v.progress==="In progress"?"In progress":["Retest","Closed"].includes(a.v.progress)?"Retest pending":"Planned",a.open&&a.v.blocked==="Yes"?"Yes":"No",a.v.closure,a.v.result,a.v.approver]))
  sheet("Coverage", ["Population", "Coverage"], coverage(r));
  sheet(
    "Evidence register",
    [
      "Control",
      "Evidence ID",
      "Reference",
      "Support",
      "Source",
      "Custodian",
      "Observation",
      "Method",
      "Assessor",
      "Sample",
      "Result",
      "Review",
      "Reviewer",
      "Reviewed",
      "Expiry",
      "Retention",
      "Dependencies",
      "Limitations",
    ],
    r.evidence.map(({ id, v, support }) => [
      id,
      evidenceId(r, id),
      v.reference,
      support,
      v.source,
      v.custodian,
      v.observation,
      v.procedure,
      v.assessor,
      v.basisSample,
      v.test,
      v.review,
      v.reviewer,
      v.reviewed,
      v.expires,
      v.retention,
      v.dependency,
      v.limitations,
    ]),
  );
  sheet(
    "Responsibility",
    [
      "Control",
      "Risk",
      "Action",
      "Owner",
      "Evidence owner",
      "Reviewer",
      "Approver",
      "Due",
    ],
    r.actions.map(({ id, v }) => [
      id,
      v.risk,
      v.action,
      v.owner,
      v.custodian,
      v.reviewer,
      v.approver,
      v.due,
    ]),
  );
  sheet(
    "Validation",
    [
      "Control",
      "Status",
      "Criteria",
      "Retest",
      "Date",
      "Outcome",
      "Evidence",
      "Reviewer",
      "Recorded approval",
    ],
    r.actions.map(({ id, v, open }) => [
      id,
      open ? "Open" : "Closed",
      v.criteria,
      v.retest,
      v.retested,
      v.result,
      v.closure,
      v.verifier,
      v.approver,
    ]),
  );
  sheet(
    "Connected assurance",
    [
      "Origin",
      "Edition",
      "Evidence",
      "Target",
      "Target edition",
      "Relation",
      "Scope",
      "Rationale",
      "Confidence",
      "Limitations",
      "Review",
      "Date",
      "Review status",
      "Source revision",
      "Source baseline",
    ],
    r.mappings.map((m) => [
      m.origin,
      m.sourceEdition,
      m.evidence || "",
      m.destination,
      m.targetEdition,
      m.relation,
      m.boundary || "",
      m.reason,
      m.confidence || "",
      m.limitations || "",
      m.reviewer,
      m.date,
      r.staleMapping(m) ? "Review needed" : "Self-recorded",
      m.sourceRevision ?? "Unknown",
      m.sourceBaseline ?? "Unknown",
    ]),
  );
  sheet(
    "Decisions",
    [
      "Recorded",
      "Request",
      "Response",
      "Accountable role",
      "Control",
      "Risk",
      "Reason",
      "Alternative",
      "Conditions",
      "Due",
      "Review",
    ],
    (r.l.decisions ?? []).map((v) => [
      v.at,
      v.ask,
      v.response,
      v.authority,
      v.control,
      v.risk,
      v.rationale,
      v.alternative,
      v.conditions,
      v.due,
      v.review,
    ]),
  );
  sheet(
    "Snapshots",
    [
      "Captured",
      "Baseline",
      "Scope",
      "Applicable",
      "Unresolved",
      "Assessed",
      "Open",
    ],
    r.l.history.map((h) => [
      h.at,
      h.baseline ?? null,
      h.total,
      h.applicable ?? null,
      h.unknown ?? null,
      h.assessed,
      h.open,
    ]),
  );
  sheet("Sources", ["Publisher reference", "URL"], editions[r.f].sources);
  sheet(
    "Scope",
    ["Basis"],
    [
      "Entire engagement · visual filters excluded",
      r.at,
      ...r.scope,
      r.m.instruction,
      limitNotice,
    ].map((x) => [x]),
  );
  sheet(
    "Counts",
    ["Measure", "Count"],
    [
      ...Object.entries(r.metrics),
      ...Object.entries(r.distribution),
      ["Indexed", r.indexed],
    ],
  );
  sheet(
    "Findings",
    [
      "ID",
      "Domain",
      "Reference",
      "Status",
      "Evidence reviewed",
      "Review date",
      "Reviewer",
      "Open action",
      "Owner",
      "Due",
      "Criteria",
      "Risk",
      "Dependencies",
      "Hours",
      "Second review",
      "Progress",
      ...r.m.fields.map((x) => x[1]),
    ],
    r.rows.map(({ id, group, title, v, state, tested, open }) => [
      id,
      group,
      title,
      state,
      tested ? "Yes" : state === "Not Applicable" ? "Applicability only" : "No",
      v.reviewed,
      v.reviewer,
      open ? v.action || "Action required" : "",
      v.owner,
      v.due || "Undated",
      v.criteria,
      v.risk,
      v.dependency,
      v.effort,
      tested && secondReview(v) ? "Recorded · self-reported" : "Unconfirmed",
      open
        ? v.progress === "Closed"
          ? "Closure pending"
          : v.progress || "Open"
        : v.progress,
      ...r.m.fields.map(([k]) => (tested ? v[k] || "" : "")),
    ]),
  );
  sheet("Risk register",
    ["ID","Service","Status","Threat","Vulnerability","Impact","Owner","Control","Evidence","Inherent","Residual","Treatment","Opened","Review","Due","Acceptance","Safeguard","Business unit"],
    d.register.map(x=>[x.id,x.asset,x.status,x.threat,x.vulnerability,x.businessImpact,x.owner,
      x.controls,x.evidence,x.likelihood*x.impact,x.residualLikelihood*x.residualImpact,x.treatment,
      x.openedDate,x.reviewDate,x.dueDate??"",x.acceptance??"",x.safeguard??"",x.unit]));
  if(d.finance){
    const values=(f:NonNullable<Data["finance"]> | NonNullable<Data["finance"]>["history"][number]["previous"]) =>
      [f.currency,f.approved,f.spent,f.committed,f.forecast,f.approved-f.forecast,f.rate];
    sheet("Programme finance",["Version","Currency","Approved","Spent","Committed","Forecast","Headroom","Hourly rate"],
      [["Current",...values(d.finance)],...d.finance.history.map(h=>["Before "+h.at,...values(h.previous)])]);
  }
  sheet("Exposure history",
    ["As of", "Scope revision", "Open", "Residual threshold", "At or above threshold", "Accepted", "Closed"],
    r.l.history.flatMap(({at, baseline, exposure: e}) => e
      ? [[at, baseline ?? "Unknown", e.open, e.threshold, e.escalated, e.accepted, e.closed]]
      : []),
  );
  sheet("Accepted exposure",["ID","Asset","Owner","Residual index /25","Review"],d.accepted.map(r=>[r.id,r.asset,r.owner,r.residualImpact*r.residualLikelihood,r.reviewDate]));
  sheet(
    "Open risks",
    [
      "ID",
      "Threat",
      "Impact",
      "Residual",
      "Owner",
      "Controls",
      "Treatment",
      "Review","Service or asset","Inherent","Status","Evidence","Dependencies",
    ],
    d.risks.map((r) => [
      r.id,
      r.threat,
      r.businessImpact,
      r.residualImpact * r.residualLikelihood,
      r.owner,
      r.controls,
      r.treatment,
      r.reviewDate,r.asset,r.likelihood*r.impact,r.status,r.evidence,r.vulnerability,
    ]),
  );
  sheet(
    "Actions",
    [
      "Task",
      "Controls",
      "Owner",
      "Deadline",
      "Status",
      "Hours",
      "Rate",
      "Validation",
    ],
    d.tasks.map((t) => [
      t.title,
      t.sourceIds.join(", "),
      t.owner,
      t.deadline,
      t.status,
      t.effort,
      t.rate,
      t.validation,
    ]),
  );
  sheet(
    "Training decisions",
    ["Date", "Risk", "Decision", "Owner", "Rationale"],
    d.governance.decisions.map((v) => [
      v.date,
      v.risk,
      v.option,
      v.owner,
      v.reason,
    ]),
  );
  const a = document.createElement("a");
  a.download = "X1-workpapers.xlsx";
  a.href = URL.createObjectURL(new Blob([await book.xlsx.writeBuffer()]));
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
export async function pptx(d: Data) {
  const Deck = (await import("pptxgenjs")).default,
    deck = new Deck();
  deck.layout = "LAYOUT_WIDE";
  deck.author = "X1 Academic";
  function slide(title: string, lines: string[]) {
    if (lines.length > 5 && title === "Six-function Profiles") {
      for (let i = 0; i < lines.length; i += 5)
        slide(title + " · " + (1 + i / 5), lines.slice(i, i + 5));
      return;
    }
    const page = deck.addSlide();
    if (lines.length > 5) title += " · first 5 of " + lines.length;
    page.addText(title.slice(0, 100), {
      x: 0.6,
      y: 0.4,
      w: 12,
      h: 0.9,
      bold: true,
      fontSize: 30,
      color: "102637",
      fit: "shrink",
    });
    lines.slice(0, 5).forEach((text, i) =>
      page.addText(text.slice(0, 240), {
        x: 0.6,
        y: 1.5 + i,
        w: 12,
        h: 0.92,
        color: "153449",
        fontSize: 18,
        fit: "shrink",
        fill: { color: i % 2 ? "FFFFFF" : "E9F4F4" },
      }),
    );
    page.addText(
      d.framework +
        " · Internal decision support · Long entries abbreviated in this brief",
      { x: 0.6, y: 6.9, w: 12, h: 0.35, fontSize: 12, color: "526575" },
    );
  }
  const overview = [...d.report.summary];
  overview[3] += " · " + d.accepted.length + " accepted exposures to review";
  slide(d.name, overview);
  slide("Decision required", d.priorities);
  slide(
    "Whole engagement · coverage",
    coverage(d.report).map((x) => x.join("   ")),
  );
  slide("Executive perspectives",d.views.map(v=>v.role+" · "+v.measure+" · "+v.detail));
  if(d.report.f==="nist-csf-2") slide("Six-function Profiles",pairedProfiles(d.report).map(g=>g.title+" · "+(g.n?g.current+" current / "+g.target+" target among "+g.n+" paired · "+g.gaps+" gaps":"Gaps unknown · no paired outcomes")))
  if (d.report.l.decisions?.length)
    slide(
      "Management responses · self-reported",
      [...d.report.l.decisions]
        .reverse()
        .map((v) =>
          [
            v.response,
            v.authority,
            v.control,
            v.risk,
            v.rationale,
            "Review " + v.review,
          ].join(" · "),
        ),
    );
  slide("Assessment basis", [
    "Full workspace · screen filters excluded",
    d.report.at,
    editions[d.report.f].sources[0].join(" · "),
    limitNotice,
  ]);
  slide("Scope and method", [
    d.report.at,
    d.report.m.instruction,
    ...d.report.scope,
    limitNotice,
  ]);
  slide(
    "Findings",
    Object.entries(d.report.distribution)
      .filter(([, n]) => n)
      .map(([s, n]) => s + " · " + n)
      .reduce<string[]>((out, x, i) => {
        const j = Math.floor(i / 2);
        out[j] = out[j] ? out[j] + "   |   " + x : x;
        return out;
      }, []),
  );
  slide(
    "Priority actions",
    d.report.open
      ? d.report.actions
          .filter((x) => x.open)
          .map(({ id, state, v }) =>
            [
              id,
              state,
              v.owner || "Unassigned",
              v.due || "Undated",
              v.action || d.report.m.correction,
            ].join(" · "),
          )
      : ["No open actions recorded"],
  );

  slide(
    "Priority risks",
    d.risks.length
      ? d.risks.map((r) =>
          [
            r.id,
            r.residualImpact * r.residualLikelihood + "/25",
            r.threat,
            r.treatment,
            r.owner,
          ].join(" · "),
        )
      : ["No open risks recorded"],
  );
  slide(
    "Implementation schedule",
    d.tasks.length
      ? d.tasks.map((t) =>
          [t.title, t.owner, t.deadline, t.status, t.effort + " hours"].join(
            " · ",
          ),
        )
      : ["No scheduled actions"],
  );
  slide(
    "Decision record",
    d.governance.decisions.length
      ? d.governance.decisions
          .slice(-5)
          .map((v) => [v.owner, v.date, v.option, v.reason].join(" · "))
      : ["Confirm scope, funding and evidence review responsibilities."],
  );
  await deck.writeFile({ fileName: "X1-board.pptx" });
}
