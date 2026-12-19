# Changed files

Compared with `d260715`, this branch adds 69 files and modifies 34. No paths were deleted. The deployment workflows are unchanged.

## Gateway and shared components

| Change | File |
| --- | --- |
| Modified | [`src/App.tsx`](../../src/App.tsx) |
| Added | [`src/components/CommandLibrary.tsx`](../../src/components/CommandLibrary.tsx) |
| Modified | [`src/components/GlobalSearch.tsx`](../../src/components/GlobalSearch.tsx) |
| Modified | [`src/components/SiteSearchButton.tsx`](../../src/components/SiteSearchButton.tsx) |
| Modified | [`src/lib/palettes.ts`](../../src/lib/palettes.ts) |
| Modified | [`src/lib/siteSearch.ts`](../../src/lib/siteSearch.ts) |
| Modified | [`src/main.tsx`](../../src/main.tsx) |
| Modified | [`src/pages/ArticleCollections.tsx`](../../src/pages/ArticleCollections.tsx) |
| Modified | [`src/pages/Gateway.tsx`](../../src/pages/Gateway.tsx) |
| Added | [`src/styles/gateway.css`](../../src/styles/gateway.css) |
| Modified | [`src/styles/premiumThemes.css`](../../src/styles/premiumThemes.css) |
| Modified | [`src/styles/universe.css`](../../src/styles/universe.css) |

## Academic workflow and exports

| Change | File |
| --- | --- |
| Added | [`src/academic/console/Assurance.tsx`](../../src/academic/console/Assurance.tsx) |
| Modified | [`src/academic/console/Console.tsx`](../../src/academic/console/Console.tsx) |
| Modified | [`src/academic/console/Controls.tsx`](../../src/academic/console/Controls.tsx) |
| Modified | [`src/academic/console/Planner.tsx`](../../src/academic/console/Planner.tsx) |
| Modified | [`src/academic/console/assessmentWorkbook.ts`](../../src/academic/console/assessmentWorkbook.ts) |
| Added | [`src/academic/console/assurance.css`](../../src/academic/console/assurance.css) |
| Added | [`src/academic/console/briefing.ts`](../../src/academic/console/briefing.ts) |
| Modified | [`src/academic/console/console.css`](../../src/academic/console/console.css) |
| Added | [`src/academic/console/deck.ts`](../../src/academic/console/deck.ts) |
| Modified | [`src/academic/console/project.ts`](../../src/academic/console/project.ts) |
| Added | [`src/academic/console/reportData.ts`](../../src/academic/console/reportData.ts) |
| Added | [`src/academic/console/review.ts`](../../src/academic/console/review.ts) |
| Added | [`src/academic/console/trace.ts`](../../src/academic/console/trace.ts) |

## Arcade and campaign

| Change | File |
| --- | --- |
| Modified | [`src/components/GamesHub.tsx`](../../src/components/GamesHub.tsx) |
| Modified | [`src/components/arcade/entertainment/PlayGame.tsx`](../../src/components/arcade/entertainment/PlayGame.tsx) |
| Modified | [`src/components/arcade/entertainment/QuietMaze.tsx`](../../src/components/arcade/entertainment/QuietMaze.tsx) |
| Modified | [`src/components/arcade/entertainment/arcadePremium.css`](../../src/components/arcade/entertainment/arcadePremium.css) |
| Modified | [`src/components/arcade/entertainment/catalogue.ts`](../../src/components/arcade/entertainment/catalogue.ts) |
| Added | [`src/components/arcade/entertainment/celestial.ts`](../../src/components/arcade/entertainment/celestial.ts) |
| Added | [`src/components/arcade/entertainment/graphics.ts`](../../src/components/arcade/entertainment/graphics.ts) |
| Modified | [`src/components/arcade/entertainment/world.ts`](../../src/components/arcade/entertainment/world.ts) |
| Added | [`src/components/arcade/library.ts`](../../src/components/arcade/library.ts) |
| Added | [`src/components/arcade/odyssey.ts`](../../src/components/arcade/odyssey.ts) |
| Modified | [`src/components/arcade/progress.ts`](../../src/components/arcade/progress.ts) |

## Static assets, notices and metadata

| Change | File |
| --- | --- |
| Modified | [`index.html`](../../index.html) |
| Added | [`public/art/gateway/academic-small.webp`](../../public/art/gateway/academic-small.webp) |
| Added | [`public/art/gateway/academic.webp`](../../public/art/gateway/academic.webp) |
| Added | [`public/art/gateway/games-small.webp`](../../public/art/gateway/games-small.webp) |
| Added | [`public/art/gateway/games.webp`](../../public/art/gateway/games.webp) |
| Added | [`public/art/gateway/insights-small.webp`](../../public/art/gateway/insights-small.webp) |
| Added | [`public/art/gateway/insights.webp`](../../public/art/gateway/insights.webp) |
| Added | [`public/art/gateway/orbits.svg`](../../public/art/gateway/orbits.svg) |
| Added | [`public/fonts/Newsreader-OFL.txt`](../../public/fonts/Newsreader-OFL.txt) |
| Added | [`public/fonts/newsreader-italic.woff2`](../../public/fonts/newsreader-italic.woff2) |
| Added | [`public/fonts/newsreader-normal.woff2`](../../public/fonts/newsreader-normal.woff2) |
| Added | [`public/licenses/executive-reports.txt`](../../public/licenses/executive-reports.txt) |
| Added | [`public/manifest.webmanifest`](../../public/manifest.webmanifest) |
| Modified | [`public/sitemap.xml`](../../public/sitemap.xml) |

## Build, dependencies and checks

