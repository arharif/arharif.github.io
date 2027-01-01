# arharif.github.io

X1 Academic contains 11 courses, 92 lessons and 11 calculation exercises. New fictional demos include 66 risks per framework. The 45-entry Arcade registry includes World and three independent games. See the [V8 verification and retirement notes](docs/v8.md) for limits and test commands.

Arcade includes 45 entries including World and three sandboxed games by Prateek from [90s Games](https://github.com/prateek121/90s-games/tree/96fdf68eb30404d315bcb77bde3b2585c7e9844d) under the [MIT licence](public/arcade/independent/LICENSE.txt). Their scores last for the session. The retired 2048 game’s previous saves remain in Arcade backups. Run the catalogue and game tests with `npx playwright test arcade-rounds.spec.ts v7.spec.ts v8.spec.ts` after building.

See the [previous release notes](docs/next/README.md) for the responsive gateway, Assurance Studio, Arcade recovery, test evidence and [remaining work](docs/next/ROADMAP.md).

A React and TypeScript site containing the professional gateway, published content, games, administration and X1 Academic. The academy is rooted at `/x1-academic` and adds connected learning, fictional case studies and four Cyber Labs for cybersecurity, governance, risk and AI.

Use Node.js 24 and npm. Install with `npm ci`, then run `npm run dev -- --host 0.0.0.0 --port 5173 --strictPort`. Local academic learning works without credentials. The owner publishing setup, security changes and measured browser results are documented in the [Elite release review](docs/elite-review/README.md).

Run `npm run lint`, `npm test` and `npm run build`. The build includes static academic route documents, lesson text, canonical metadata and an extended sitemap. Run `npm run test:e2e` after building, with system Chromium or Playwright Chromium installed. Run `npm run check:links` to update the source reachability report.

Use Frameworks for courses and guided cases, Cyber Labs for the four simulations and Workspaces for local work and recovery. Workspaces, learning history and Arcade progress are browser-local. Keep separate backups before resetting or changing browsers.

Global appearance offers nine choices. See the [V10 verification guide](docs/v10.md) for staged changes and release checks. Arcade uses independent Classic and Summer Lounge settings. [Privacy and security disclosures](https://arharif.github.io/trust/) · [Publishing access](docs/publishing-sign-in.md).


- [Architecture, data contracts and route inventory](docs/x1-academic/ARCHITECTURE.md)
- [Design and accessibility](docs/x1-academic/DESIGN_SYSTEM.md)
- [Content authoring and resource review](docs/x1-academic/CONTENT_GUIDELINES.md)
- [Framework sources and verification status](docs/x1-academic/FRAMEWORK_SOURCES.md)
- [Simulation calculations and limitations](docs/x1-academic/SIMULATION_METHODOLOGY.md)
- [Security review](docs/x1-academic/SECURITY_REVIEW.md)
- [Executed test report](docs/x1-academic/TEST_REPORT.md)
- [Development, testing and deployment checklist](docs/x1-academic/RELEASE_CHECKLIST.md)
- [Remaining product scope](docs/x1-academic/ROADMAP.md)

All case companies and generated security evidence are fictional. The academy creates educational reports from learner selections. Its simulations provide practice with explicit assumptions and do not establish real compliance, operational safety or professional certification.
