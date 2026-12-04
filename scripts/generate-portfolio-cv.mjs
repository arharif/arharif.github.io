import { chromium } from "@playwright/test";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { profile } from "../src/content/portfolio.ts";

const escape = (value) => String(value).replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[char]);
const link = (url, label) => `<a href="${escape(url)}">${escape(label)}</a>`;
const portrait = await readFile("public/profile/anass-rharif.webp", "base64");
const browser = await chromium.launch({
  executablePath: existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined,
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage();
  await page.setContent(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${escape(profile.name)} · Curriculum vitae</title>
    <style>
      @page{size:A4;margin:18mm}
      *{box-sizing:border-box}
      body{color:#202b34;font:10.75pt/1.45 Arial,sans-serif;margin:0}
      header{display:grid;grid-template-columns:1fr 88px;gap:18px;align-items:center;border-bottom:2px solid #3c5d70;padding-bottom:16px}
      img{width:88px;height:88px;object-fit:cover;border-radius:10px}
      h1{color:#172a38;font:700 32pt/1.1 Georgia,serif;margin:0}
      h2{font:700 15pt Georgia,serif;color:#284c60;margin:20px 0 6px}
      p,ul{margin:6px 0}
      li+li{margin-top:4px}
      a{color:#144b61;text-underline-offset:2px}
      small{font-size:9pt;color:#46545c}
      .role{font-weight:700}
    </style></head><body>
    <header><div><h1>${escape(profile.name)}</h1><p class="role">${escape(profile.position)}</p>
      <p>${link("mailto:" + profile.email, profile.email)} · ${link(profile.website, "Portfolio")} · ${link(profile.linkedin, "LinkedIn")}</p>
    </div><img src="data:image/webp;base64,${portrait}" alt="Portrait of Anass Rharif"></header>
    <main>
      <section><h2>Professional profile</h2><p>${escape(profile.summary)}</p><p>${link(profile.linkedin, profile.affiliation)}</p></section>
      <section><h2>Advisory capabilities</h2><ul>${profile.expertise.map(item => `<li>${escape(item)}</li>`).join("")}</ul></section>
      <section><h2>Education &amp; research</h2><p>${escape(profile.education)}</p><p>${escape(profile.research)}</p><p>${link(profile.development.url, profile.development.title)} · Issuer badge</p></section>
      <section><h2>Selected research</h2><ul>${profile.publications.map(work => `<li>${link(work.url, work.title)}<br><small>${escape(work.venue)}</small></li>`).join("")}</ul></section>
      <section><h2>Public work</h2><p>${link("https://arharif.github.io/x1-academic/", "X1 Academic")} offers framework assessment tools, fictional practitioner case studies, workpapers and implementation planning.</p></section>
    </main></body></html>`, { waitUntil: "load" });
  await page.pdf({
    path: "public/profile/anass-rharif-cv.pdf",
    preferCSSPageSize: true,
    printBackground: true,
    tagged: true,
  });
} finally {
  await browser.close();
}
