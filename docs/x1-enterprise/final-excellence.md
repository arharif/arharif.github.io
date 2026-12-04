# X1 Final Excellence Programme

## Baseline and acceptance criteria

The production baseline is `ba130aa1e21e9b0db350a984b6aad36e17825105`. Preserve the two approved identities, published material, framework and game inventory, and browser-local data. Award each criterion its listed points only when observed evidence covers it. Unverified work earns no points. Compare the same fixtures and test settings before and after where measurements are available.

| Domain | Weight | Evidence required |
|---|---:|---|
| Security and authentication | 15 | 5 for native code delivery and verification against real Supabase Auth and an SMTP receiver. 4 for database enforcement against password-only, unapproved, stale, replayed and revoked sessions, with storage and API checks. 3 for hosted Auth delivery acceptance and live protected/public endpoint checks. 3 for completed sign-in for both approved production mailboxes after release. |
| Functional reliability | 15 | 6 for a repository build, unit checks and browser matrix. 5 for private draft, preview, publish and withdraw coverage with real Auth and PostgreSQL. 4 for verified live revision and public route checks with existing publishing data preserved. |
| Visual identity and themes | 15 | 6 for the four theme palettes and consistent public/workspace components at mobile and desktop widths. 5 for Arcade isolation and global theme restoration. 4 for three clear homepage destinations, creator attribution and intact branding. |
| X1 Academic | 15 | 5 for 11 frameworks in four categories with working filters, sources and personal-project resumption. 5 for the three commissioned demos with editable workpapers, computed outcomes, risk and implementation links. 5 for workbook exports, editable evidence, current and target ratings and demo isolation checks. |
| X1 Arcade | 10 | 5 when every game starts a WebGL scene, responds to its own demonstrated input, and supports pause, restart and exit. 3 for catalogue navigation, recent games, favorites, controls, performance and fictional points checks. 2 for a complete play-through of all games at multiple difficulties on real mobile and desktop hardware. |
| User experience and accessibility | 10 | 4 for measured WCAG A/AA automated checks across the representative public routes and palettes. 3 for keyboard, touch, reduced motion and the three cinematic routes. 3 for manual screen-reader and WCAG 2.2 AA conformance across all interfaces, including charts and gameplay. |
| Professional and editorial content | 10 | 4 for local portrait, downloadable CV and source-linked research with accurate designations. 4 for featured and recent articles, bookmark discovery, related content and valid article metadata. 2 for issuer-verified professional certifications and approved anonymized client engagements. |
| Performance and SEO | 5 | 3 when all five public landing pages score at least 95 in Lighthouse performance under the stated mobile conditions. 2 when those pages reach 95 in the other three categories and publication routes have valid canonical metadata. |
| Code quality and maintainability | 5 | 3 for passing TypeScript, unit, dependency and publishing preflight checks. 2 for a documented rollback, clear operational guidance and a repeatable release. |

## Measurement method

Use clean builds with the same environment and HTML compression, Chromium with a cold profile, the Lighthouse default mobile emulation and simulated throttling, and a loopback Pages server. Record Performance, Accessibility, Best Practices and SEO in that order. Treat WebGL gameplay separately with Playwright running the genuine game renderer. Record which tests use disposable accounts and which requests touch production.

For the credential and professional review, use publisher/issuer records and the site owner's existing public profile. Retain edition identifiers and the distinction between training data, readiness and independent attestation.

### Mobile Lighthouse results

Lighthouse 13.7.0 and Chromium 156 used one cold run per route for each revision. These lab results measure the public landing pages. Game controls were exercised separately in real Chromium WebGL scenes.

| Page | Baseline P/A/BP/SEO | Release candidate P/A/BP/SEO |
|---|---|---|
| Home | 99 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
| X1 Academic | 98 / 100 / 100 / 100 | 98 / 100 / 100 / 100 |
| Insights & Innovation | 98 / 100 / 100 / 100 | 98 / 100 / 100 / 100 |
| About Me | 93 / 100 / 96 / 100 | 96 / 100 / 100 / 100 |
| X1 Arcade | 94 / 100 / 100 / 100 | 97 / 100 / 100 / 100 |

### External references

The framework review used the publisher editions and amendments. Automated link checks received publisher interstitials on some standards URLs. The ISO amendments, PCAOB audit guidance, AICPA Trust Services Criteria and consolidated EU AI Act were also checked in their publisher listings. [ISO 22301 amendment](https://committee.iso.org/standard/88412.html) · [ISO/IEC 27001 amendment](https://www.iso.org/standard/88435.html) · [PCAOB AS 2201](https://pcaobus.org/oversight/standards/auditing-standards/details/AS2201) · [AICPA Trust Services Criteria](https://www.aicpa-cima.com/resources/download/2017-trust-services-criteria-with-revised-points-of-focus-2022) · [EUR-Lex AI Act](https://eur-lex.europa.eu/eli/reg/2024/1689/2026-07-27/eng)

The locally hosted portrait is the previously published X1 portrait. The CV uses the same profile facts and includes public issuer and publisher links. [Issuer badge](https://www.credly.com/badges/016ddb85-86ba-403e-9165-3d265dce7290/public_url) · [Preprint](https://www.researchsquare.com/article/rs-9929399/v1) · [Conference programme](https://icactceconf.com/program/)