| Change | File |
| --- | --- |
| Modified | [`package-lock.json`](../../package-lock.json) |
| Modified | [`package.json`](../../package.json) |
| Added | [`scripts/measure-surfaces.mjs`](../../scripts/measure-surfaces.mjs) |
| Modified | [`scripts/prerender.mjs`](../../scripts/prerender.mjs) |
| Modified | [`scripts/serve-pages.mjs`](../../scripts/serve-pages.mjs) |
| Added | [`tests/e2e/assurance.spec.ts`](../../tests/e2e/assurance.spec.ts) |
| Added | [`tests/e2e/command-centre.spec.ts`](../../tests/e2e/command-centre.spec.ts) |
| Modified | [`tests/e2e/framework-accuracy.spec.ts`](../../tests/e2e/framework-accuracy.spec.ts) |
| Modified | [`tests/e2e/learning-workbook.spec.ts`](../../tests/e2e/learning-workbook.spec.ts) |
| Added | [`tests/e2e/odyssey.spec.ts`](../../tests/e2e/odyssey.spec.ts) |
| Added | [`tests/e2e/pages-smoke.spec.ts`](../../tests/e2e/pages-smoke.spec.ts) |
| Added | [`tests/e2e/renderer-recovery.spec.ts`](../../tests/e2e/renderer-recovery.spec.ts) |
| Modified | [`tests/e2e/universe.spec.ts`](../../tests/e2e/universe.spec.ts) |
| Added | [`tests/odyssey.test.ts`](../../tests/odyssey.test.ts) |
| Added | [`tests/review.test.ts`](../../tests/review.test.ts) |
| Modified | [`tests/universe.test.ts`](../../tests/universe.test.ts) |

## Review documents and examples

| Change | File |
| --- | --- |
| Modified | [`README.md`](../../README.md) |
| Added | [`docs/next/FILES.md`](../../docs/next/FILES.md) |
| Added | [`docs/next/README.md`](../../docs/next/README.md) |
| Added | [`docs/next/ROADMAP.md`](../../docs/next/ROADMAP.md) |
| Added | [`docs/next/VALIDATION.md`](../../docs/next/VALIDATION.md) |
| Added | [`docs/next/acceptance.list`](../../docs/next/acceptance.list) |
| Added | [`docs/next/checks.md`](../../docs/next/checks.md) |
| Added | [`docs/next/examples/dora.pdf`](../../docs/next/examples/dora.pdf) |
| Added | [`docs/next/examples/dora.pptx`](../../docs/next/examples/dora.pptx) |
| Added | [`docs/next/examples/dora.xlsx`](../../docs/next/examples/dora.xlsx) |

## Screenshots and measurements

| Change | File |
| --- | --- |
| Added | [`docs/next/after/academy-1440.jpg`](../../docs/next/after/academy-1440.jpg) |
| Added | [`docs/next/after/academy-390.jpg`](../../docs/next/after/academy-390.jpg) |
| Added | [`docs/next/after/academy-820.jpg`](../../docs/next/after/academy-820.jpg) |
| Added | [`docs/next/after/arcade-1440.jpg`](../../docs/next/after/arcade-1440.jpg) |
| Added | [`docs/next/after/arcade-390.jpg`](../../docs/next/after/arcade-390.jpg) |
| Added | [`docs/next/after/arcade-820.jpg`](../../docs/next/after/arcade-820.jpg) |
| Added | [`docs/next/after/game-lift.jpg`](../../docs/next/after/game-lift.jpg) |
| Added | [`docs/next/after/game-new.jpg`](../../docs/next/after/game-new.jpg) |
| Added | [`docs/next/after/game-retained.jpg`](../../docs/next/after/game-retained.jpg) |
| Added | [`docs/next/after/game-wind.jpg`](../../docs/next/after/game-wind.jpg) |
| Added | [`docs/next/after/home-1440.jpg`](../../docs/next/after/home-1440.jpg) |
| Added | [`docs/next/after/home-390.jpg`](../../docs/next/after/home-390.jpg) |
| Added | [`docs/next/after/home-820.jpg`](../../docs/next/after/home-820.jpg) |
| Added | [`docs/next/after/metrics.json`](../../docs/next/after/metrics.json) |
| Added | [`docs/next/after/studio-phone.jpg`](../../docs/next/after/studio-phone.jpg) |
| Added | [`docs/next/after/studio.jpg`](../../docs/next/after/studio.jpg) |
| Added | [`docs/next/before/academy-1440.jpg`](../../docs/next/before/academy-1440.jpg) |
| Added | [`docs/next/before/academy-390.jpg`](../../docs/next/before/academy-390.jpg) |
| Added | [`docs/next/before/academy-820.jpg`](../../docs/next/before/academy-820.jpg) |
| Added | [`docs/next/before/arcade-1440.jpg`](../../docs/next/before/arcade-1440.jpg) |
| Added | [`docs/next/before/arcade-390.jpg`](../../docs/next/before/arcade-390.jpg) |
| Added | [`docs/next/before/arcade-820.jpg`](../../docs/next/before/arcade-820.jpg) |
| Added | [`docs/next/before/game-classic.jpg`](../../docs/next/before/game-classic.jpg) |
| Added | [`docs/next/before/home-1440.jpg`](../../docs/next/before/home-1440.jpg) |
| Added | [`docs/next/before/home-390.jpg`](../../docs/next/before/home-390.jpg) |
| Added | [`docs/next/before/home-820.jpg`](../../docs/next/before/home-820.jpg) |
| Added | [`docs/next/before/metrics.json`](../../docs/next/before/metrics.json) |
