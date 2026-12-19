# X1 Academic · Intelligent Hybrid

Review build for 19 December 2026. The starting tree matched the published revision `f7f179cac9652f9d22509568b20baa567b7eab84`. This change is scoped to Academic and shared entry points used by Academic. The homepage, About Me, publication, article editor, authentication, database, Games and deployment workflow have no content or workflow changes. The new artwork is derived from the supplied production sheets. No reference board is served in the application.

## What to try

1. Open `/x1-academic/`. Search the 11 framework entries, open a source and select an edition. Try a blank profile, the explicitly marked example or a saved personal project. The previous library remains available through the footer. Existing assessment edits feed the executive, assurance and implementation views.
2. Enter `/crisis-room/`. Try Payments at cutoff, apply the third option and examine alternate clearing. Make two further decisions. Compare the debrief with a replay and export the JSON log. The queue, time, model assumptions and candidate control links come from the exercise. All eight scenarios use the existing decision engine.
3. In `/industry-twins/`, change sector, interrupt a primary component, inspect a reserve, adjust incoming demand and compare the repair with the alternate route. Try the safety hold. Rotate and inspect components or use the named buttons and 2D mode. The two renderers share a state model. A lost WebGL context leaves the exercise usable.
4. In `/evidence-passport/`, make a fictional record. Review the source, confidence and dates. Remove and restore a mapping. Follow a candidate link to the assessment editor, Assurance Studio or implementation planning. A suggestion never assigns a score. Test the backup before resetting a local inventory.
5. In `/boardroom/`, change allocations and effectiveness, pin two portfolios and export the selected roadmap or print a memo. Residual exposure is a model output. Each review step carries an owner placeholder and prerequisite.
6. In `/knowledge-atlas/`, search CP-10. Follow the recovery exercise into `/decision-lab/` and review the evidence prompt. In `/field-missions/`, choose a scenario and revisit saved progress. The period labels describe a simulation schedule.

## Browser captures

Each column comes from a built site. Original design boards are paired with the captures in the private review PDF. Reference 02 guides the console layout. Reference 03 guides the evidence document, sector picker and investment comparison. The simulation retains a six-node payment graph, one active sector at a time and all seven investment domains. The reference board's illustrative figures were excluded.

| Workspace | Previous | Review |
| --- | --- | --- |
| Overview | ![Old overview](before-x1-academic.webp) | ![Overview](x1-academic.webp) |
| Crisis Room | ![Old incident](before-crisis-room.webp) | ![Incident](crisis-room.webp) |
| Industry Twins | ![Old twins](before-industry-twins.webp) | ![Twins](industry-twins.webp) |
| Evidence Passport | ![Old evidence](before-evidence-passport.webp) | ![Evidence](evidence-passport.webp) |
| Boardroom | ![Old budget](before-boardroom.webp) | ![Investment model](boardroom.webp) |

[Second decision](incident2.webp) · [Debrief](incident3.webp) · [Tank inspection](zoom.webp) · [Forced WebGL loss](fallback.webp)

![Five 360 × 800 phone viewports](phones.webp)

## Verification

[Review the browser results, viewport measurements, state transitions and URL responses](verification.txt). Tests used Node 24, headless Chromium 158 and SwiftShader on a local GitHub Pages fixture. The screenshots precede the final module loading and mission flag optimisations. No visual CSS or copy changed afterwards.

| Command or check | Result |
| --- | --- |
| npm ci, npm run build, npm run lint | Passed. 60 Academic documents generated. Vite flags a large existing ExcelJS chunk and Zod annotation warnings. |
| npm test | 92 passed, including migration, invalid records and topology checks. |
| npm run test:e2e | 255 distinct Chromium cases passed across iterative runs. An interrupted full run produced 211 passes plus 8 fixture skips. Four suites were rerun with 86 passes, bringing the combined count to 245. Two more touch and network cases passed in the focused suite. |
| Isolated owner-auth.spec.ts | Eight additional cases passed against synthetic authentication including preview, publish and unpublish. No live post was created. |
| Focused Playwright rerun | 38 cases covering hybrid, connected, framework-accuracy, pages-smoke, standards-premium and x1-universe. |
| npm run check:links | 29 reachable, 11 HTTP 403 responses. |
| npm run check:standard-sources | 25 publisher references reachable, 12 HTTP 403 responses and one unverified NIST DOI. Preserve the source list for manual review. |
| npm audit --omit=dev --audit-level=high | Five moderate transitive findings in the existing ExcelJS dependency chain. No high or critical finding. No package or lockfile changes. |

The theme switcher was exercised across eight routes and 16 palettes. The scoped axe checks in Onyx Black and Mature White found no violations in those 16 page and theme combinations. Captures cover 1440 × 900, 768 × 1024, 390 × 844 and 360 × 800. Reflow checks included 720, 360 and forced colours at 320 CSS pixels. Keyboard checks covered the skip link, dialogue focus restoration and a decision handoff. The accessibility tree exposed all three radio labels. The bundled catalogue remained searchable after disconnect. Failed module recovery was tested with a reload. Initial visits require a connection.

## Performance

Lighthouse 13.9.1, local Pages fixture with gzip, simulated mobile 412 × 823, 150 ms RTT, 1,638 Kbps and 4× CPU slowdown. Each row reports three cold navigations. The mobile Crisis Room map is below the decision panel and loads on scroll. These measurements cover startup. They do not measure sustained GPU performance or field INP.

| Page | Performance | Accessibility | LCP (ms) | CLS | Total blocking time (ms) |
| --- | --- | --- | --- | --- | --- |
| Overview | 97 / 98 / 98 | 100 / 100 / 100 | 2492.9 / 2469.5 / 2498.0 | 0.0006 / 0.0006 / 0.0006 | 28 / 6 / 19.5 |
| Crisis Room | 95 / 95 / 95 | 100 / 100 / 100 | 2966.7 / 3011.2 / 2951.9 | 0 / 0 / 0 | 6 / 43 / 28 |

The Crisis Room median LCP of 2.97 seconds misses the 2.5 second target. The mobile performance and accessibility scores reach the 95 target on both routes.

## Data and release

- Existing assessment keys, scoring, export logic and planner data stay in place. The experience namespace remains `x1:experiences:v1:`. The first read of `passport-v2` can migrate the previous four-slot `passport` inventory. A save persists the validated inventory in the new key. Previous entries become unreviewed and the old key remains available. The strategy and mission keys are unchanged.
- Use fictional records only. Data stays in browser storage where available. There is no new upload endpoint, tracking, account requirement, CSP relaxation or RLS change. Backup validation checks dates, IDs, duplicate mappings, field lengths and schema. This tool provides no assurance certification.
- Before release, review cross-browser CI, physical low-end touch devices, native zoom and screen reader behaviour, external publisher responses and production performance. Automated checks cannot establish full WCAG 2.2 AA conformance.
- This branch does not publish the site. After approval and deployment, verify the deployment revision, direct URLs, assessment resume, scenario replay and exports. For rollback, revert the merged Academic change and rebuild through the existing Pages workflow. Export recent Passport data first. The old editor cannot read new v2-only changes. Do not clear local data or reset unrelated commits.
