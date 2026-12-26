import { secondReview } from "./methods";
import type { Project } from "../console/project";
import { limitNotice, type Report } from "./intelligence";
type Data = {
  name: string;
  framework: string;
  report: Report;
  risks: Project["risks"];
  governance: NonNullable<Project["governance"]>;
  tasks: Array<Project["tasks"][number] & { rate: number }>;
};
const summary = (d: Data) => d.report.summary;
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
  sheet(
    "Scope",
    ["Basis"],
    [r.at, ...r.scope, r.m.instruction, limitNotice].map((x) => [x]),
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
      tested && secondReview(v) ? "Verified" : "Unconfirmed",
      open
        ? v.progress === "Closed"
          ? "Closure pending"
          : v.progress || "Open"
        : v.progress,
      ...r.m.fields.map(([k]) => (tested ? v[k] || "" : "")),
    ]),
  );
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
      "Review",
    ],
    d.risks.map((r) => [
      r.id,
      r.threat,
      r.businessImpact,
      r.residualImpact * r.residualLikelihood,
      r.owner,
      r.controls,
      r.treatment,
      r.reviewDate,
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
    "Decisions",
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
    const page = deck.addSlide();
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
  slide(d.name, summary(d));
  slide("Scope and method", [
    d.report.at,
    d.report.m.instruction,
    ...d.report.scope.slice(0, 2),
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
