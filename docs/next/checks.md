# Recorded test results

Local production build of `f53ac7b` using the [acceptance selection](acceptance.list). See [validation](VALIDATION.md) for scope, known issues and commands.

## Chromium

All 57 selected tests passed on the same build with one worker. Elapsed times include test setup and browser actions.

| Test file | Passing check | Time |
| --- | --- | ---: |
| [`arcade-rounds.spec.ts`](../../tests/e2e/arcade-rounds.spec.ts) | the catalogue loads original covers, filters and persisted favorites | 5.3s |
| [`arcade-rounds.spec.ts`](../../tests/e2e/arcade-rounds.spec.ts) | X1 Super Adventure renders and handles its own controls, pause and restart | 4.5s |
| [`arcade-rounds.spec.ts`](../../tests/e2e/arcade-rounds.spec.ts) | Neon Racing renders and handles its own controls, pause and restart | 5.6s |
| [`arcade-rounds.spec.ts`](../../tests/e2e/arcade-rounds.spec.ts) | Space Explorer renders and handles its own controls, pause and restart | 4.6s |
| [`arcade-rounds.spec.ts`](../../tests/e2e/arcade-rounds.spec.ts) | touch bowling releases a ball, records pins and supports fullscreen and quality changes | 4.7s |
| [`arcade-rounds.spec.ts`](../../tests/e2e/arcade-rounds.spec.ts) | unsupported WebGL gives a recovery message | 1.1s |
| [`arcade-rounds.spec.ts`](../../tests/e2e/arcade-rounds.spec.ts) | starting a game updates the recent list across reloads | 2.8s |
| [`assurance.spec.ts`](../../tests/e2e/assurance.spec.ts) | a dated DORA test survives reload and reconciles with three project exports | 4.6s |
| [`assurance.spec.ts`](../../tests/e2e/assurance.spec.ts) | mobile assurance view can filter, search and inspect the fictional project | 1.9s |
| [`assurance.spec.ts`](../../tests/e2e/assurance.spec.ts) | a task needs a reviewer before its validation reaches reporting | 1.9s |
| [`command-centre.spec.ts`](../../tests/e2e/command-centre.spec.ts) | saved tools and favourite games follow keyboard users across shells | 2.4s |
| [`command-centre.spec.ts`](../../tests/e2e/command-centre.spec.ts) | a small touchscreen can use search without persistent storage | 1.3s |
| [`command-centre.spec.ts`](../../tests/e2e/command-centre.spec.ts) | new gateway responds to pointing, respects reduced motion and passes automated contrast checks | 3.8s |
| [`command-centre.spec.ts`](../../tests/e2e/command-centre.spec.ts) | reading history and saved articles follow the reader into the command centre | 2.2s |
| [`command-centre.spec.ts`](../../tests/e2e/command-centre.spec.ts) | sound requires a gesture and stops on game entry | 1.8s |
| [`console.spec.ts`](../../tests/e2e/console.spec.ts) | personal work, demo edits, reset, blank and JSON recovery use independent slots | 4.8s |
| [`console.spec.ts`](../../tests/e2e/console.spec.ts) | control ratings update profile, radar, evidence and linked remediation | 2.2s |
| [`console.spec.ts`](../../tests/e2e/console.spec.ts) | CSV, Excel and manual risk records recalculate risk distribution and treatment simulation | 2.4s |
| [`console.spec.ts`](../../tests/e2e/console.spec.ts) | editing Gantt dates and effort reschedules dependencies and moving a Kanban task updates progress | 2.0s |
| [`console.spec.ts`](../../tests/e2e/console.spec.ts) | main-site navigation, resource links, themes, keyboard and responsive layouts | 13.9s |
| [`elite-journeys.spec.ts`](../../tests/e2e/elite-journeys.spec.ts) | public journeys at 1440 pixels › professional profile and contributor email | 1.1s |
| [`elite-journeys.spec.ts`](../../tests/e2e/elite-journeys.spec.ts) | public journeys at 1440 pixels › Academic demo, published article and registration-free play | 3.8s |
| [`elite-journeys.spec.ts`](../../tests/e2e/elite-journeys.spec.ts) | public journeys at 390 pixels › professional profile and contributor email | 1.1s |
| [`elite-journeys.spec.ts`](../../tests/e2e/elite-journeys.spec.ts) | public journeys at 390 pixels › Academic demo, published article and registration-free play | 2.3s |
| [`elite-journeys.spec.ts`](../../tests/e2e/elite-journeys.spec.ts) | global search groups results, supports keys and preserves the full search query | 1.5s |
| [`elite-journeys.spec.ts`](../../tests/e2e/elite-journeys.spec.ts) | home journeys repeat, internal and history navigation stay immediate | 2.7s |
| [`elite-journeys.spec.ts`](../../tests/e2e/elite-journeys.spec.ts) | X1 Arcade shows its own scene on repeated home navigation | 1.9s |
| [`elite-journeys.spec.ts`](../../tests/e2e/elite-journeys.spec.ts) | Insights & Innovation shows its own scene on repeated home navigation | 1.8s |
| [`elite-journeys.spec.ts`](../../tests/e2e/elite-journeys.spec.ts) | Onyx Black search overlay meets automated accessibility rules | 2.5s |
| [`elite-journeys.spec.ts`](../../tests/e2e/elite-journeys.spec.ts) | Mature White search overlay meets automated accessibility rules | 2.6s |
| [`framework-accuracy.spec.ts`](../../tests/e2e/framework-accuracy.spec.ts) | an assessment links its finding and a matching risk to an automatically scheduled work package | 4.6s |
| [`learning-workbook.spec.ts`](../../tests/e2e/learning-workbook.spec.ts) | AI RMF demo preserves the learning figure and assessment tab, with an actual Excel workbook | 2.1s |
| [`learning-workbook.spec.ts`](../../tests/e2e/learning-workbook.spec.ts) | workbook treats a spreadsheet-looking finding as inert text | 1.9s |
| [`odyssey.spec.ts`](../../tests/e2e/odyssey.spec.ts) | a keyboard jump earns a real IndexedDB checkpoint and resumes without a completed round | 4.9s |
| [`pages-smoke.spec.ts`](../../tests/e2e/pages-smoke.spec.ts) | the sitemap resolves to compiled Pages documents and their local entry assets | 328ms |
| [`pages-smoke.spec.ts`](../../tests/e2e/pages-smoke.spec.ts) | the homepage selects the matching art without fetching retired preloads | 714ms |
| [`renderer-recovery.spec.ts`](../../tests/e2e/renderer-recovery.spec.ts) | a real WebGL loss pauses the same round and restoration allows safe resume | 5.5s |
| [`renderer-recovery.spec.ts`](../../tests/e2e/renderer-recovery.spec.ts) | blocked graphics offers pre-launch touch practice without creating a recent game | 1.4s |
| [`theme-identity.spec.ts`](../../tests/e2e/theme-identity.spec.ts) | professional identities and theme controls at 1440px | 3.2s |
| [`theme-identity.spec.ts`](../../tests/e2e/theme-identity.spec.ts) | professional identities and theme controls at 390px | 2.8s |
| [`theme-identity.spec.ts`](../../tests/e2e/theme-identity.spec.ts) | the X1 face responds to a pending request and a failed guide load | 1.0s |
| [`theme-identity.spec.ts`](../../tests/e2e/theme-identity.spec.ts) | the animated brand responds to hover and returns to Home | 1.5s |
| [`universe.spec.ts`](../../tests/e2e/universe.spec.ts) | Midnight Blue persists and reaches shared surfaces | 3.9s |
| [`universe.spec.ts`](../../tests/e2e/universe.spec.ts) | Aurora persists and reaches shared surfaces | 3.9s |
| [`universe.spec.ts`](../../tests/e2e/universe.spec.ts) | all 16 swatches fit and activate at 1440px | 4.0s |
| [`universe.spec.ts`](../../tests/e2e/universe.spec.ts) | all 16 swatches fit and activate at 768px | 3.7s |
| [`universe.spec.ts`](../../tests/e2e/universe.spec.ts) | all 16 swatches fit and activate at 390px | 3.4s |
| [`universe.spec.ts`](../../tests/e2e/universe.spec.ts) | Midnight Blue cinematic round trip and browser history | 3.5s |
| [`universe.spec.ts`](../../tests/e2e/universe.spec.ts) | Aurora cinematic round trip and browser history | 3.5s |
| [`universe.spec.ts`](../../tests/e2e/universe.spec.ts) | gateway destinations, keyboard palette and reduced motion | 1.2s |
| [`x1-elite.spec.ts`](../../tests/e2e/x1-elite.spec.ts) | executive evidence and effectiveness use the applicable population | 2.2s |
| [`x1-universe.spec.ts`](../../tests/e2e/x1-universe.spec.ts) | Simplified homepage, scenario comparison and framework handoff at 390 | 2.6s |
| [`x1-universe.spec.ts`](../../tests/e2e/x1-universe.spec.ts) | Simplified homepage, scenario comparison and framework handoff at 1440 | 2.8s |
| [`x1-universe.spec.ts`](../../tests/e2e/x1-universe.spec.ts) | A missing WebGL context offers keyboard-accessible practice | 1.2s |
| [`x1-universe.spec.ts`](../../tests/e2e/x1-universe.spec.ts) | The evidence queue automatically links a rated gap and exposes its plan | 1.3s |
| [`x1-universe.spec.ts`](../../tests/e2e/x1-universe.spec.ts) | Direct search links have a real Pages document | 560ms |
| [`x1-universe.spec.ts`](../../tests/e2e/x1-universe.spec.ts) | Research is available through Insights and absent from About Me | 1.4s |

