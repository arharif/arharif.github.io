# X1 Universe — V7 Definitive Product Excellence

**Incremental production release · 30 December 2026**

[Implementation PR 163](https://github.com/arharif/arharif.github.io/pull/163) · [Candidate 7773ead](https://github.com/arharif/arharif.github.io/commit/7773ead2fdf12a4240f9a8766b9511259497dcde) · [V6 rollback commit](https://github.com/arharif/arharif.github.io/commit/2c566bf8ba9f9687985920c4f0e20b1849da979c)

The owner authorised an incremental release after green CI on 30 December 2026. The exception covers the disclosed gaps in legacy migration, courses, project and risk analysis, lab coverage, publisher checks, live account verification and manual accessibility. G53 remains failed against full acceptance. The [public site](https://arharif.github.io/) and [Academic](https://arharif.github.io/x1-academic/) are live on the approved [revision](https://arharif.github.io/deployment.json). This branch holds verification evidence separately to avoid changing the revision under test. No production quality score or compliance conclusion is assigned.

[Merged revision](https://github.com/arharif/arharif.github.io/commit/47d90b4c987f003e9965dbb6e147be331c3a825d) · [Identical tree](tests/merge.json) · [Main CI](https://github.com/arharif/arharif.github.io/actions/runs/52708347577) · [Deployment](https://github.com/arharif/arharif.github.io/actions/runs/52708347623)

## Release decision

[All 56 gates](gates.json) retain the original requirement and expected evidence fields from X1-V6-Release-Verification.zip. The section numbers map the 33-part V7 mandate onto these checks. The earlier review recorded 37 passes, 10 failures and 9 blocks. At this checkpoint 35 checks passed, 10 failed and 11 were blocked. Production interaction tests are still running. A gate marked PASS covers only its stated scope.

[Browser evidence and failures](tests/browser.md) · [Candidate CI](https://github.com/arharif/arharif.github.io/actions/runs/52702528535) · [Publishing preflight](https://github.com/arharif/arharif.github.io/actions/runs/52702528455) · [Deployment metadata before release](tests/deployment-before.json)

## Published build

[Production metadata](tests/deployment-after.json) identifies commit `47d90b4c987f003e9965dbb6e147be331c3a825d`. The [main jobs](tests/main.json) repeated all three browser checks with the same counts as the pull request. The [deployment log](tests/pages.txt) confirms 48 pages and 77 compiled entry assets. The gateway counts 42 standalone games. The World campaign has its own entry, giving 43 destinations.

| Live page | Desktop | Mobile |
|---|---|---|
| X1 Universe | [1440](views/live-gateway-1440.jpg) | [390](views/live-gateway-390.jpg) |
| NIST CSF guided demo | [1440](views/live-guide-1440.jpg) | [390](views/live-guide-390.jpg) |

## Matched local views

| Surface | Desktop | Mobile |
|---|---|---|
| Imperial Gold | [1440](views/theme-3-1440.webp) | [360](views/theme-3-360.webp) |
| Emerald Accord | [1440](views/theme-4-1440.webp) | [360](views/theme-4-360.webp) |
| Guided Learn | [1440](views/guide-1440.webp) | [390](views/guide-390.webp) |
| DORA portfolio | [1440](views/portfolio-1440.webp) | [390](views/portfolio-390.webp) |
| PCI residual exposure | [1440](views/risk-1440.webp) | [390](views/risk-390.webp) |
| CSF management view | [1440](views/executive-1440.webp) | [390](views/executive-390.webp) |
| Arcade Classic | [1440](views/arcade-1-1440.webp) | [360](views/arcade-1-360.webp) |
| Summer lounge | [1440](views/arcade-2-1440.webp) | [360](views/arcade-2-360.webp) |

The [24 WebP screenshots](views/) show local builds on fictional workspaces. [Pixel comparisons](tests/pixels.csv) used uncompressed screenshots before WebP encoding. Ivory and Graphite matched V6 at both widths. Navy and Amethyst retain their earlier art. The protected homepage, About and article source manifest still passes. The homepage retains three principal links and About in navigation. Trust remains available internally.

## Workflow and content

The eleven public course paths use /x1-academic/course/ followed by the framework ID and a trailing slash. Primary demo links now start at Learn. The optional guide highlights work areas and stores its stage independently from findings. The assessment and evidence summaries, engagement effort totals, residual filters, project schedules and executive views read the same local records. A project can have a lead, window, delivery state and predecessor. Its validated state depends on the linked findings. Reviewers still need to review any project reassigned between initiatives.

[Independent checks](tests/reconciliation.txt) compared 793 register rows, evidence text and planned and recorded effort, examined 35,555 populated workbook cells for formulas and checked coverage in 123 presentation slides across eleven exports. Each case also exercised a supplementary revision, invalid dependency, ticket recovery, residual filter, quarter and V6 compatibility. These samples do not exhaust filter combinations.

| Framework | Lessons | Template phases | Register rows | Focus of the review |
|---|---:|---:|---:|---|
| NIST CSF 2.0 | 12 | 8 | 106 | Current and target outcomes by function, separate Tier context |
| ISO/IEC 27001 | 8 | 7 | 102 | ISMS, applicability, implementation and audit |
| PCI DSS | 8 | 7 | 250 | Scope, in-scope testing, payment flow and retests |
| NIST SP 800-53 | 8 | 6 | 12 | Selected controls, tailoring and assessment methods |
| DORA | 8 | 7 | 9 | Critical functions, providers and resilience exercises |
| GDPR | 8 | 7 | 8 | Processing, impact assessment and safeguards |
| EU AI Act | 8 | 6 | 8 | Role, classification and oversight |
| NIST AI RMF | 8 | 6 | 72 | Measurements, uncertainty and monitoring |
| ISO 22301 | 8 | 6 | 57 | Recovery objectives and observed times |
| ITGC | 8 | 7 | 108 | Financial assertions and operating exceptions |
| SOC 2 | 8 | 7 | 61 | Evidence windows and control readiness |

Rows refer to fictional indexed samples. No assertion of complete normative scope, certification, legal compliance or independent assurance is made. Forty additional worked lessons preserve prior learning indexes. Some lessons remain concise. Several cases and layouts need more differentiation. The assistant uses a local versioned guide and cannot publish or infer an assessment result.

## Labs and Arcade

1. Network access validation retains ten office scenarios and adds undo.
2. Control fundamentals adds configurable safeguard placement, limits and validation.
3. Industry Twins retains service interruptions and alternate paths with undo.
4. Crisis Room supports revisiting recorded decisions.
5. Knowledge Atlas adds an asset, risk, safeguard and evidence chain.
6. Field Missions adds three investigation files with timestamps, ordered evidence and a draft finding. Narrative review remains human.
7. Evidence and Assurance adds record placement and reversible mappings.
8. Decision Lab adds a six-unit staffing trade-off tied to the current queue model.
9. Executive Boardroom retains the existing budget allocation simulator.
10. The AI threat modelling studio retains its graph and trust controls.
11. The oversight studio retains its simulated approval and intervention exercises.

The last three engines are carried forward. Complete interaction coverage and production checks for all eleven remain open.

Arcade lists the 42 previous entries including World, plus [2048 by Gabriele Cirulli](https://github.com/gabrielecirulli/2048/tree/478b6ec346e3787f589e4af751378d06ded4cbbc). The [MIT licence](../../public/arcade/2048/LICENSE.txt) and [modifications](../../public/arcade/2048/NOTICE.txt) ship with the integration. Its sandbox permits scripts without same-origin privileges. The host checks the sender, opaque origin and game state before writing a dedicated local slot. Backups include the puzzle and appearance. Older backups preserve these newer values. No Nintendo material was imported. SuperTux was not distributed because a deployable browser build and complete asset licensing were not verified. No additional imported platformer shipped.

## Architecture, recovery and security

React and TypeScript run through Vite, prerendered HTML and the existing Pages workflow. The main application, academic routes, specialist tools, game engines and export modules load separately. GitHub Pages supplies static files. Supabase and its server-side policies remain responsible for publishing. Production permissions and identities have not been changed.

The [repository comparison](tests/inventory.json) covers 1,087 original and 1,107 candidate files, including 93 sitemap destinations and a static list of modules that refer to browser storage. The dependency manifests, Supabase files and deployment workflow are unchanged.

Eight dashboard bookmarks across the eleven supported standards route to maintained work areas. Historical project links still open previous editors when recovery would lose functionality. Eleven disconnected Arcade source files were retired, comprising a launcher, legacy catalogue and nine unused games. No active catalogue game or storage namespace was deleted. Full historical Academic retirement, dependency cleanup and automatic migration are incomplete.

For recovery, export the active workspace before importing. Under Workspaces open Recover earlier fictional projects, save the original v2 file, select the destination framework and inspect its reconciliation report. Matching references become drafts. Conflicts, ratings, schedules, historical reviews, privacy data and lab drafts remain in the original. Conversion is read-only and subject to the existing 30-day retention check. Keep originals outside the browser. Browser-local data can be lost through clearing or storage limits and is visible to other users of the same browser profile. Use fictional examples only. Arcade settings offer a separate local backup.

[Unit and policy checks](tests/unit.txt) covered local PostgreSQL rules, protected source integrity, negative imports and CSV protection. [Production dependency audit](tests/dependencies.json) reported zero vulnerabilities. [Staging](tests/staging.json) found 107 HTML files, 93 canonical pages and 226 local references without missing or forbidden files. The static hosting model limits server-level header controls. The publishing preflight and synthetic identities cannot establish live email delivery, owner actions, recovery or non-owner isolation. A [pattern scan](tests/security.txt) covered 1,691 candidate source and output files. The only matching URL is a rejection fixture on example.invalid. All 107 HTML files include a CSP and none reference external JavaScript or CSS via the scanned tags. Dynamic network behaviour and server-managed headers require separate assessment.

## Accessibility, performance and discoverability

[Automated checks](tests/accessibility.txt) across 88 Academic screens detected no violations in the sampled tags or page width errors. [Theme checks](tests/visual.txt) cover additional pages. Neither establishes WCAG conformance. Manual assistive-technology validation is outstanding.

[Performance medians](tests/medians.csv) and [raw observations](tests/performance.json) cover three paired cold runs for four routes at two widths. The mobile run simulated 70 ms latency and 5 Mbps download. Academic subresource transfer fell from 1,768,132 to 1,478,723 bytes. Mobile median LCP on that page changed from 2,504 to 2,520 ms. The homepage held at 1,120 ms. Arcade search changed from 28 to 39 ms on mobile. The desktop lab page moved from 156 to 188 ms LCP. Timing differences are sensitive to concurrent work, small sample size and local hosting. These are lab measurements. Field INP and user percentiles were not available.

A second [48-sample run](tests/repeat.json) recorded mobile Academic at 2,444 → 2,460 ms, desktop Academic at 192 → 176 ms and desktop Labs at 140 → 148 ms. Arcade mobile filtering measured 21 → 23 ms. Academic transfers decreased in both runs. Arcade and Labs added about 1 and 9 KB in exchange for additional features. The two local samples cannot establish an improvement for real visitors.

The [11 live course destinations](tests/course-pages.json) returned distinct titles and descriptions, matching canonical links, headings, index directives, social titles and structured data markers when retrieved directly from the public sitemap. This checks eligibility, without assuming search engines have indexed them. The [external link check](tests/links.json) returned 29 reachable URLs and 11 HTTP 403 responses. [Secondary review](tests/catalogue.md) confirmed ten catalogue entries. Publisher challenges do not establish that a URL is broken or that the current edition is correct.

## Reproduce and roll back

Use Node 24 and a clean checkout of this evidence branch. Run the following commands from its root.

```sh
npm ci
npm run build
node docs/v7/verify.mjs
npx playwright install --with-deps chromium firefox webkit
node docs/v7/verify.mjs --run
node docs/v7/verify.mjs --release
```

The release option exits nonzero for unresolved pre-release rows. It never publishes. For the paired comparison serve the V7 build on port 4174 and the original V6 build on 4175. Run scripts/v7/audit.cjs, scripts/v7/bench.cjs and scripts/v7/access.cjs with Node and a Playwright Chromium installation. Set PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH for a custom binary.

Before any release, verify the exact head, all required checks and release authority. If this release needs to be rolled back, preserve exports, create a branch from main, run `git revert 47d90b4c987f003e9965dbb6e147be331c3a825d` for the squash commit, review any later changes, merge the tested revert PR, allow deploy.yml to republish, then verify deployment.json, content, authentication boundaries and recovery. A revert creates a new SHA. Compare its content tree with the retained baseline and verify the published SHA against the revert. Never force-push main. In the paired test the saved workspace bytes survived V7 → V6 → V7 for all eleven cases. That exercise did not perform a live rollback.
