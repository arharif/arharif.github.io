import type { Project, stats } from "../console/project";
import type { Pro } from "./engine";
type Data = {
  name: string;
  framework: string;
  conclusion: string;
  current: number | null;
  target: number | null;
  snapshot: { rated: number; total: number; supported: number };
  risks: Project["risks"];
  governance: NonNullable<Project["governance"]>;
  controls: Array<
    ReturnType<typeof stats>["rows"][number] & { confidence: string }
  >;
  tasks: Array<Project["tasks"][number] & { rate: number }>;
  proofs: Pro["proofs"];
  cost: number;
  budget: number;
};
const summary = (d: Data) => [
  d.conclusion,
  "Rated " +
    d.snapshot.rated +
    " / " +
    d.snapshot.total +
    " · " +
    d.snapshot.supported +
    " supported",
  "Current " +
    (d.current ?? "Unrated") +
    " · Target " +
    (d.target ?? "Unrated"),
  "Unweighted means on paired rated items · internal 0–4 scale",
  "Scenario cost " + d.cost + " / " + d.budget + " · hours × role rate",
];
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
  const ws = sheet(
    "Assessment",
    [
      "ID",
      "Outcome",
      "Applicability",
      "Current",
      "Target",
      "Confidence",
      "Rationale",
      "Gap",
    ],
    d.controls.map((r) => [
      r.id,
      r.title,
      r.applicability,
      r.current,
      r.target,
      r.confidence,
      r.note,
      null,
    ]),
  );
  d.controls.forEach((r, i) => {
    const n = i + 2;
    if (r.current !== null && r.applicability === "Applicable")
      ws.getCell("H" + n).value = {
        formula: "IF(ISNUMBER(D" + n + "),E" + n + "-D" + n + ',"")',
        result: r.target - r.current,
      };
  });
  sheet(
    "Evidence",
    ["Control", "Claim", "Source", "Reviewer", "Date", "Expiry", "Result"],
    d.proofs.map((v) => [
      v.control,
      v.claim,
      v.source,
      v.reviewer,
      v.date,
      v.expiry,
      v.result,
    ]),
  );
  sheet(
    "Findings",
    ["ID", "Outcome", "Gap", "Owner"],
    d.controls
      .filter(
        (r) =>
          r.current !== null &&
          r.current < r.target &&
          r.applicability === "Applicable",
      )
      .map((r) => [r.id, r.title, r.target - r.current!, r.owner]),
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
    lines
      .slice(0, 5)
      .forEach((text, i) =>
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
    "Roadmap",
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
