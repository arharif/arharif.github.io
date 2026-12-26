# arharif.github.io

See the [X1 Universe release candidate](docs/next/README.md) for the responsive gateway, Assurance Studio, Arcade recovery, test evidence and [remaining work](docs/next/ROADMAP.md).

A React and TypeScript site containing the professional gateway, published content, games, administration and X1 Academic. The academy is rooted at `/x1-academic` and adds connected learning, fictional case studies and five interactive laboratories for cybersecurity, governance, risk and AI.

Use Node.js 24 and npm. Install with `npm ci`, then run `npm run dev -- --host 0.0.0.0 --port 5173 --strictPort`. Local academic learning works without credentials. The owner publishing setup, security changes and measured browser results are documented in the [Elite release review](docs/elite-review/README.md).

Run `npm run lint`, `npm test` and `npm run build`. The build includes static academic route documents, lesson text, canonical metadata and an extended sitemap. Run `npm run test:e2e` after building, with system Chromium or Playwright Chromium installed. Run `npm run check:links` to update the source reachability report.

The X1 Academic console has eleven framework and practice areas. Each offers Learn, Assess & Simulate and Plan & Implement, plus a one-click fictional demo. Assessment and demo projects use separate browser-local records and can be exported. Remediation estimates update from assessed gaps. The Academic Library links to advanced tools, including the full NIST catalogues, spreadsheet risk analytics, privacy assessment and the existing learning curriculum.

The gateway offers Diplomatic Ivory, Sovereign Navy, Imperial Gold, Emerald Accord, Royal Amethyst and Obsidian Graphite. Theme preferences carry across the site. See the [Sovereign assessment guide](docs/sovereign.md) for scope, reporting and evidence rules. Arcade retains 35 titles and adds three Sunken Gardens stages within X1 Super Adventure. See the [X1 Elite release review](docs/x1-elite-release/README.md) for publisher sources, build validation, benchmarks and screenshots.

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
