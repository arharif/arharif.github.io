# Release evidence

The local measurements, screenshots and 57-test run used application commit `f53ac7b` built from the `d260715` baseline. Local tests used synthetic records without production services. GitHub also ran the repository's separate read-only publishing readiness check.

### Follow-up from GitHub Actions

The [first browser matrix](https://github.com/arharif/arharif.github.io/actions/runs/50416257192) passed in Firefox. WebKit detected duplicate homepage downloads on phones. The image now sets sizes before srcSet and src, so the browser knows the candidate width before requesting artwork. The same three-request assertion remains in place. Chromium also revealed that the reading-history test could leave the listing before the article loaded. It now waits for the actual reader heading and checks bookmark state inside the reader on both visits. After the changes, a fresh local build passed TypeScript, 81 unit tests and all seven targeted Chromium tests for image selection, compiled routes and the Command Centre. See [current PR checks](https://github.com/arharif/arharif.github.io/pull/146/checks) for results on the latest commit.

The [hosted publisher log](https://github.com/arharif/arharif.github.io/actions/runs/50416257192/job/155554929425) recorded 13 HTTP 200 responses, four HTTP 202 responses from EUR-Lex with no titles, and ten HTTP 403 responses from ISO. ISACA's page linked from COBIT 2019 had a title referring to COBIT 7, and the NIST AI RMF page returned “SI Risk Management Framework”. Review both against the authoritative publications. The workflow tolerates source check failures.

## Results and limits

| Status | Evidence |
| --- | --- |
| Implemented and verified | Node 24.22.1, npm 11.9.0. Clean package installation, TypeScript project check through the repository's lint script, 81 passing unit tests, production build with 60 academic route documents and generated CSP. All 71 distinct sitemap paths returned compiled HTML with CSP, and all 34 distinct local asset links checked by the sitemap test returned non-HTML responses. |
| Implemented and verified | All 57 selected Chromium tests passed, covering the gateway, keyboard and touch, search, academic records and reports, context loss and recovery, Arcade controls and saves. [Reproducible selection](acceptance.list) · [Test result details](checks.md). The selected tests do not cover every dynamic link or every game. |
| Implemented, awaiting independent verification | Other browser engines, actual GPU and mobile frame times, real-device audio output, native Microsoft Office layout, human assistive-technology evaluation and field Web Vitals. GitHub Actions is the authority for remote CI. |
| Partially implemented | The integrated evidence and reporting workflow, device-local continuity, web app manifest, and three playable Sunken Gardens courses. See [architecture](README.md) for storage and export limitations. |
| Blocked | The cloud proxy returned CONNECT 403 on both attempts for all 27 publisher URLs. The hosted results above still require edition review. No new standards or edition claims were released. Authenticated shared data needs an approved backend. Production requires permission. |
| Deferred | Additional professional modules, independent framework review, campaign expansion, remaining flagship upgrades and new games are tracked in the [backlog](ROADMAP.md). |

Baseline installation, TypeScript and production build passed. The baseline had 75 passing unit tests. The original browser run stopped intentionally after 27 passes out of 221 registered tests. Space Explorer was interrupted and passed subsequently. The candidate registers 238 Chromium cases, including conditional tests. The complete three-engine run and the isolated publishing-auth build belong to CI. A separate file inspection found CSP on all 79 HTML files, including the fallback, no development entry references, and noindex on the login, admin, account and recovery pages. All 65 pre-existing WebP paths under art were retained. The local sample uses generated static pages, Chromium 156.0.8078.79 and Playwright 1.65.1.

### Reproduce

Run from the repository root with Chromium available. The existing lint task runs TypeScript only. The Playwright fixture starts the Pages server if necessary.

```sh
npm ci
npm run lint
npm test
npm run build
npm audit --omit=dev --audit-level=high
npm run test:e2e -- --test-list=docs/next/acceptance.list
```

For local measurements, run `X1_PAGES_GZIP=1 node scripts/serve-pages.mjs` and then `node scripts/measure-surfaces.mjs candidate 4174` in a second terminal. Collect the output from test-results/candidate before running another Playwright suite. Run `npm run check:standard-sources` in an environment with access to the publishers. A successful HTTP response still requires editorial and edition review.

## Measured interface behaviour

[Baseline data](before/metrics.json) · [Candidate data](after/metrics.json) · [Screenshots](README.md)

Each row represents one fresh headless Chromium context per build. The fixture served gzipped compiled assets locally with no network throttling. Motion was reduced. Tablet and phone used emulated touch at device scale 1. The script waited for the first heading, fonts and a further 900 ms, captured the viewport, scanned it with axe and clicked search. The timing column shows the longest recorded search interaction event at the 16 ms threshold. It does not measure field INP. Transfer sums resource transferSize before search, excluding the main HTML. Actual high-DPI phones may select larger artwork.

| Surface | Viewport | Earlier LCP ms | Candidate LCP ms | Candidate CLS | Search event ms | Earlier bytes | Candidate bytes |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Gateway | 1440 × 900 | 596 | 496 | 0.000000 | 40 | 254,421 | 453,562 |
| Gateway | 820 × 1024 | 612 | 428 | 0.000000 | 32 | 254,421 | 290,672 |
| Gateway | 390 × 844 | 708 | 400 | 0.000000 | 24 | 254,421 | 290,672 |
| Academic | 1440 × 900 | 1204 | 528 | 0.000122 | 32 | 204,325 | 208,256 |
| Academic | 820 × 1024 | 1044 | 480 | 0.000151 | 32 | 204,325 | 208,256 |
| Academic | 390 × 844 | 844 | 436 | 0.000000 | 40 | 204,325 | 208,256 |
| Arcade | 1440 × 900 | 1372 | 608 | 0.000000 | 16 | 461,328 | 467,957 |
| Arcade | 820 × 1024 | 900 | 576 | 0.000000 | 32 | 451,056 | 457,685 |
| Arcade | 390 × 844 | 1084 | 504 | 0.000000 | 40 | 343,872 | 325,673 |

The candidate's observed LCP ranged from 400 to 608 ms. Its highest layout shift sum was below 0.0002. Across the nine views of each build, all pages returned HTTP 200 with no observed uncaught page errors or horizontal document overflow. Axe reported zero violations in the selected WCAG 2 A/AA, 2.1 A/AA and 2.2 AA tags. Additional checks covered Onyx Black, Mature White, Midnight Blue and Aurora on the gateway and serious or critical issues in the mobile Assurance register. These samples cannot establish WCAG 2.2 AA conformance or a production performance improvement. The new art and type increased resource transfer by 199,141 bytes on the desktop gateway and 36,251 at phone width. Vite flagged large chunks, notably the on-demand ExcelJS bundle at 940 kB before gzip. Rollup also stripped misplaced pure annotations in Zod.

Visual review used rendered desktop, tablet and phone screenshots. The three-card hierarchy, two-line headline, image positioning, compact phone links, control register and in-game HUD were checked visually. Keyboard, taps and loss/recovery were exercised by scripted browser input. Physical hardware and screen-reader testing remain open.

## Functional checks

* **Discovery.** Preserved headline and three links, all 16 swatches at three widths, reduced motion, pointer response, focus return, blocked storage, cross-surface bookmarks, reader history, optional ambient sound, repeated transitions, article discovery and research location.
* **Projects.** Personal and demo isolation, blank/reset/JSON recovery, control edits, dependency scheduling and risk imports. Changing an evidence reference removed the current pass. A missing reviewer prevented task validation. A lowercase legal reference initially dropped its linked ID in a planner CSV. The fix shares the lookup across CSV, risk drill-down, findings, control tests and roadmap. The regression now checks the matching ID and a residual score of 20/25.
* **Documents.** DORA sample downloads reopened with openpyxl, python-pptx and PyMuPDF. LibreOffice Impress rendered the three editable slides, and Calc reopened and resaved the workbook during the reporting milestone. The final sample has 12 sheets, 3 slides and a one-page briefing. The fictional project has eight rated applicable requirements, three at target, no current passing tests, five decisions due, inherent and residual indices of 52 and 38, and ten tasks costing USD 18,010 in total. Roadmap cost matched the summary. The sample workbook contained no formulas. Neither Office archive had external relationships. Tests checked formula-looking input as inert text. Use the links in [Review locally](README.md#review-locally) to inspect the samples.
* **Graphics.** With Chromium SwiftShader, explicitly losing and restoring a live Neon Racing context via WEBGL_lose_context reproduced the old persistent startup error with zero ready canvases. The new build returned to Paused with one ready canvas. Super Adventure kept the same canvas, paused HUD, resumed changes and successfully restarted. Blocking WebGL entirely exercised the keyboard and touch fallback. The original user's browser, GPU, driver and device policy remain unknown.
* **Gameplay.** Fixed-step tests cleared the three new courses by movement inputs without altering player coordinates. They exercised jumping, double jump, glide, sentries, bridge, moving platform, pad order, losing hearts, respawn and star records. Browser input collected a fragment and restored it after reload with zero XP and zero completed rounds. A fresh browser round is distinct from a full human playthrough of each course. Spot HUD readings under software rendering were 16 FPS on the bridge at 1200 px, 19 FPS on the lift at 900 px and 46 FPS on the wind course at 390 px. These short samples miss the desktop goal and give no sustained mobile result.
* **Dependencies.** The production audit reported five moderate entries from the existing ExcelJS, archiver and glob chain. It passed the high-severity threshold. The new image-size override resolves to 2.4.0. Avoid an automated forced downgrade of ExcelJS. Test an upgrade or replacement against large workbooks, formula safety and import/export fidelity first.
