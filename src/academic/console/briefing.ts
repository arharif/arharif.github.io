import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { download } from "../components/shared";
import type { Project } from "./project";
import type { Trace } from "./trace";
import { reportData } from "./reportData";

export async function downloadBriefing(project: Project, trace: Trace) {
  const data = reportData(project, trace);
  const pdf = await PDFDocument.create();
  pdf.setTitle(data.title + " · " + data.projectName);
  pdf.setAuthor("X1 Academic");
  const page = pdf.addPage([595, 842]);
  const normal = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.05, 0.16, 0.2),
    teal = rgb(0.02, 0.39, 0.36),
    muted = rgb(0.24, 0.35, 0.4),
    white = rgb(1, 1, 1);
  const text = (
    label: string,
    x: number,
    top: number,
    maxWidth: number,
    size: number,
    color = ink,
    strong = false,
  ) => {
    const font = strong ? bold : normal;
    const fit = Math.min(size, maxWidth / Math.max(1, font.widthOfTextAtSize(label, 1)));
    page.drawText(label, { x, y: 842 - top, size: fit, font, color });
  };
  page.drawRectangle({ x: 0, y: 719, width: 595, height: 123, color: ink });
  text("X1   /   ACADEMIC     +     EXECUTIVE BRIEFING", 35, 32, 300, 10, rgb(0.55, 0.92, 0.85), true);
  text(data.stamp, 354, 32, 205, 9, white);
  text(data.title, 35, 73, 524, 28, white, true);
  // Preserve non-Latin project names in the heading without replacing letters.
  const name = Array.from(data.projectName);
  const label = name.length > 86 ? name.slice(0, 85).join("") + "…" : data.projectName;
  if (Array.from(label).every((ch) => normal.getCharacterSet().includes(ch.codePointAt(0)!))) {
    text(label, 35, 100, 524, 13, white);
  } else {
    const canvas = document.createElement("canvas");
    canvas.width = 1572;
    canvas.height = 60;
    const ctx = canvas.getContext("2d")!;
    ctx.font = "39px sans-serif";
    ctx.fillStyle = "#fff";
    ctx.fillText(label, 0, 43, 1572);
    const image = await pdf.embedPng(canvas.toDataURL());
    page.drawImage(image, { x: 35, y: 736, width: 524, height: 20 });
  }
  data.pages.forEach((section, index) => {
    const start = 158 + index * 210;
    text("0" + (index + 1), 35, start, 30, 12, teal, true);
    text(section.title, 66, start, 485, 17, ink, true);
    section.metrics.forEach(([metric, value, description], i) => {
      const y = start + 32 + 31 * i;
      if (i % 2 === 0)
        page.drawRectangle({ x: 35, y: 842 - y - 9, width: 525, height: 28, color: rgb(0.93, 0.96, 0.96) });
      text(metric, 43, y, 129, 10, ink, true);
      text(value, 182, y, 115, 12, teal, true);
      text(description, 305, y, 246, 9.5, muted);
    });
    text(section.note, 36, start + 159, 521, 9.4, muted);
  });
  page.drawLine({ start: { x: 35, y: 62 }, end: { x: 560, y: 62 }, thickness: 1, color: teal });
  text(data.disclaimer, 35, 804, 525, 10, muted);
  const bytes = await pdf.save();
  const mime = "application/pdf";
  download(data.filename + ".pdf", new Blob([new Uint8Array(bytes)], { type: mime }), mime);
}
