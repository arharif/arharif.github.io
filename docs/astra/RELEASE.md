# X1 Universe 2027 | Staging review

21 December 2026 · [Draft PR 154](https://github.com/arharif/arharif.github.io/pull/154) · **Hold production**

The implementation review credits **7 of 50 criteria, 14/100**. There are 33 partial and 10 blocked rows. The rubric awards zero for anything short of a fully evidenced pass. These are acceptance points, not a percentage of engineering work. Critical gates remain open. Production publishing is unverified. No release, hosted migration, password reset, test publication or user data change was performed.

Use the [50-row register](trace.csv) for individual decisions and the [route register](routes.csv) for dispositions. Supporting screenshots, logs, downloads and independent checks are delivered privately in X1-2027-Verification.zip. The repository contains no private QA archive.

## Revision and environment

- Production baseline and branch parent at inspection was `5278c1e52b01846af64b9cd6c32e133f0a9af235`. The source tree matched the GitHub baseline. No changes were made on main.
- The initial implementation at `97c8ced8` exposed 13 failures per engine in [CI](https://github.com/arharif/arharif.github.io/actions/runs/50838871450). They covered Academy contrast, swatch ARIA semantics, the selected diagram colour and the old Tour entry assumption. Updated assertions target the new entry and retain legacy-route coverage. Tests now check both radio groups. Five integrity manifest entries were refreshed only for intentionally changed sources.
- Application code at `1f7b3e7023c86dca31667ffb5a6ed50de4f33320` includes role exercises and accessibility fixes. [Follow-up matrix](https://github.com/arharif/arharif.github.io/actions/runs/50867953165). Local 32-test journey run covered this implementation. The last-visit catalogue test was run separately.
- `d194661e32e015dc173ecb18293307b32ec82950` defers assessment and evidence code, corrects mobile file input placement and dark reading links, and adds withdrawal and expiry tests. The 21-test regression run and repeated cold loads cover this revision. The final application commit `32d2ad0c1cfd49d08cd0bdb609d097f829de97bd` reserves loading space for Insights and adjusts retry text. The release documentation follows it. Test groups are attributed to the stage exercised. No complete three-engine pass on the release head is asserted.
- Local production-mode bundles served on loopback using the Pages emulator at ports 4174, 4176, 4178 and 4183. Public bundles used bundled content. No public staging site or hosted staging database was created. Node 24.24.0, Linux, headless Chromium 158.0.8127.0 with software WebGL. Mobile sizes are emulations. No physical GPU, assistive technology or mailbox test is represented by these runs.

## What changed and what remains

| Area | Entry in the staged build | Evidence and limits |
|---|---|---|
| Gateway | `/` | Kept the three original WebPs byte-for-byte, order and headline. Native, System, Light and Dark share the theme selection. Cards link to all three products. The footer has a 2027 floor. Count comes from 41 catalogue entries. |
| Motion | Gateway links and product Replay introduction controls | Signature artwork uses existing photography and a generated vector network. All three intros timed, Escape returned focus and reduced motion skipped navigation effects. |
| Insights | `/insights-innovation/?category=history` | Academic-inspired navigation, editorial feature, nine filters, saved articles, search and shared authoring tags. Ideas remains. The promotion was removed. Authorised History create, edit, discovery, related content and full hosted slug comparison remain open. |
| Academy | `/x1-academic/?desk=academy&standard=nist-csf-2&item=0` | Items 0–3 select four roles. All eleven frameworks, six fictional environments, 60-second optional brief, decision feedback, independent case calculation and downloadable JSON were exercised across the matrix. No claims of professional qualification. These are shorter exercises sharing one structure. They require additional branching, extended role-specific instruction, source review and deliverable depth. |
| Consulting | `/x1-academic/?desk=workspaces` | Named records, separate demo, archive, restore as new and protection against invalid links. Original assessment and scoring code retained. Follow Learn, Scope, Assess, Validate, Plan, Implement, Monitor & report. No all-framework historical migration or concurrent-edit guarantee. |
| Boardroom | `/x1-academic/?desk=board&mode=demo` | Five challenges and a snapshot saved. A fictional 106-item assessment produced current 2.52 and target 3.46 with zero supported records. Both Office files reopened. Investment and challenge decisions still need richer consequences, long-record layout testing and review of unrated cases. |
| Studios | `/x1-academic/?desk=threat-model` and `?desk=oversight` | All nine previous labs retained. Five scenarios each, 2D and 3D, reports and checkpoints. Defensive and fictional. Hypothetical oversight uses deterministic illustrative gates. No actual AI service or claim of safety. Full typed ports, advanced policy trade-offs, difficulty and touch parity remain open. |
| Tour | `/world-tour/` and `/world-tour/?legacy=1` | 20 missions across five regions, three clues, NPC dialogue, movement, decisions, replay and achievements. Completed at 390 and 1440 in each view. Replay kept 2,000 XP. Reused interaction patterns and limited environmental puzzles differ from the intended depth. Existing Cyber City challenge worked locally. The historical device-specific failure has no verified hardware diagnosis. |

The two supplied boards informed the responsive interfaces. No board was embedded. Desktop Insights uses a fixed navigation rail and a mobile menu. The default canvas uses the specified light neutral, with lavender available through Crystal Amethyst. Small teal controls use darker ink for contrast. The compact learning pages and procedural 3D scenes use simpler composition and fewer distinct environments than the boards. Review the actual captures before design acceptance.

## Security, publishing and privacy

The [read-only production check](https://github.com/arharif/arharif.github.io/actions/runs/50867953117) passed. Anonymous owner and publish functions returned false. Checked protected calls denied anonymous requests, the retired issuer returned 410, public signup was disabled and the email provider was enabled. A public projection returned six rows. These observations cannot establish a particular publisher's credentials, entitlement, delivery or private row isolation.

The current sign-in first obtains a non-persisted password session. The server must issue a fresh proof before the client requests an email code with account creation disabled. A subsequent email session must consume that proof and receive both publisher and administrator authorisation. The password form can remain visible after failure at any of those initial steps. The observed production attempt stopped there. No verified root cause is available.

The staged client starts the timeout before proof issuance, distinguishes proof refusal internally, keeps public credential and entitlement failures indistinguishable, exposes recovery, masks the address, accepts pasted numeric codes, checks the grant on restore, and warns on unconfirmed sign-out. The project SQL, role registry, server grants, mail provider and recovery settings were left intact. Password proof stays in tab session storage while pending. No password is saved by application code. Browser storage is readable by same-origin scripts and is not an encrypted vault.

### Controlled publishing runbook

1. Match the deployment revision, selected backend project and applied migration history. Check the public origin, allowed same-browser recovery callback, email template, provider throttles and sender configuration in the authorised administration console. Keep secrets there.
2. Use the owner-controlled attempt time to correlate the Auth password event, proof RPC outcome and mail acceptance in order. Record only time, status class and a redacted correlation reference in a private log. Verify confirmation, eligibility, suspension, current session method and proof cooldown privately. Never infer an invalid password from the shared error, weaken a policy or automatically provision a role.
3. For P-A01 and P-A02 the owner signs in on the trusted site and enters the latest real code privately. Verify protected Studio access and the server grant for that session. Provider acceptance alone does not prove mailbox receipt.
4. For P-A03 and P-A09 use only a designated disposable identity and article. Save, reload, preview, verify anonymous invisibility, publish the approved test record, verify visibility and restore its prior state. Exercise same-browser recovery with valid and expired links and verify session revocation. Do not reset the existing publishers as a diagnostic.
5. For P-A04 through P-A11 verify negative cases in the controlled environment, including insufficient role, expired or consumed proof, concurrent submission, resend failure, private media, refresh, inactivity, absolute expiry, revoke and post-logout API denial. Use separate synthetic users for isolation. Retain no tokens, codes, user details or raw traces in public records.
6. Repeat the authorised production smoke for P-A12, record revision and outcome, and require review. No bypass, mock result or anonymous preflight counts towards P01–P05.

### Risk and preservation notes

- Untrusted content, JSON, URLs, local state and exports cross trust boundaries. Tests cover malformed input, schema checks and spreadsheet injection samples. The reopened workbook stored the formula-like owner as text and contained generated formulas only in its gap column. Full fuzzing, cross-account and media access review remain pending.
- New local keys include `x1:academy:v1:`, `x1:guardian:v1`, `x1:studio:` and per-framework `:engagement:` records. Existing work and demo keys remain separate and available. No bulk conversion runs. Exports and backups may contain user input. Use fictional or minimised data, protect downloads, and back up before clearing site data. Archive retains an engagement locally. Clearing browser storage can remove unrelated saves. No new cloud sync or tracking service was added.
- Local blocked or malformed checkpoints surfaced warnings. Prior unreadable values remained unchanged. Safe retry and reset do not constitute a tested historical rollback. The previous build will not display new named slots.
- Pages uses a generated meta CSP. The build check covers compiled references and policy presence. Static markup alone cannot set HSTS or framing response headers. Verify live headers and policy enforcement after any authorised host change. Selected pattern checks are not an exhaustive leak audit.
- The dependency review reported five moderate entries in the ExcelJS archive dependency chain. No high or critical entry appeared in that audit. A forced fix proposed a breaking downgrade. No forced dependency changes were made. Review a compatible update before release.

## Performance review

Three cold loads per page and viewport. The Pages emulator served uncompressed files on loopback. Desktop used 1440 × 900, 20 ms latency and 2.5 MB/s. Mobile emulation used 390 × 900, 80 ms, 650 kB/s and 4× CPU slowdown. The medians below compare baseline with the measured integration stage. The mobile Insights row uses the subsequent three-run CSS correction. Timing varied with shared runner load. The focus metric is time to two animation frames and may measure only idle paint if no target was found. It is not field INP.

| Page | LCP before → staged, ms | CLS before → staged | Focus proxy before → staged, ms |
|---|---|---|---|
| Gateway desktop | 580 → 392 | 0 → 0 | 27 → 22.5 |
| Insights desktop | 664 → 704 | <0.001 → 0 | 23.6 → 30.5 |
| Academic desktop | 696 → 792 | <0.001 → <0.001 | 15.8 → 15.4 |
| Gateway mobile | 1440 → 1848 | 0 → 0 | 28.2 → 34.8 |
| Insights mobile | 2284 → 2172 | 0.169 → 0 | 30.1 → 30 |
| Academic mobile | 2772 → 2608 | <0.001 → 0 | 61.9 → 25.4 |

Mobile Insights first measured 2832 ms and 0.169 at integration. A diagnostic trace attributed movement to the footer and collections links. Reserving space while loading produced three zero-shift runs. The measured Academic initial payload remains above the suggested 200 kB compressed budget. Estimated gzip level 6 bytes for landing JavaScript changed from 89,464 to 90,980 on the gateway, 103,740 to 105,574 on Insights and 291,573 to 288,050 on Academic. No deferred game engine, Three.js or Office runtime appeared in these entry waterfalls. The last build inspected 93 HTML documents and 189 local references with no missing or forbidden asset. The gzip entry check alone does not represent the full route cost.

Lighthouse 13.9.1 used the same local browser with gzip enabled, one desktop preset and one default mobile simulation per page. Desktop performance was 100 on all three. Mobile performance was 97 on Gateway, 93 on Insights after correction and 94 on Academic. Accessibility and best practices scored 100 in this limited run. The corresponding mobile lab LCP estimates of 2.6, 3.2 and 3.0 seconds exceed 2.5 seconds. These are synthetic observations, not a release score or evidence of WCAG compliance.

Each scene was switched ten times, checking zero canvases in 2D and one on return to 3D. The separate rotation sample used 40 inputs, excluding the first five from timing summaries. Median / p95 frame intervals were 19.9 / 85.7 ms on the map, 16.7 / 58.4 ms on the threat model and 25.4 / 35.3 ms on oversight. These measure requestAnimationFrame cadence under synthetic input in software rendering. They do not measure sustained hardware presentation. See render-samples.json for all intervals and heap observations.

## Reproduction and evidence keys

Run from a clean checkout using Node 24 and `npm ci`. Build before browser tests. Use a separate browser profile with fictional data. Browser tests in CI use the package-pinned engines. The local browser executable was set with PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH. For captures set ASTRA_EVIDENCE to a private writable output directory. The private archive includes scripts and instructions for the independent checks. Filenames in the scorecard refer to that archive or this directory.

| Key | Commands or procedure | Result |
|---|---|---|
| U | `npm run build`, `node scripts/check-staging.mjs`, `npm run lint`, `npm test` | Production build and typecheck passed. 138 tests passed. Build still warns about large deferred chunks. |
| G | `npx playwright test signature.spec.ts theme-identity.spec.ts universe.spec.ts` | Palette snapshots, OS switches, six widths, navigation and disabled graphics. Earlier suite failures retained in regression.log. Targeted fixes in signature.log and insights.log. |
| R | `npx playwright test professional.spec.ts practice-release.spec.ts connected.spec.ts universe.spec.ts` | Includes initial failed cases, corrected 21-test subset, connected activity reruns and five targeted editorial checks. See regression.log, corrections.log, recheck.log, final-journeys.log and insights.log. |
| A | `npx playwright test astra.spec.ts guardian.spec.ts connected.spec.ts --workers=2` | 32 passed. Includes all four levels per framework, two studios, progress, reports, 20 missions and simulated graphics loss. Framework images use the framework ID and zero-based role number. |
| C | `npx playwright test arcade-rounds.spec.ts renderer-recovery.spec.ts worlds.spec.ts --workers=2` | First 47 checks completed before interruption. Remaining four selected by title passed in games-tail.log. Original titles and game code preserved. |
| P | `npx playwright test pages-smoke.spec.ts signature.spec.ts` and the repository publishing readiness workflow | Compiled sitemap, responsive art, distinct lab links and anonymous probes. No authenticated production test. |
| F | In a separate build shell export `VITE_SUPABASE_URL=https://x1-auth.example`, `VITE_SUPABASE_ANON_KEY=sb_publishable_browser_test_fixture` and `X1_AUTH_FIXTURE=1`. Run `npm run build` then `npx playwright test owner-auth.spec.ts`. Discard the output. | Eight original and three added synthetic cases passed. Never deploy the fixture build. |
| O | Run the independent Office check on both files after the boardroom test | Seven workbook sheets, four editable slides, 106 paired rows and escaped owner verified. |
| D | Run the additional axe, storage, replay and renderer scripts in the evidence package | 22 route/viewport checks after correction, six storage fault cases, three replays and three rotation samples. No physical hardware coverage. |
| S | `npm run check:links`, `npm run check:standard-sources`, `npm audit --omit=dev --audit-level=high` | 29/40 external targets reachable, 11 for review. 25/38 publisher references reachable, 12 for review and one unverified. Reachability alone does not validate an edition. |
| B | Use the cold-load and Lighthouse scripts with separate baseline and candidate builds | See performance table, raw measurements, route budgets and Lighthouse summary. |

## Deployment and rollback

1. Keep the draft unmerged. Resolve all remaining rows, rerun the full suite on the exact head, inspect all failures and skips, complete design, accessibility and source review, and collect the protected publishing evidence. Confirm a reviewed staging environment and sign-off before production.
2. Record the current deployed SHA from `/deployment.json` and the active Pages artifact. Back up hosted content, settings, media and designated test records through the authorised service. Export local engagements separately on each device. Rehearse restore against disposable copies. This branch requires no database migration.
3. Only when gates pass, merge the reviewed revision to main. The existing Pages workflow waits for main CI, checks that the commit is still current and records its deployment SHA. Verify the built index, assets, CSP, deep links, known articles, saves, exports and renderer recovery. Compare `/deployment.json` with the merged SHA and run `node scripts/verify-deployment.mjs` in the workflow environment. Repeat the owner-controlled smoke.
4. On a privacy, authorisation, persistence or critical rendering regression, stop rollout. Restore the last approved artifact or revert the release through a new reviewed PR. Do not force-push or undo unrelated changes. Recheck the deployment signature, routes, owner access and anonymous denial. Preserve browser keys and downloads. Restore only affected records from validated copies under separate authorisation. Do not roll back database policy to restore UI access.

No production rollback was needed or exercised. The full supported-device run, live publishing test and exact-release smoke remain release gates.
