import { createHash } from "node:crypto";
import {routes as experiences} from "../src/experiences/registry.ts";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { modules, tracks } from "../src/academic/data/curriculum.ts";
import { labLinks } from "../src/academic/data/cases.ts";
import { complianceFrameworks } from "../src/data/complianceFrameworks.ts";
import { academicPolicy } from "./academic-policy.mjs";
const base = "/x1-academic";
import { frameworkIds,names,editions } from "../src/academic/console/editions.ts";
import { lessons } from "../src/academic/console/learningContent.ts";
import { practicum } from "../src/academic/pro/practicum.ts";
import { notes } from "../src/academic/pro/fieldNotes.ts";
const pages = [
  ...frameworkIds.map(f=>({
    path:"/course/"+f+"/", title:names[f]+" course",
    description:editions[f].description,
    module:{sections:[...lessons[f].steps.map(([title,goal],i)=>({title,text:goal+" "+notes[f][i][0]})),...practicum[f].map(([title,text])=>({title,text}))]}
  })),
  {
    path: "",
    title: "X1 Academic",
    description:
      "Explore standards, assess and simulate risk, build implementation roadmaps and connect cybersecurity, privacy, resilience and AI through professional practice.",
  },
  ...[
    ["explore", "Learn"],
    ["assess-simulate", "Assess & Simulate"],
    ["implement-plan", "Plan & Implement"],
  ].map(([path, title]) => ({
    path: "/" + path,
    title,
    description:
      "Interactive workspaces for cybersecurity, resilience, audit, privacy and AI frameworks with editable assessments and fictional demonstration projects.",
  })),
  ...["standards", "implement", "risk-register", "knowledge-graph"].map(
    (path) => ({
      path: `/${path}`,
      title:
        path === "standards"
          ? "Explore Standards"
          : path === "implement"
            ? "Implementation Roadmap Studio"
            : path === "risk-register"
              ? "Risk Intelligence Workspace"
              : "Interactive Knowledge Graph",
      description:
        "Connected educational workspaces for cybersecurity, governance, privacy, resilience and AI. Explore sources, assess evidence, practise decisions and implement a scoped roadmap.",
    }),
  ),
  ...tracks.map((row) => ({
    path: `/${row.id}`,
    title: row.title,
    description: row.summary,
  })),
  ...modules.flatMap((row) => [
    {
      path: `/learning/${row.id}`,
      title: row.title,
      description: row.objectives.join(". "),
      module: row,
    },
    {
      path: `/learning/${row.discipline}/${row.id}`,
      title: row.title,
      description: row.objectives.join(". "),
      module: row,
    },
  ]),
  ...labLinks.map((row) => ({
    path: `/labs/${row.id}`,
    title: row.title,
    description: row.detail,
  })),
  ...complianceFrameworks.map((row) => ({
    path: `/frameworks/${row.id}`,
    title: row.name,
    description: `Explore ${row.name} with source and verification metadata. Study risk assessment and evidence interpretation.`,
  })),
  ...[
    "learning",
    "standards/800-53",
    "simulate",
    "simulate/privacy",
    "assess",
    "report",
    "labs",
    "frameworks",
    "resources",
    "security-map",
    "certifications",
    "case-studies",
    "assistant",
    "progress",
  ].map((path) => ({
    path: `/${path}`,
    title: path.split("-").join(" "),
    description:
      "Source-linked learning, practical exercises and connected educational pathways in cybersecurity, risk and AI.",
  })),
];
const escape = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const template = await readFile("dist/index.html", "utf8");
const manifestPath = "dist/.vite/manifest.json";
const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
// Both document policies must recognise this exact, build-owned script.
// Query routes share the overview document but use different artwork.
function preloadOverview(image) {
  return `if(!location.search&&!location.hash){const l=document.createElement("link");l.rel="preload";l.as="image";l.href="/art/practice/${image}.webp";l.fetchPriority="high";document.head.append(l)}`;
}
const overviewPreload = preloadOverview("02");
const overviewHash = createHash("sha256").update(overviewPreload).digest("base64");
const basePolicy = academicPolicy(process.env.VITE_SUPABASE_URL);
const overviewPolicy = basePolicy.replace("script-src 'self';", `script-src 'self' 'sha256-${overviewHash}';`);
if (basePolicy === overviewPolicy) throw Error("Unexpected Academic script policy");
for (const page of pages) {
  const url = `https://arharif.github.io${base}${page.path}`;
  let html = template
    .replace(
      "</head>",
      `<meta name="x1-academic-policy" content="v2"><meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="${escape(page.path ? basePolicy : overviewPolicy)}">` +
        "</head>",
    )
    .replace(
      /<title>.*?<\/title>/,
      `<title>${escape(page.title)} · X1 Academic</title>`,
    )
    .replace(
      /(<meta name="description" content=")[^"]*/,
      `$1${escape(page.description)}`,
    )
    .replace(/(<link rel="canonical" href=")[^"]*/, `$1${url}`)
    .replace(
      /(<meta property="(?:og:title|twitter:title)" content=")[^"]*/g,
      `$1${escape(page.title)} · X1 Academic`,
    )
    .replace(
      /(<meta property="(?:og:description|twitter:description)" content=")[^"]*/g,
      `$1${escape(page.description)}`,
    )
    .replace(/(<meta property="og:url" content=")[^"]*/, `$1${url}`);
  if (["", "/assess-simulate", "/implement-plan", "/explore"].includes(page.path)) {
    const app = manifest["src/academic/app/AcademicApp.tsx"] ??
      Object.values(manifest).find(entry => entry.isDynamicEntry && entry.name === "AcademicApp");
    // Fetch only static imports of the selected Academic entry. Keep charts,
    // legacy tools, Three.js and export engines behind their own dynamic imports.
    const entry = (path) => {
      const route = manifest["src/academic/" + path + ".tsx"] ??
        Object.values(manifest).find(entry => entry.isDynamicEntry && entry.name === path.split("/").at(-1));
      if (!route) throw Error("Missing Academic entry " + path);
      return route;
    };
    const modules = new Set(), css = new Set();
    function collect(route) {
      if (modules.has(route.file) || template.includes('src="/' + route.file + '"')) return;
      modules.add(route.file);
      for (const file of route.css ?? []) if (!template.includes('href="/' + file + '"')) css.add(file);
      for (const key of route.imports ?? []) collect(manifest[key]);
    }
    collect(page.path ? app : entry("pro/Professional"));
    if (page.path) collect(entry("console/Console"));
    if (page.path === "/assess-simulate") collect(entry("campus/Studio"));
    const early = [
      ...(!page.path ? [`<script>${overviewPreload}</script>`] : []),
      ...Array.from(css, f => `<link rel="stylesheet" crossorigin href="/${f}">`),
      ...Array.from(modules, f => `<link rel="modulepreload" href="/${f}" crossorigin>`),
      '<link rel="preload" as="font" href="/fonts/inter-latin-variable.woff2" type="font/woff2" crossorigin>',
    ];
    html = html.replace("</head>", early.join("") + "</head>");
  }
  if (page.path === "/progress")
    html = html.replace(
      "index,follow,max-image-preview:large",
      "noindex,follow",
    );
  const reading = page.module
    ? page.module.sections
        .map(
          (row) =>
            `<section><h2>${escape(row.title)}</h2><p>${escape(row.text)}</p></section>`,
        )
        .join("")
    : "";
  const content = `<main><nav><a href="${base}">X1 Academic</a> · <a href="${base}/learning">Learning</a> · <a href="${base}/labs">Laboratories</a></nav><h1>${escape(page.title)}</h1><p>${escape(page.description)}</p>${reading}<p>Interactive exercises load with JavaScript.</p></main>`;
  html = html.replace(
    '<div id="root"></div>',
    `<div id="root">${content}</div>`,
  );
  if (page.module) {
    const structured = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "LearningResource",
      name: page.title,
      description: page.description,
      url,
      learningResourceType: "Lesson",
      inLanguage: "en",
      isAccessibleForFree: true,
    }).replace(/</g, "\\u003c");
    html = html.replace(
      "</head>",
      `<script type="application/ld+json">${structured}</script></head>`,
    );
  }
  const directory = `dist${base}${page.path}`;
  await mkdir(directory, { recursive: true });
  await writeFile(`${directory}/index.html`, html);
}
// Give shared destinations their own Pages documents and social metadata.
const publicPages = [
  ["/professional/topic", "Technology guide", "Read the selected guide and its published chapters.", "insights"],
  ...["grc","iam","pci-dss"].map(slug => ["/professional/topic/"+slug,"Technology guide","Read this published technology guide.", "insights"]),
  ...experiences.map(r => [r.path, "X1 " + r.title, r.description, r.art]),
  ["/search", "Search X1 Universe", "Find tools, frameworks, published work and games.", "academic"],
  ["/professional", "Technology & Innovation", "Read published articles and guides on technology and cybersecurity.", "insights"],
  ["/personal", "Curiosities & Philosophy", "Explore writing on culture, ideas and human behaviour.", "insights"],
  ["/academic-library", "Course & PDF Library", "Explore professional learning resources.", "academic"],
  ["/security-mindmap", "Security Map", "Explore cybersecurity roles and capabilities.", "academic"],
  ["/compliance-frameworks", "Compliance Frameworks", "Compare governance, privacy and resilience standards.", "academic"],
  ["/knowledge-atlas", "X1 Knowledge Atlas", "Map common evidence to framework questions.", "academic"],
  ["/decision-lab", "X1 Decision Lab", "Compare payment recovery scenarios and print a decision brief.", "academic"],
  ["/insights-innovation", "X1 Insights & Innovation", "Articles on technology, philosophy, human behaviour and emerging trends.", "insights"],
  ["/insights-innovation/read", "Read an article · X1 Insights", "Read a published article from X1 Insights & Innovation.", "insights"],
  ["/about-x1", "Cybersecurity Advisory · Anass Rharif", "Anass Rharif’s approach to cybersecurity governance, enterprise risk and advisory.", "academic"],
  ["/trust", "Trust Centre", "Assessment methods, sources, privacy and release assurance.", "academic"],
  ["/games", "X1 Arcade", "Play original racing, sports, exploration, action and puzzle games.", "games"],
  ["/submitting", "Contribute to X1", "Email your completed article to X1 for editorial review.", "insights"],
];
function publicEntry([path, title, description, art]) {
  const url = "https://arharif.github.io" + path;
  return template
    .replace(/<title>.*?<\/title>/, `<title>${escape(title)}</title>`)
    .replace(/(<meta property="(?:og:title|twitter:title)" content=")[^"]*/g, `$1${escape(title)}`)
    .replace(/(<meta (?:name="description"|property="(?:og:description|twitter:description)") content=")[^"]*/g, `$1${escape(description)}`)
    .replace(/(<link rel="canonical" href=")[^"]*/, `$1${url}`)
    .replace(/(<meta property="og:url" content=")[^"]*/, `$1${url}`)
    .replace(/(<meta property="(?:og:image|twitter:image)" content=")[^"]*/g, `$1https://arharif.github.io/art/${art}.webp`)
    .replace(/(<meta property="og:image:alt" content=")[^"]*/, `$1${escape(title + " artwork")}`);
}
const headlineFont = '<link rel="preload" as="font" href="/fonts/dm-serif-text-latin.woff" type="font/woff" crossorigin>';
const readingFont = '<link rel="preload" as="font" href="/fonts/inter-latin-variable.woff2" type="font/woff2" crossorigin>';
// For a cold deep link the router and the selected activity can load together.
// Keep unrelated exercises and all query-dependent artwork on demand.
const activityModules = {
  "crisis-room": "Service",
  "industry-twins": "Service",
  "arcade-trials": "Trials",
  "world-tour": "Tour",
};
const publicRouteAssets = {
  ...Object.fromEntries(experiences.map(({path, id}) => [path, {
    entry: "src/experiences/Experience.tsx",
    activity: activityModules[id] && "src/experiences/" + activityModules[id] + ".tsx",
    links: id === "world-tour" ? [
      '<link rel="preload" as="image" href="/art/cyber/tour-mobile.webp" media="(max-width: 760px)" fetchpriority="high">',
    ] : [],
  }])),
  "/knowledge-atlas": { entry: "src/pages/KnowledgeAtlas.tsx", links: [headlineFont] },
  "/insights-innovation": {
    entry: "src/pages/Insights.tsx",
    links: [
      '<link rel="preload" as="font" href="/fonts/newsreader-normal.woff2" type="font/woff2" crossorigin>',
      `<script>${preloadOverview("03")}</script>`,
    ],
  },
  "/games": {
    entry: "src/components/GamesHub.tsx",
    links: [
      '<link rel="preload" as="image" href="/art/arcade/playverse/world-campaign.webp" fetchpriority="high">',
    ],
  },
  "/about-x1": { entry: "src/pages/AboutX1Page.tsx", links: [headlineFont] },
};
function routeAssets(path) {
  const config = publicRouteAssets[path];
  const usesWorkspace = ["/crisis-room", "/industry-twins", "/boardroom", "/evidence-passport", "/field-missions", "/knowledge-atlas"].includes(path);
  if (!config) return path === "/decision-lab" ? headlineFont + readingFont : "";
  const name = config.entry.split("/").pop().replace(/\.tsx$/, "");
  const route = manifest[config.entry] ?? Object.values(manifest).find(entry => entry.isDynamicEntry && entry.name === name);
  if (!route) throw new Error(`Missing route chunk for ${config.entry}`);
  const preloads = new Set([route.file, ...(route.imports ?? []).map(key => manifest[key].file)]);
  if (usesWorkspace) {
    const shell = manifest["src/academic/hybrid/Activity.tsx"] ??
      Object.values(manifest).find(entry => entry.isDynamicEntry && entry.name === "Activity");
    preloads.add(shell.file);
    for (const key of shell.imports ?? []) preloads.add(manifest[key].file);
  }
  if (config.activity) {
    const activityName = config.activity.split("/").pop().replace(/\.tsx$/, "");
    const activity = manifest[config.activity] ?? Object.values(manifest).find(entry => entry.isDynamicEntry && entry.name === activityName);
    if (!activity) throw new Error("Missing activity chunk for " + path);
    preloads.add(activity.file);
    for (const key of activity.imports ?? []) preloads.add(manifest[key].file);
  }
  const styles = new Set(route.css ?? []);
  // Walk static imports only. Avoid a waterfall through the shared workspace
  // and schema modules while keeping Three.js behind the map observer.
  if (usesWorkspace) {
    const byFile = new Map(Object.values(manifest).map(entry => [entry.file, entry]));
    for (const file of preloads) {
      const entry = byFile.get(file);
      for (const key of entry?.imports ?? []) preloads.add(manifest[key].file);
      for (const style of entry?.css ?? []) if (!template.includes(`href="/${style}"`)) styles.add(style);
    }
    for (const file of preloads) if (template.includes(`src="/${file}"`)) preloads.delete(file);
  }
  return [
    ...config.links,
    readingFont,
    ...Array.from(styles).map((file) => `<link rel="stylesheet" href="/${file}">`),
    ...Array.from(preloads, file => `<link rel="modulepreload" href="/${file}" crossorigin>`),
  ].join("");
}
for (const page of publicPages) {
  const directory = "dist" + page[0];
  await mkdir(directory, { recursive: true });
  const html = publicEntry(page).replace("</head>", routeAssets(page[0]) + "</head>");
  await writeFile(directory + "/index.html", html);
}

