import {routes as experiences} from "../src/experiences/registry.ts";
import assert from "node:assert/strict";

const origin = "https://arharif.github.io";
const expectedCommit = process.env.GITHUB_SHA;
assert.ok(
  expectedCommit,
  "GITHUB_SHA must identify the deployment being verified.",
);

async function request(path) {
  const response = await fetch(`${origin}${path}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(20000),
  });
  assert.ok(response.ok, `${path} returned HTTP ${response.status}`);
  return response;
}

let published;
for (let attempt = 0; attempt < 12; attempt++) {
  try {
    published = await (
      await request(`/deployment.json?revision=${expectedCommit}`)
    ).json();
    if (published.commit === expectedCommit) break;
  } catch (error) {
    console.log(
      `Deployment propagation check ${attempt + 1}: ${error.message}`,
    );
  }
  if (attempt < 11) await new Promise((resolve) => setTimeout(resolve, 10000));
}
assert.equal(
  published?.commit,
  expectedCommit,
  "The expected revision has not reached the public site.",
);

const routes = [
  ...experiences.map(r => r.path),
  "/",
  "/search",
  "/professional",
  "/personal",
  "/knowledge-atlas",
  "/decision-lab",
  "/games",
  "/trust",
  "/insights-innovation",
  "/insights-innovation/read",
  "/about-x1",
  "/login",
  "/admin",
  "/account",
  "/account/recovery",
  "/x1-academic/frameworks/iso-22301",
  "/x1-academic/frameworks/itgc",
  "/x1-academic/frameworks/soc-2",
  "/x1-academic",
  "/x1-academic/standards",
  "/x1-academic/standards/800-53",
  "/x1-academic/simulate",
  "/x1-academic/simulate/privacy",
  "/x1-academic/assess",
  "/x1-academic/implement",
  "/x1-academic/report",
  "/x1-academic/resources",
  "/x1-academic/security-map",
  "/x1-academic/risk-register",
  "/x1-academic/labs/framework-explorer",
  "/x1-academic/knowledge-graph",
  "/x1-academic/labs/risk-decision",
  "/x1-academic/labs/cyber-incident",
  "/x1-academic/labs/ai-experiment",
  "/x1-academic/labs/ciso-boardroom",
  "/x1-academic/learning/risk-assessment",
  "/x1-academic/learning/incident-triage",
  "/x1-academic/learning/detection-evaluation",
];
const assets = new Set();
for (const route of routes) {
  const response = await request(`${route}${route.endsWith("/") ? "" : "/"}`);
  assert.match(response.headers.get("content-type") || "", /text\/html/);
  const html = await response.text();
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/);
  assert.equal(
    canonical?.[1],
    `${origin}${route}`,
    `${route} has incorrect canonical metadata.`,
  );
  for (const match of html.matchAll(/(?:src|href)="(\/assets\/[^"?]+)"/g))
    assets.add(match[1]);
  console.log(`Verified published page ${route}`);
}
for (const asset of assets) {
  await (await request(asset)).arrayBuffer();
  console.log(`Verified compiled asset ${asset}`);
}
const { activeGames } = await import("../src/components/arcade/entertainment/catalogue.ts");
await Promise.all(activeGames.map(async ({ key }) => {
  const cover = await request(`/art/arcade/${key}.webp`);
  assert.match(cover.headers.get("content-type") || "", /^image\/webp/);
  assert.ok((await cover.arrayBuffer()).byteLength > 512, `Missing cover image for ${key}`);
}));
console.log(`Verified ${activeGames.length} published gameplay covers.`);
for (const asset of ["neon-hall.webp", "neon-hall-mobile.webp"]) {
  const hero = await request("/art/arcade/" + asset);
  assert.match(hero.headers.get("content-type") || "", /^image\/webp/);
  assert.ok((await hero.arrayBuffer()).byteLength > 40_000, `Missing Arcade artwork ${asset}`);
}
console.log("Verified both cinematic Arcade hero images.");
for (const name of ["cosmos", "cosmos-small", "x1-racing", "x1-racing-small"]) {
  const art = await request("/art/" + name + ".webp");
  assert.match(art.headers.get("content-type") || "", /^image\/webp/);
  assert.ok((await art.arrayBuffer()).byteLength > 512, "Missing hero art " + name);
}
for (let i = 0; i < 6; i++) {
  const image = await request("/art/museum/" + i + ".webp");
  assert.match(image.headers.get("content-type") || "", /^image\/webp/);
  assert.ok((await image.arrayBuffer()).byteLength > 512, "Missing exhibition art " + i);
}
console.log("Verified all six museum illustrations.");
for (const asset of [
  "arcade/playverse/world-campaign",
  "advisory/ai-technology",
  "advisory/banking-payments",
  "advisory/industrial-infrastructure",
  "advisory/cloud-digital-services",
]) {
  const image = await request("/art/" + asset + ".webp");
  assert.match(image.headers.get("content-type") || "", /^image\/webp/);
  const bytes = Buffer.from(await image.arrayBuffer());
  assert.ok(bytes.length > 40_000 && bytes.toString("ascii", 8, 12) === "WEBP", "Invalid artwork " + asset);
}
console.log("Verified campaign artwork and four advisory photographs.");
const portrait = await request("/profile/anass-rharif.webp");
assert.match(portrait.headers.get("content-type") || "", /^image\/webp/);
const cv = await request("/profile/anass-rharif-cv.pdf");
assert.match(cv.headers.get("content-type") || "", /^application\/pdf/);
assert.equal(Buffer.from(await cv.arrayBuffer()).subarray(0, 5).toString(), "%PDF-");
console.log("Verified the local portrait and downloadable CV.");
console.log(
  `Verified deployment ${expectedCommit}, ${routes.length} pages and ${assets.size} compiled entry assets.`,
);
