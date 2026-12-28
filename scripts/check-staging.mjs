// Check the generated site without a router fallback hiding a missing document.
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { gzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import { strict as assert } from "node:assert";
const root = resolve("dist"),
  origin = "https://arharif.github.io";
const files = readdirSync(root, { recursive: true })
  .filter((f) => statSync(join(root, f)).isFile())
  .sort();
const pages = files.filter((f) => f.endsWith(".html"));
const refs = new Set(),
  missing = new Set(),
  forbidden = [],
  hashes = {};
for (const f of files) {
  const bytes = readFileSync(join(root, f));
  hashes[f] = createHash("sha256").update(bytes).digest("hex");
  if (
    /(?:^|\/)(?:\.env|\.git|tests|node_modules|supabase)(?:\/|$)|\.(?:map|pem|key|sql|tsx|zip)$/.test(
      f,
    )
  )
    forbidden.push(f);
  if (/\.(?:html|js|css|json)$/.test(f)) {
    const text = bytes.toString();
    if (
      /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|sb_secret_[a-zA-Z0-9_-]{12,}|gh[pousr]_[A-Za-z0-9]{36}/.test(
        text,
      )
    )
      forbidden.push(f);
    if (f.endsWith(".html") && f !== "404.html") {
      assert.ok(text.includes("Content-Security-Policy"), f);
      for (const match of text.matchAll(/(?:href|src)=["']([^"']+)["']/gi)) {
        const url = new URL(match[1], origin + "/" + f);
        if (url.origin !== origin) continue;
        const path = decodeURIComponent(url.pathname).slice(1);
        refs.add(path);
        if (!files.includes(path) && !files.includes(join(path, "index.html")))
          missing.add(path);
      }
    }
  }
}
const sitemap = readFileSync(join(root, "sitemap.xml"), "utf8");
const locations = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), m => m[1]);
assert.ok(locations.length > 0, "Missing sitemap entries");
assert.equal(new Set(locations).size, locations.length, "Duplicate sitemap URL");
for (const address of locations) {
  const url = new URL(address);
  assert.equal(url.origin, origin);
  assert.ok(!url.search && !url.hash, "Noncanonical URL in sitemap");
  assert.doesNotMatch(url.pathname, /^\/(login|admin|account|x1-academic\/progress)(\/|$)/);
  const page = readFileSync(join(root, url.pathname, "index.html"), "utf8");
  assert.ok(page.includes('rel="canonical" href="' + address + '"'), "Mismatched canonical " + address);
  assert.doesNotMatch(page, /name="robots" content="noindex/);
}
for (const route of ["login", "account", "account/recovery", "admin", "x1-academic/progress"]) {
  assert.match(readFileSync(join(root, route, "index.html"), "utf8"), /name="robots" content="noindex/);
}
const entryBytes = files
  .filter(
    (f) =>
      /^assets\/index-[^/]+\.js$/.test(f) &&
      readFileSync(join(root, "index.html"), "utf8").includes(f),
  )
  .reduce((a, f) => a + gzipSync(readFileSync(join(root, f))).length, 0);
const photos = files.filter((f) =>
  /^art\/gateway\/(academic|insights|games)(-small)?\.webp$/.test(f),
);
const maxPhoto = Math.max(...photos.map((f) => statSync(join(root, f)).size));
console.log(
  JSON.stringify({
    pages: pages.length,
    canonicalPages: locations.length,
    files: files.length,
    localReferences: refs.size,
    missing: [...missing],
    forbidden,
    entryBytes,
    maxPhoto,
  }),
);
assert.ok(entryBytes > 0 && entryBytes <= 250 * 1024);
assert.ok(photos.length === 6 && maxPhoto <= 200 * 1024);
assert.equal(forbidden.length, 0);
assert.equal(missing.size, 0);
if (process.argv[2])
  writeFileSync(process.argv[2], JSON.stringify(hashes, null, 2) + "\n");