// The legacy bookmarked route uses the same client handler and canonical URL.
// Serve the real entry so deep links retain their query and fragment on Pages.
await mkdir("dist/Security_Mindmap", { recursive: true });
await writeFile("dist/Security_Mindmap/index.html", await readFile("dist/security-mindmap/index.html"));

for (const accountPath of ["/login", "/account", "/account/recovery", "/admin"]) {
  const directory = "dist" + accountPath;
  await mkdir(directory, { recursive: true });
  const html = publicEntry([accountPath, accountPath === "/admin" ? "X1 Publishing Studio" : "X1 Account", "Sign in and manage your X1 account.", "academic"])
    .replace('index,follow,max-image-preview:large', 'noindex,nofollow')
    .replace('strict-origin-when-cross-origin', 'no-referrer');
  await writeFile(directory + "/index.html", html);
}

// This image is immediately visible and otherwise discoverable only after React starts.
const heroPreload = '<link rel="preload" as="image" imagesrcset="/art/gateway/academic-small.webp 256w, /art/gateway/academic.webp 506w" imagesizes="(max-width: 740px) 43vw, (max-width: 1080px) 31vw, 370px" fetchpriority="high">';
const gatewayFonts = ["normal", "italic"].map(style =>
  `<link rel="preload" as="font" href="/fonts/newsreader-${style}.woff2" type="font/woff2" crossorigin>`
).join("");
await writeFile("dist/index.html", template.replace("</head>", heroPreload + heroPreload.replaceAll("academic", "insights").replace("<link ", '<link media="(max-width: 740px)" ') + gatewayFonts + readingFont + "</head>"));
const existing = await readFile("public/sitemap.xml", "utf8");
const additional = pages
  .filter((page) => page.path !== "/progress")
  .map(
    (page) =>
      `<url><loc>https://arharif.github.io${base}${page.path}</loc></url>`,
  )
  .join("\n");
await writeFile(
  "dist/sitemap.xml",
  existing
    .replace(
      /<url>\s*<loc>https:\/\/arharif.github.io\/x1-academic<\/loc>[\s\S]*?<\/url>/g,
      "",
    )
    .replace("</urlset>", "<url><loc>https://arharif.github.io/knowledge-atlas</loc></url><url><loc>https://arharif.github.io/decision-lab</loc></url></urlset>")
    .replace("</urlset>", experiences.map(r => "<url><loc>https://arharif.github.io" + r.path + "</loc></url>").join("") + "</urlset>")
    .replace("</urlset>", `${additional}\n</urlset>`),
);
console.log(
  `Prerendered ${pages.length} academic routes and extended the sitemap.`,
);
