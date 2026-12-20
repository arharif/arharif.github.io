# X1 Arcade — Playverse release review

**20 December 2026 · Draft · Hold production**

[41 games and screenshots](games.md) · [Before and after inventory](inventory.csv) · [Acceptance matrix](acceptance.csv) · [Browser observations](evidence/browser-runs.csv) · [Simulation results](evidence/simulation.csv) · [Sports formats](evidence/sports.csv)

![Playverse catalogue on desktop](images/desktop.jpg)

| View | Original | Candidate |
| --- | --- | --- |
| Desktop | [Before](images/baseline.jpg) | [After](images/desktop.jpg) |
| Mobile | [Before](images/baseline-mobile.jpg) | [After](images/mobile.jpg) |

The catalogue captures show the sports build. The in-game images show the earlier gameplay build before the additional match formats. The hero, cover illustrations and scenery are original generated artwork. Three.js and application state drive gameplay. The sports figures and city models still have a more stylised, low-poly appearance than the cinematic references.

| NOVA Skybound | X1 Basketball |
| --- | --- |
| ![Skybound islands](images/x1-super-adventure.jpg) | ![Rooftop match](images/x1-basketball.jpg) |
| **X1 Football** | **Neon Racing** |
| ![Football pitch](images/x1-football.jpg) | ![Racing circuit](images/neon-racing.jpg) |

![Cyber City Guardian](images/cyber-city-guardian.jpg)

## What to try

1. Open `/games/`. Search for the old adventure title, filter by player count, then favourite a title. Clear the filters and check My Library. All 41 titles use the same catalogue, including six cyber missions. The daily challenge changes with the date. Records, distinctions and preferences stay in the browser.
2. Open `/games/?game=x1-super-adventure`. Choose Skybound, Classic or the earlier Odyssey campaign. In Skybound, double jump, glide, land at each fragment, then reach the gate. Two players share the screen. The new campaign has nine stages.
3. Select a two-player match. Default shared controls use WASD, Space and F for P1, and the arrows, Enter and right Shift for P2. Check Arcade settings for remapping. Pass-and-play titles use a shared turn control. A keyboard with limited simultaneous key recognition may need remapping.
4. Try a fixed-duration football match, basketball's three-opponent Street Cup or a best-of-three local cup, then compare the racing camera in solo and local modes. Other local modes include chess, Moroccan cards, bowling, golf, pool, air hockey, tennis and robot arena. No online service is exposed.
5. Start Guardian from the catalogue or use `/world-tour/?mission=guardian`. In co-op the first role isolates faults and the second restores services. Check the map, five worlds and mission debriefs. The cyber games use fictional systems.
6. Switch to lightweight rendering. In the original build, forcing WebGL off sent 35 standard titles to Signal Maze. Each now uses the active game's simulation and scene with a software depth buffer. Cyber missions provide interactive board controls. Loss of the graphics context pauses play and offers recovery. NOVA has a browser regression test for this path.

## Scope and save compatibility

