# X1 Universe • Connected experiences

The [baseline](BASELINE.md) identifies the rollback revision. The [protected file manifest](protected.sha256) pins 34 files. No account, credential, data migration or external integration is needed for these activities.

## Release contents

| Destination | Activity | How to verify |
|---|---|---|
| [Crisis Room](https://arharif.github.io/crisis-room/) | Eight fictional incidents, optional practice clock, three branching decisions, six dimensions and text debrief | Try two containment strategies. Compare the second development, minutes, evidence points and queue. |
| [Evidence Passport](https://arharif.github.io/evidence-passport/) | Four local review records, thirteen potential links across four standards, UTC dates, CSV inventory and review brief | Fill a fictional example, save, reload and select a control. Check the framework in the assessment and planner links. |
| [Industry Digital Twins](https://arharif.github.io/industry-twins/) | Six four-component service chains in SVG | Select a failing component. Change delay and demand. Compare waiting units, drain time and the safety hold. |
| [Executive Boardroom](https://arharif.github.io/boardroom/) | Three fictional organisations, seven domains, risk-weighted and equal allocations | Pin a plan. Compare at the same effectiveness and change the assumption. Overspending blocks both text memo and roadmap CSV. |
| [Idea Museum](https://arharif.github.io/idea-museum/) | Six illustrated exhibitions with eighteen short chapters, optional reading position, sources and publication links | Read through an exhibition. Follow the question to its paired debate. |
| [Research Observatory](https://arharif.github.io/observatory/) | Seeded two-feature classifier, threshold, label flips, class balance and distribution shift | Inspect decision terms, confusion counts and a Wilson interval. Download the 2,000 shifted observations. |
| [Counterargument](https://arharif.github.io/counterargument/) | Six pairs of arguments with assumptions and limits | Save a reflection explicitly, reload the same question and erase it. |
| [Arcade Trials](https://arharif.github.io/arcade-trials/) | Twelve stages across Network Architect, Logic Chamber, City Guardian and Memory Matrix | Solve a stage with touch or keyboard. Pause hides the board. Sound requires opt-in. |
| [World Tour](https://arharif.github.io/world-tour/) | Five illustrated destinations and unlockable crests | A trial win opens the next stop. A stored round in the paired catalogue game earns an optional star. |
| [Field Missions](https://arharif.github.io/field-missions/) | Six rotating weekly assignments, with a rolling five-year date selector | Finish the assigned exhibition, incident and puzzle. Replay an earlier UTC week independently. |
| Existing X1 Assistant | Public content retrieval plus local activity instructions, destinations and related suggestions | Use Ctrl/Cmd + K to open Crisis Room. Ask the existing guide how to play Memory Matrix. Follow its source link. |

## Integration and assumptions

- The route catalogue in `src/experiences/registry.ts` feeds React Router, public metadata, search, Assistant context, static HTML generation, sitemap and live deployment verification. Each activity loads on demand. The original Academic console, Insights catalogue, Decision Lab, Knowledge Atlas and Arcade link into this layer. No homepage destinations were added.
- `industry.ts`, `budget.ts`, `evidence.ts`, `experiment.ts`, `missions.ts` and `puzzles.ts` isolate calculations and rules from presentation. These are educational models. No simulator predicts actual losses, certifies compliance or assigns official maturity tiers. The six decision dimensions are a teaching rubric. Each choice awards 0–2 per dimension. Three decisions permit up to six points per dimension. A practice timer never prevents a response.
- Twin estimates cover a single serial dependency chain. Demand uses a selected percentage of the nominal rate. Recovery includes the response delay. The alternate starts after that delay plus ten minutes. After repair, a fixed extra half of nominal capacity clears queued demand. A safety hold takes precedence. The investment model assumes diminishing returns, seven starting weights adding to 100 and a user-selected common effectiveness. Formulas and caveats are visible in each tool.
- Control IDs are reviewed against the repository's CSF 2.0 and SP 800-53 Rev. 5 catalogue snapshots. The X1 interpretations and links to ISO/IEC 27001:2022 and ISO 22301:2019 use the existing editions register. Consult current licensed material for actual applicability. Evidence links open the relevant framework without writing to assessment projects. An in-date item can still be insufficient.
- The Observatory generates independent training and holdout draws with a deterministic 32-bit linear congruential generator. Labels are perturbed only when fitting. The shifted and original test views share the same underlying events. Scores represent a nearest-centre projection. The model uses no uploaded or operational data. References in the gallery provide further reading. Thought experiments and model outputs are illustrative.
- `storage.ts` validates versioned local records with the existing Zod dependency. Only local metadata, reading positions, opted-in notes and earned activity progress are stored. Browser storage is readable by other users of the same profile. Use fictional data only. Storage denial reports limitations. No notes or evidence enter the Assistant. CSV exports quote fields and guard spreadsheet formula prefixes. Existing IndexedDB scores are read through the existing player API. No new telemetry or network model calls.
- `public/art/museum/0.webp` through `5.webp` are original generated illustrations made for X1 with OpenAI image generation, cropped and encoded as WebP. Service diagrams, trial graphics, panoramas, crests and synthesised tones are authored in source. Existing fonts, catalogue artwork, references and licences retain their existing terms. No package or lockfile changes.

## Validation and release gates

Run `npm ci`, `npm run lint` (TypeScript), `npm test`, `npm run build`, `npm audit --omit=dev --audit-level=high` and `npm run test:e2e`. Set `X1_ALL_BROWSERS=1` with Playwright browsers installed for three engines. Use the CI workflow's synthetic Auth build to exercise publishing separately. Production readiness uses the existing read-only preflight. No live article edits are part of verification.

The branch passed 90 local unit tests. These include all 216 incident paths, safety holds, a rounding boundary, seeded observations, control IDs, 100 board seeds per stage and a check for each city's feasible allocations. A local Chromium production-build review inspected 390, 820 and 1,440 pixel layouts. Initial automated WCAG-tagged axe checks on the ten activity surfaces at 390 and 1,440 found no violations. Seven browser journeys also exercised the four puzzle wins, archive progress, the Assistant, keyboard, touch, persistence and export contents. See the merged PR checks for final results, including the complete regression suite.

A preliminary local Chromium sample across the 30 activity and width combinations recorded LCP up to 552 ms and CLS up to 0.020. These were brief unthrottled loopback observations with reduced motion. They cannot establish field performance, INP, Lighthouse scores, WCAG conformance or hardware support. Physical device, assistive technology and independent professional reviews remain follow-up work.

## Deployment and rollback

After successful PR checks and publishing preflight, merge through the normal main branch workflow. GitHub Pages publishes the compiled artefact. The deploy job compares the revision to the merge SHA, requests the canonical HTML and compiled assets, and checks the illustration and game covers. Keep the workflow run and merge SHA with the release notes.

To roll back, branch from current main, run `git revert <squash-commit-sha>`, open a PR, rerun checks and merge that revert. Verify the revert revision on Pages and revisit the original three journeys. No database rollback, force push, or user storage deletion is required. The new namespace remains dormant on the previous version.

## Follow-up backlog

- **Completed in source** — all eleven experiences above, entry routes, protected file checks and new browser journeys.
- **Release gate** — use the PR and Pages run for final engine, publishing and live results.
- **Limited** — each Passport category holds one review record. Archive dates are generated from a UTC rotation. Programme state is browser-local. Recovery models omit correlated failures and real-world cost calibration.
- **Pending** — independent mapping review, physical-device and screen reader checks, representative performance sampling, evaluation of the pre-existing moderate dependency chain under ExcelJS.
- **Deferred** — optional accelerated rendering for twins, shared evidence services, account synchronisation and larger content packs. The new activities work without WebGL.
