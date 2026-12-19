import PptxGenJS from "pptxgenjs";
import type { Project } from "./project";
import type { Trace } from "./trace";
import { reportData } from "./reportData";

export async function downloadDeck(project: Project, trace: Trace) {
  const data = reportData(project, trace);
  const deck = new PptxGenJS();
  deck.layout = "LAYOUT_WIDE";
  deck.author = "X1 Academic";
  deck.title = data.title + " · Executive briefing";
  data.pages.forEach((section, index) => {
    const slide = deck.addSlide();
    slide.background = { color: "F4F8F8" };
    function text(
      value: string,
      x: number,
      y: number,
      w: number,
      h: number,
      fontSize: number,
      color: string,
      bold = false,
    ) {
      slide.addText(value, {
        x,
        y,
        w,
        h,
        fontSize,
        color,
        bold,
        margin: 0,
        fit: "shrink",
        fontFace: "Calibri",
        valign: "middle",
      });
    }
    const ink = "102D37",
      teal = "046B64",
      muted = "385967";
    slide.addShape(deck.ShapeType.rect, {
      x: 0,
      y: 0,
      w: 13.333,
      h: 1.65,
      fill: { color: ink },
      line: { transparency: 100 },
    });
    text("X1   /   ACADEMIC     •     " + data.title, 0.64, 0.2, 6, 0.38, 14, "89E1D7", true);
    text(data.stamp, 8.8, 0.2, 4, 0.38, 12, "CBDEDF", true);
    text(section.title, 0.64, 0.64, 8, 0.77, 35, "FFFFFF", true);
    text(data.projectName, 8.8, 0.65, 3.95, 0.78, 15, "FFFFFF");
    section.metrics.forEach(([name, value, description], i) => {
      const y = 1.98 + i;
      text(name, 0.64, y, 3.12, 0.66, 17, ink, true);
      text(value, 3.93, y, 3.36, 0.66, 23, teal, true);
      text(description, 7.45, y, 5.28, 0.66, 15, muted);
      slide.addShape(deck.ShapeType.line, {
        x: 0.64,
        y: y + 0.82,
        w: 12,
        h: 0,
        line: { color: "C7D8DA", width: 1 },
      });
    });
    text(section.note, 0.64, 6.04, 12, 0.55, 16, ink);
    text(data.disclaimer, 0.64, 6.85, 11, 0.28, 11, muted);
    text("0" + (index + 1), 12.2, 6.85, 0.48, 0.28, 13, teal, true);
  });
  await deck.writeFile({ fileName: data.filename + ".pptx", compression: true });
}
