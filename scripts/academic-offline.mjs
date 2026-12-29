// Only build-time, public files are eligible. Never cache URLs with project
// parameters, third-party content, authentication, knowledge or publishing data.
import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const manifest = JSON.parse(await readFile("dist/.vite/manifest.json", "utf8"));
const paths = new Set(["fonts/inter-latin-variable.woff2"]);
function add(entry) {
  if (!entry || paths.has(entry.file)) return;
  paths.add(entry.file);
  for (const path of entry.css || []) paths.add(path);
  for (const key of entry.imports || []) add(manifest[key]);
}
for (const [key, entry] of Object.entries(manifest)) {
  if (
    key === "index.html" ||
    /^src\/academic\/pro\/(Professional|Plan|Workspace|Findings|Evidence|Board|ExecutiveDashboard|Labs|Course)\.tsx$/.test(
      key,
    ) ||
    entry.name === "SiteAssistantLauncher"
  )
    add(entry);
}
const files = {};
for (const path of ["x1-academic/index.html", ...paths]) {
  const url = path === "x1-academic/index.html" ? "/x1-academic/" : "/" + path;
  files[url] =
    "sha256-" +
    createHash("sha256")
      .update(await readFile("dist/" + path))
      .digest("base64");
}
const version = createHash("sha256")
  .update(JSON.stringify(files))
  .digest("hex")
  .slice(0, 20);
const source = await readFile("scripts/academic-worker.js", "utf8");
await writeFile(
  "dist/x1-academic/offline.js",
  "const files = " +
    JSON.stringify(files) +
    ", version = '" +
    version +
    "'\n" +
    source,
);
