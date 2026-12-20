# X1 Academic • Campus review

The starting tree matches `51fb4c2`. The baseline Chromium suite passed 253 tests and skipped eight authentication fixtures. All 110 baseline unit tests passed.

## Visual checks

These are Chromium captures. The first three images each show the original above the new interface. The new assessment image uses a fictional demo so the status, evidence and decision controls are visible. The original profile remains available.

[Campus](campus.webp) · [Introduction](guide.webp) · [Workbench](bench.webp) · [Phone](phone.webp) · [Tablet](tablet.webp)

## Walkthrough

1. Open [Campus](https://arharif.github.io/x1-academic/) in a fresh browser profile. Filter by use case, category or coverage. Try Demo on a library card opens the original dashboard and schedule. Open a framework name for the guided demo or a personal assessment.
2. Learn from the guide, then define the project scope. Record a rating and rationale. Use the Evidence tab to link a sanitised Passport reference, check its provenance and record the test. A reference alone cannot establish a pass.
3. Record a finding under Decision, create or open its remediation task and edit the schedule. Compare the updated briefing with the underlying entries. Use Tools & exports for the original views and workbook. Project actions contains JSON import and export.
4. Open a Case File. Save a snapshot at each step to build the memo. A snapshot preserves the result at that moment. Revisit the source to refresh it. Weekly Field Missions have independent completion rules. Crisis Room and Industry Twins retain their 3D renderer and semantic fallback.

## Data and rollback

No account or database migration. The v1 personal and demo slots are unchanged. Project additions are optional, including practice notes, assessment rationale, decision details, Passport reference IDs, up to 12 review snapshots per item, reviewed directional links and management commentary. Case snapshots use separate device keys of the form `x1:academic:case:v1:<sector>`. Use fictional or sanitised data. Export project JSON, Passport backups and case memos before resetting browser storage or rolling back.

To roll back, revert the release commit on main and run the normal Pages deployment. Verify deployment.json, the original profile, saved project counts and exports. Older readers may discard optional fields on save. Keep backup copies separate until restored on a compatible release.

## Catalogue manifest

Counts come from the existing catalogue and the engine's blank project selection. They describe X1 items, including selected article groups, educational summaries and illustrative audit workpapers. Review dates come from existing edition metadata. Validate publisher amendments, role and jurisdiction separately. Some automated link checks encounter publisher challenges, including ISO. See [editions.ts](../../../src/academic/console/editions.ts) for source scope and reuse caveats.

| Studio | Edition and publisher | Catalogue review | Default scope | Available | First item |
|---|---|---|---:|---:|---|
| Cyber Strategy Studio | [CSF 2.0 · February 2024](https://doi.org/10.6028/NIST.CSWP.29) | 2026-11-27 | 106 | 106 | GV.OC-01 |
| ISMS Builder | [ISO/IEC 27001:2022 · Amd 1:2024](https://www.iso.org/standard/27001) | 2026-11-27 | 102 | 102 | ISO-4 |
| Secure Payments Laboratory | [PCI DSS v4.0.1](https://www.pcisecuritystandards.org/document_library/) | 2026-11-27 | 250 | 250 | 1.1.1 |
| Control Engineering Lab | [Revision 5 · Release 5.2.0](https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final) | 2026-11-27 | 1014 | 1014 | AC-1 |
| Financial Resilience Observatory | [Regulation (EU) 2022/2554](https://eur-lex.europa.eu/eli/reg/2022/2554/oj) | 2026-11-27 | 9 | 9 | Art. 5 |
| Privacy Engineering Studio | [Regulation (EU) 2016/679](https://eur-lex.europa.eu/eli/reg/2016/679/oj) | 2026-11-27 | 8 | 8 | Art. 30 |
| Regulatory Intelligence Studio | [Regulation (EU) 2024/1689 · amended 2026](https://eur-lex.europa.eu/eli/reg/2024/1689/2026-07-27/eng) | 2026-11-27 | 8 | 8 | Arts. 2–3, 6 |
| AI Trust Laboratory | [AI RMF 1.0 · NIST AI 100-1](https://doi.org/10.6028/NIST.AI.100-1) | 2026-11-27 | 72 | 72 | GOVERN 1.1 |
| Continuity Command Centre | [ISO 22301:2019 · Amd 1:2024](https://www.iso.org/standard/22301) | 2026-12-03 | 57 | 57 | 4.1 |
| Audit Workbench | [ITGC · X1 risk-based audit catalogue](https://pcaobus.org/oversight/standards/auditing-standards/details/AS2201) | 2026-12-03 | 108 | 108 | ITGC-GV-01 |
| Trust Assurance Studio | [SOC 2 · 2017 TSC and 2018 Description Criteria · revised guidance 2022](https://www.aicpa-cima.com/resources/download/2017-trust-services-criteria-with-revised-points-of-focus-2022) | 2026-12-03 | 33 | 61 | CC1.1 |

SOC 2 includes optional categories. The new Control Atlas requires a reviewer and a rationale. Links do not transfer judgements between frameworks or imply equivalence.

## Verification

Use Node 24, npm ci, npm run build, npm run lint and npm test. Install Playwright browsers and run the complete suite with X1_ALL_BROWSERS=1. The [Campus tests](../../../tests/e2e/campus.spec.ts) cover all eleven personal and demo journeys, case snapshots, project contention, reviewed mappings, restored references and task navigation. The [pull request](https://github.com/arharif/arharif.github.io/pull/151) records the release checks. Automated accessibility tests and simulated mobile measurements do not establish WCAG conformance or field Core Web Vitals.