## Node unit tests

All 81 passed with no skips or cancellations.

```text
✔ risk indices enforce rating bounds and category edges (1.555197ms)
✔ control assertions require owner, evidence and exclusion justification (0.244151ms)
✔ incident actions depend on evidence and reject unknown actions (0.166133ms)
✔ metrics match hand-counted inputs including zero division (0.246154ms)
✔ experiments reproduce exactly and threshold moves counts monotonically (2.788924ms)
✔ budget calculation deduplicates selections and reports constraints (0.219524ms)
✔ CSV quotes content and neutralises spreadsheet formula injection (0.308349ms)
✔ case import validates format, size and scenario identifiers (0.786346ms)
✔ progress round-trip validates stored data and experimental bounds (0.640775ms)
✔ published content, frameworks and case identifiers are coherent (0.451858ms)
✔ resource filtering composes domain, role and keywords (0.396133ms)
✔ reasoning coverage reports gaps instead of claiming semantic judgement (0.635437ms)
✔ imports reject deeply nested payloads and invalid time metadata (0.310632ms)
✔ academic policy preserves the configured HTTPS backend and rejects unsafe origins (0.947082ms)
✔ Ronda uses the 40-card order, captures a matching ascending run and scores declarations (1.37287ms)
✔ Hez Jouj stacking, skipping and suit matches are distinct (0.147384ms)
✔ blackjack adjusts multiple aces, and Hold’em ranks the best five cards (1.810285ms)
✔ outage provides only bundled notes and indicates partial coverage (1.11758ms)
✔ a missing topic index preserves public articles and excludes drafts (0.560523ms)
✔ an empty live publication stays empty (0.176318ms)
✔ Search matches acronyms, Unicode and punctuation consistently (1.079362ms)
✔ selection changes profile recommendations and excludes the selection (9.16661ms)
✔ each required explorer selection has distinct, self-excluding recommendations (2.796315ms)
✔ reading time counts visible Unicode words and literal code, excludes links and image syntax (1.698225ms)
✔ private upload validator checks container bytes, terminator and length (5.881511ms)
✔ placing blocks trims overlap, misses end play, twelve layers win (0.903395ms)
✔ bubble collisions pop once, clear the board and end a three-life round (0.583568ms)
✔ enterprise references are unique and every published group has substantive entries (1.414262ms)
✔ platform adventure clears all three gardens with jump and movement inputs (22.384205ms)
✔ racing clears three circuits by steering around traffic and has a timeout (13.500576ms)
✔ factory advances all shifts, rewards timing and loses after five misses (6.85338ms)
✔ every SP 800-53 entry, enhancement and SP 800-53B membership matches the pinned NIST import (23.687152ms)
✔ CSF Core outcomes map to their actual parent category and function (0.848701ms)
✔ EU article indexes cover published chapters and separately trace AI Act insertions (0.732255ms)
✔ ISO and PCI references have distinct IDs, expected group sizes and official edition links (1.087875ms)
✔ AI RMF 1.0 maps 72 uniquely identified outcomes to individual exercises and evidence (2.364108ms)
✔ each ISO reference and PCI objective has a nonempty original review prompt (2.477ms)
✔ IAM migration enforces live sessions, role isolation, bound TOTP, inactivity and protected editorial objects (3500.146078ms)
✔ every catalogue roadmap is schedulable, traceable, serialisable and idempotent (37.344787ms)
✔ a complete 106-gap profile retains assessment claims and bounded dependency fan-in (8.812983ms)
✔ roadmap size limits reject generation without losing existing learner work (1.124143ms)
✔ Restore the garden bridge is reachable with movement, jump and dash alone (4.678176ms)
✔ Floating sanctuary is reachable with movement, jump and dash alone (4.148844ms)
✔ The wind mechanism is reachable with movement, jump and dash alone (3.006438ms)
✔ double jump and glide are bounded, falling costs hearts and ends the run (1.296903ms)
✔ documented publishing and media policies enforce guest, member and editorial access in PostgreSQL (1557.166692ms)
✔ Queue clearance includes arriving work and rounds up (1.08205ms)
✔ Insufficient capacity and empty queues (0.149065ms)
✔ Scenario links ignore off-grid, unsafe and malformed inputs (0.978303ms)
✔ dated evidence requires a procedure, current validity and a recorded pass (0.79025ms)
✔ decisions and validated tasks require supporting records (4.968052ms)
✔ expanded standards preserve official NIST editions and distinguish legal instruments (1.644126ms)
✔ CSF architecture uses all six Functions and source-linked category identifiers (0.211348ms)
✔ Gantt calendar-month ticks handle leap years and bound rendering work (0.502227ms)
✔ maturity uses eligible population, explicit zero, justified exclusions and unknowns (2.823233ms)
✔ maturity boundary/property sweep reproduces all small weighted means (1.251259ms)
✔ recording a stale profile draft preserves stable identity and later risk/action links (0.839408ms)
✔ reviewed/tested evidence requires reference/reviewer; invalid levels and unjustified exclusions fail (2.959078ms)
✔ scheduler respects weekends/holidays, finish-to-start, zero-work milestone and cost (0.843523ms)
✔ resource levelling differs from dependency-only slack; cycles/missing links and excessive work fail (0.557322ms)
✔ scheduler property: dependency dates and same-resource intervals never overlap (1.162505ms)
✔ privacy scoring enforces ordinal bounds and distinct inherent/residual judgements (0.332793ms)
✔ validated tasks need progress/evidence/reviewer; proposals never mutate assessments (0.3774ms)
✔ project round trip preserves drafts, enforces version/organisation/references and rejects hostile keys/size (10.981149ms)
✔ report reconciles and remains detached from later source mutation (0.502989ms)
✔ NIST source contains full active controls/objectives and four exact baseline profiles (12.096543ms)
✔ XLSX ZIP preflight rejects malformed archives and expansion bombs before parser (54.717442ms)
✔ all CMS content operations use the deployed content table contract (0.915872ms)
✔ the keepalive probes the same deployed content table (0.134023ms)
✔ approved palettes provide readable text and cover every historic preference (4.496959ms)
✔ all maze levels connect the player, crystal and exit (5.11272ms)
✔ runner jumps, collects coins and stops scoring after a collision (0.607988ms)
✔ rocket movement and projectiles, pixel movement and damage immunity (0.396699ms)
✔ XP uses completed rounds, high scores never decrease, UTC challenge awards once per day (1.134233ms)
✔ keepalive uses job environment bindings in secret-dependent conditions (1.340453ms)
✔ risk analysis excludes closed exposure and counts dated overdue, evidence and owner records (1.738645ms)
✔ validation checks bounds, duplicate IDs, dates, statuses and fallback residual ratings (1.406493ms)
✔ spreadsheet mapping validates rows atomically and identifies source row numbers (0.507897ms)
✔ CSV handles quotes, BOM, CRLF and embedded newlines; rejects unclosed input (0.640176ms)
✔ CSF source snapshot contains six Functions, 22 Categories and 106 unique outcomes (0.567207ms)
✔ AI thresholds operate on the same reproducible data and preserve confusion count totals (6.788389ms)
```
