# X1 Universe • Release validation

[PR 148](https://github.com/arharif/arharif.github.io/pull/148) · [Source](https://github.com/arharif/arharif.github.io/tree/f7f179cac9652f9d22509568b20baa567b7eab84) · [Implementation notes and assumptions](https://github.com/arharif/arharif.github.io/blob/f7f179cac9652f9d22509568b20baa567b7eab84/docs/connected/README.md) · [Browser checks](https://github.com/arharif/arharif.github.io/actions/runs/50428110882) · [Deployment](https://github.com/arharif/arharif.github.io/actions/runs/50429347053)

Screenshots and QA scripts are archived on a separate validation branch. The production baseline is [5062f24](https://github.com/arharif/arharif.github.io/commit/5062f24bf4f27a103dac4df8f1e8f7bce22a1df6). The reviewed branch is [3da1be0](https://github.com/arharif/arharif.github.io/commit/3da1be0788877acc81184ce28a1bec0ea6f396dc) and the published squash is [f7f179c](https://github.com/arharif/arharif.github.io/commit/f7f179cac9652f9d22509568b20baa567b7eab84).

## Verified

The production build, TypeScript and 90 unit tests passed. The [publishing preflight](https://github.com/arharif/arharif.github.io/actions/runs/50428110884) confirmed six public records and checked anonymous access boundaries. The merged tree matches the tested revision.

| Browser run | Passed | Skipped |
|---|---:|---:|
| Chromium | 237 | 8 |
| Firefox | 193 | 52 |
| WebKit | 193 | 52 |
| Chromium with isolated publishing services | 8 | 0 |

The eight isolated publishing cases ran separately with synthetic identities, including image management, preview, publication and withdrawal. Some rendering and audio cases use the Chromium fixture only. All seven new connected journeys ran on each engine. WebKit is the Playwright engine on Linux. Safari on Apple hardware was not tested.

GitHub Pages confirmed revision `f7f179cac9652f9d22509568b20baa567b7eab84` after deployment, including 47 pages with matching canonical URLs, 35 compiled entry assets, all 35 existing game covers and six new museum images. The [live route list](live-routes.txt) comes from the deployment job. The browser journeys and mobile performance runs used compiled previews.

- The three-card gateway and About Me matched the previous build byte for byte in screenshots at 390 and 1,440 pixels. A content manifest also checked 34 files, including the editor, authentication, article data and database changesets. No live article was changed.
- Chromium review used the compiled Pages build with reduced motion. The ten activities were inspected at 390, 820 and 1,440 pixels. No horizontal viewport overflow or uncaught page error was recorded. Automated WCAG-tagged checks covered two colour schemes and all ten activities. A touch journey earned a three-step weekly emblem. The [tablet handoff checks](navigation.txt) covered all eighteen chapters, their paired debates, all thirteen evidence mappings and eight framework destinations. They also exercised the entry paths from the three platforms.
- All twelve puzzle stages were solved through the mobile controls in Chromium with WebGL disabled. The five tour stops unlocked, the eight incident debriefs matched their calculated scores and the storage-denied case displayed a warning. See the [journey output](journeys.txt) and [additional browser test](depth.mjs).
- The advisory [external reference checks](sources.md) record reachability by URL. Eight of eleven gallery sources returned HTTP 200 in the release run. Two publishers presented access challenges and a PDF exceeded the checker’s size limit. Automated publication checks can encounter challenges and incomplete downloads. Review applicable editions and claims independently.
- A WebKit trace for an earlier candidate measured 4.12 to 1 contrast as the Assurance view faded in. The release keeps labels fully opaque and retains the translation. A [mobile contrast check](contrast.txt) sampled the start, end and three intermediate points at 390 pixels across four themes. The navigation suite uses controlled elapsed time to check Skip and automatic dismissal separately.
- The preflight and isolated authentication tests are complementary. Live authentication, delivery of real emails and writes to production content were outside the test.
- No new application dependency. The existing production audit had five moderate findings from the ExcelJS dependency chain. No high or critical finding was reported. Targeted checks of added text found no credential patterns or disallowed profile content.

## Mobile Lighthouse measurements

One run per page on a local gzip-enabled production build with Chromium and Lighthouse 12.8.2. Mobile network and CPU throttling were simulated. [Raw category scores and selected metrics](lighthouse-summary.json) are available. Scores are lab observations. They cannot establish field Core Web Vitals, INP, WCAG compliance or performance on a particular device.

| Route | Performance | Accessibility | Best practices | SEO | LCP | CLS |
|---|---:|---:|---:|---:|---:|---:|
| [X1 Universe](https://arharif.github.io/) | 88 | 100 | 100 | 100 | 3.76 s | 0.000 |
| [X1 Academic](https://arharif.github.io/x1-academic/) | 95 | 100 | 100 | 100 | 2.58 s | 0.002 |
| [X1 Insights & Innovation](https://arharif.github.io/insights-innovation/) | 89 | 100 | 100 | 100 | 3.54 s | 0.000 |
| [X1 Arcade](https://arharif.github.io/games/) | 90 | 100 | 100 | 100 | 3.44 s | 0.000 |
| [Crisis Room](https://arharif.github.io/crisis-room/) | 95 | 100 | 100 | 100 | 2.67 s | 0.008 |
| [Evidence Passport](https://arharif.github.io/evidence-passport/) | 93 | 100 | 100 | 100 | 2.87 s | 0.008 |
| [Industry Digital Twins](https://arharif.github.io/industry-twins/) | 95 | 100 | 100 | 100 | 2.67 s | 0.008 |
| [Executive Boardroom](https://arharif.github.io/boardroom/) | 97 | 100 | 100 | 100 | 2.39 s | 0.008 |
| [Idea Museum](https://arharif.github.io/idea-museum/) | 91 | 100 | 100 | 100 | 3.31 s | 0.009 |
| [Research Observatory](https://arharif.github.io/observatory/) | 96 | 100 | 100 | 100 | 2.54 s | 0.051 |
| [Counterargument](https://arharif.github.io/counterargument/) | 92 | 100 | 100 | 100 | 3.04 s | 0.009 |
| [Arcade Trials](https://arharif.github.io/arcade-trials/) | 95 | 100 | 100 | 100 | 2.68 s | 0.008 |
| [World Tour](https://arharif.github.io/world-tour/) | 95 | 100 | 100 | 100 | 2.85 s | 0.008 |
| [Field Missions](https://arharif.github.io/field-missions/) | 95 | 100 | 100 | 100 | 2.74 s | 0.008 |

## Limitations and next checks

The 95 performance target was reached on 8 of 14 routes. The LCP target of 2.5 seconds or less was met by 1 of 14 routes. The largest observed CLS was 0.051. Scores across the other three categories were at least 100. Earlier runs varied. For example, four routes reached the performance target in the preceding build. These single samples should not be interpreted as a measured improvement. Prioritise route-specific media delivery and measure user interactions on representative hardware. Review with assistive technologies, physical touch devices and Safari on Apple hardware. Automated retrieval of ISO publications encountered access challenges. Validate the applicable licensed texts independently. The learning models and evidence links are illustrative. They cannot provide certification, independent assurance or empirical forecasts.

## Rollback

Create a branch from current main, run `git revert f7f179cac9652f9d22509568b20baa567b7eab84`, review and merge the revert through GitHub Actions, and verify the resulting Pages revision. The previous site ignores the new local keys. No server migration or account change was made.

## Screenshot review

The captures use the same local Chromium settings for both revisions. They show the bundled catalogue. The production catalogue may differ.

### X1 Universe

| Previous | Release |
|---|---|
| ![Previous desktop X1 Universe](before-home-1440.jpg) | ![Release desktop X1 Universe](after-home-1440.jpg) |
| [Previous mobile](before-home-390.jpg) | [Release mobile](after-home-390.jpg) |

### X1 Academic

| Previous | Release |
|---|---|
| ![Previous desktop X1 Academic](before-x1-academic-1440.jpg) | ![Release desktop X1 Academic](after-x1-academic-1440.jpg) |
| [Previous mobile](before-x1-academic-390.jpg) | [Release mobile](after-x1-academic-390.jpg) |

### X1 Insights & Innovation

| Previous | Release |
|---|---|
| ![Previous desktop X1 Insights & Innovation](before-insights-innovation-1440.jpg) | ![Release desktop X1 Insights & Innovation](after-insights-innovation-1440.jpg) |
| [Previous mobile](before-insights-innovation-390.jpg) | [Release mobile](after-insights-innovation-390.jpg) |

### X1 Arcade

| Previous | Release |
|---|---|
| ![Previous desktop X1 Arcade](before-games-1440.jpg) | ![Release desktop X1 Arcade](after-games-1440.jpg) |
| [Previous mobile](before-games-390.jpg) | [Release mobile](after-games-390.jpg) |

### Crisis Room

[Mobile view](after-crisis-room-390.jpg) · [Desktop view](after-crisis-room-1440.jpg)

![Crisis Room](after-crisis-room-1440.jpg)

### Evidence Passport

[Mobile view](after-evidence-passport-390.jpg) · [Desktop view](after-evidence-passport-1440.jpg)

![Evidence Passport](after-evidence-passport-1440.jpg)

### Industry Digital Twins

[Mobile view](after-industry-twins-390.jpg) · [Desktop view](after-industry-twins-1440.jpg)

![Industry Digital Twins](after-industry-twins-1440.jpg)

### Executive Boardroom

[Mobile view](after-boardroom-390.jpg) · [Desktop view](after-boardroom-1440.jpg)

![Executive Boardroom](after-boardroom-1440.jpg)

### Idea Museum

[Mobile view](after-idea-museum-390.jpg) · [Desktop view](after-idea-museum-1440.jpg)

![Idea Museum](after-idea-museum-1440.jpg)

### Research Observatory

[Mobile view](after-observatory-390.jpg) · [Desktop view](after-observatory-1440.jpg)

![Research Observatory](after-observatory-1440.jpg)

### Counterargument

[Mobile view](after-counterargument-390.jpg) · [Desktop view](after-counterargument-1440.jpg)

![Counterargument](after-counterargument-1440.jpg)

### Arcade Trials

[Mobile view](after-arcade-trials-390.jpg) · [Desktop view](after-arcade-trials-1440.jpg)

![Arcade Trials](after-arcade-trials-1440.jpg)

### World Tour

[Mobile view](after-world-tour-390.jpg) · [Desktop view](after-world-tour-1440.jpg)

![World Tour](after-world-tour-1440.jpg)

### Field Missions

[Mobile view](after-field-missions-390.jpg) · [Desktop view](after-field-missions-1440.jpg)

![Field Missions](after-field-missions-1440.jpg)


## Source files changed

```
docs/connected/BASELINE.md
docs/connected/README.md
docs/connected/protected.sha256
public/art/museum/0.webp
public/art/museum/1.webp
public/art/museum/2.webp
public/art/museum/3.webp
public/art/museum/4.webp
public/art/museum/5.webp
scripts/check-standard-sources.mjs
scripts/prerender.mjs
scripts/verify-deployment.mjs
src/App.tsx
src/academic/console/StandardsLanding.tsx
src/academic/console/console.css
src/components/GamesHub.tsx
src/components/RecoveryBench.tsx
src/components/site-assistant/assistantContext.ts
src/experiences/Boardroom.tsx
src/experiences/Experience.tsx
src/experiences/Gallery.tsx
src/experiences/Observatory.tsx
src/experiences/Passport.tsx
src/experiences/Progress.tsx
src/experiences/Service.tsx
src/experiences/Tour.tsx
src/experiences/Trials.tsx
src/experiences/budget.ts
src/experiences/evidence.ts
src/experiences/exhibitions.ts
src/experiences/experiences.css
src/experiences/experiment.ts
src/experiences/industry.ts
src/experiences/missions.ts
src/experiences/puzzles.ts
src/experiences/registry.ts
src/experiences/storage.ts
src/experiences/ui.tsx
src/lib/siteAssistant.ts
src/lib/siteSearch.ts
src/pages/Insights.tsx
src/pages/KnowledgeAtlas.tsx
tests/connected.test.ts
tests/e2e/assurance.spec.ts
tests/e2e/connected.spec.ts
tests/e2e/elite-journeys.spec.ts
tests/protection.test.ts
```