The baseline was [8e4b253](https://github.com/arharif/arharif.github.io/commit/8e4b25317e222b28a945558c71fc38400b28d4a1). Changes are confined to Arcade, its Cyber Worlds modules, art, tests, this review and the two image preloads for `/games` in the prerender script. The lockfile, hosting and publishing workflows are unchanged. [Five screen comparisons](evidence/scope.csv) matched the decoded RGB pixels of the original 1440 × 900 Chromium captures, with reduced motion, for the homepage, About, Academic, Insights and admin entry. This checks their initial view only. No live article was edited or published.

The [inventory](inventory.csv) compares the original registry with the current catalogue and lists the launch paths, engine families, objectives, art files and local control modes. All 41 cover paths resolved in the production build.

The existing IndexedDB database `x1-arcade-v1` and its player record remain in place. No bulk migration or deletion runs on startup. In Arcade settings, export a backup before testing import or reset. Version 1 imports have a 128 KiB limit and check keys and record structure. Replacement requires confirmation. [Storage checks](evidence/storage.txt) used a synthetic earlier record without optional wins or campaign data, a legacy favourite, six old route aliases, invalid records, blocked browser storage and a simulated localStorage write quota. [Journey checks](evidence/journeys.txt) include restore, rejection of malformed backups and preservation of an unrelated key. Only supported campaign and mission checkpoints resume mid-game.

## Test record

Browser checks used Linux, Node 24.24 and disposable Playwright profiles. The catalogue and sports checks use application commit [c93e34c](https://github.com/arharif/arharif.github.io/commit/c93e34c1c844f0eb05744dcc33d5b89edb7ee649) unless specified otherwise. Tests with synthetic input do not establish two-human playability. A win flag describes the solo player or P1. A terminal result may also be a loss or draw.

| Check | Observed coverage |
| --- | --- |
| [41 launches per engine](evidence/browser-runs.csv) | Gameplay build 8e3d175. Chromium 158.0.8127.0, Firefox 159.0 and WebKit 27.2 at 390 × 844 with touch emulation and forced WebGL failure. Each game launched from the catalogue, reopened its URL, accepted input and exercised pause, resume, restart and exit. One Chromium racing assertion sampled the HUD too early. The retest waited for the Resume button and passed. Both rows remain in the file. |
| Local modes | The same file includes 14 Chromium local-mode launches on 8e3d175 at 1100 × 844. Hot-seat and concurrent input use different controls. |
| [Game logic](evidence/simulation.csv) | On c93e34c, 163 scripted configurations across 35 standard games reached a result. 129 set the win flag. Inputs step the game core at 60 Hz without rendering. Assertions include bowling, checkmates, campaign traversal and circuit finishes. |
| [Sports retests](evidence/sports-browsers.csv) | Both updated sports launched in all three browsers. [18 additional matches](evidence/sports.csv) covered solo, P1 and P2 scenarios, three football durations, penalty resolution, clock and points formats and the Street Cup. Chromium also checked match setup after restart. |
| [Unit tests](evidence/unit.txt) | 115 passed across the repository. These include all 18 cyber stages with winning, losing and replay checks. Browser scenarios cover introductory touch victories and keyboard losses. |
| [Browser suite](evidence/browser-suite.txt) | 119 selected Chromium cases across Arcade, campaigns, recovery, navigation, themes and related regressions. |
| [Integrated journeys](evidence/journeys.txt) | Search, filters, Guardian role switching and reload, synthetic controller disconnect, keyboard remapping, card privacy, undo and the probability experiment. |
| Automated accessibility | Catalogue axe checks at 1200 px returned no violations for the selected WCAG 2.0/2.1 A and AA and 2.2 AA tags. No card overflow at widths 320, 390, 768, 1024, 1200 and 1440 px. Manual conformance is open. |
| [Lighthouse](evidence/lighthouse.csv) | Three local mobile runs on the responsive hero build 2a977ad, Lighthouse 13.9.1 with gzip. Median performance 95, accessibility 100, LCP 2.95 s, TBT 62 ms and CLS 0. LCP remains above 2.5 s. No field INP measurement. |
| [Frame samples](evidence/frame-intervals.jsonl) | 60 seconds per flagship on the earlier gameplay build. Chromium at 390 × 844 recorded 57.63–57.99 animation callbacks per second with lightweight rendering and a 16.8 ms p95 interval. These are idle browser callback intervals. Brief loaded software WebGL captures ran much more slowly, roughly 3–13 callbacks per second. Active-match GPU performance is unverified. |

[Previous application CI](https://github.com/arharif/arharif.github.io/actions/runs/50636940695) passed on 2a977ad. [Sports build CI](https://github.com/arharif/arharif.github.io/actions/runs/50679618038) encountered a WebKit installation failure when an Ubuntu package source returned HTTP 403. Consult the PR checks for the latest run.

The implementation uses the repository's React 18.3.1 and Three.js 0.187.0 (MIT), chess.js 1.4.0 (BSD-2-Clause) and lucide-react 0.474.0 (ISC). No new runtime packages. The production dependency audit reported five moderate entries through the shared ExcelJS chain and no high or critical entries. Shared dependency changes are outside this review.

## Open decisions

| ID | Owner | Impact and decision |
| --- | --- | --- |
| QA-01 | Device and accessibility QA | Hold. Run full matches with two people, simultaneous keyboard inputs and physical gamepads. Test real Android Chrome, iOS Safari, desktop Safari, low-end hardware and a reference GPU. Check the screen reader experience, focus, zoom and controls during play. |
| QA-02 | Game design and engineering | Hold. Verify each blueprint's scoring and level objectives, representative old save variations, lost contexts and failed asset requests. Simplified tennis and pool rules, automatic queen promotion, single-avatar football, reused cyber stages and the fidelity of character and infrastructure models remain review items. Match target content and rule coverage before approval. |
| QA-03 | Performance and release QA | Hold. Verify active matches under load on the specified hardware, review LCP, complete the cross-browser checks and establish zero critical or high-impact defects. No release sign-off has been recorded. |

Keep production on its existing version while any gate is open. After a future authorised release, check direct links, all five flagships, forced fallback, saved progress, return navigation and the unaffected routes. For a critical regression, revert the scoped release commit through the existing Pages workflow and recheck those paths. Do not clear browser data.

## Reproduce locally

Use Node 24 and a clean checkout. Run the Playwright suite before starting the separate Pages fixture.

```sh
npm ci
npx playwright install --with-deps chromium firefox webkit
npm run lint
npm test
npm run build
npm run test:e2e -- --project=chromium arcade-rounds odyssey renderer-recovery worlds.spec command-centre universe.spec
node tests/arcade/simulation.mjs
node scripts/serve-pages.mjs
```

From a second shell with the fixture listening on port 4174, run the isolated checks.

```sh
node tests/arcade/playverse.mjs chromium /tmp/arc-chrome
node tests/arcade/playverse.mjs firefox /tmp/arc-firefox
node tests/arcade/playverse.mjs webkit /tmp/arc-webkit
node tests/arcade/playverse.mjs chromium /tmp/arc-local local
node tests/arcade/journeys.mjs
node tests/arcade/storage.mjs
node tests/arcade/capture.mjs /tmp/arc-lite lite 60 x1-super-adventure x1-basketball x1-football neon-racing cyber-city-guardian
```
