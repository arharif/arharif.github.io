# Browser test provenance

The [candidate workflow](https://github.com/arharif/arharif.github.io/actions/runs/52702528535) is authoritative for revision 7773ead. The [production preflight](https://github.com/arharif/arharif.github.io/actions/runs/52702528455) passed. It does not simulate real people or prove cross-account isolation.

[Hosted PR results](pr.json) on the approved revision follow. The complete browser job was required for each engine. The publishing fixture ran in a second Chromium build with isolated identities.

| Engine or build | Passed | Failed | Skipped |
|---|---:|---:|---:|
| Chromium | 430 | 0 | 14 |
| Firefox | 379 | 0 | 65 |
| WebKit | 379 | 0 | 65 |
| Synthetic auth on Chromium | 14 | 0 | 0 |

The [previous full workflow](https://github.com/arharif/arharif.github.io/actions/runs/52645173442) for 80f2b62 failed. The subsequent commit changed two test files and README only. Its application code, assets and build configuration are identical.

| Engine on 80f2b62 | Passed | Failed | Skipped |
|---|---:|---:|---:|
| Chromium | 422 | 8 | 14 |
| Firefox | 371 | 8 | 65 |
| WebKit | 371 | 8 | 65 |

The six cinematic return tests and cross-tab appearance test expected a global selector in Arcade. They now require its absence and the Classic default. Each still verifies global preference retention. The DORA assistant test expected Boardroom to be immediately visible. It now requires Learn, navigates to Boardroom explicitly and checks the organisation. All eight revised tests [passed in Chromium](navigation.txt). Skips remain distinct from passes. WebGL checks are Chromium-specific. Synthetic publishing tests require a separate test build.

The three-engine mobile lightweight catalogue pass included all 43 destinations in an earlier development fixture. The [saved repeat](arcade.json) uses the 7773ead code and Chromium. World launch is a single entry here. See guardian.spec.ts for the separate 20-mission 2D and 3D runs. Matrix and lifecycle coverage comes from v5.spec.ts, v6.spec.ts, integrated.spec.ts, refinement.spec.ts, v7.spec.ts and v7-labs.spec.ts. The [independent comparison](reconciliation.txt) exercises all eleven workspaces on the candidate including baseline rollback.

## Complete local runs on the reviewed code

The [Chromium run](chromium.txt) passed 430 tests and skipped 14 tests requiring an isolated authentication fixture. The [eleven additional guided sequences](sequence.txt) ran separately in Chromium. The added test lives on this evidence branch and exercises each full workflow in one browser context. It edits a scoped asset, reassesses a finding and checks its revision, follows evidence and roadmap links into Assess, resumes the saved guide stage, verifies the filtered CSV, compares the exported backup to the saved data, cancels and confirms reset, and imports the backup. Comparisons exclude the replacement identity after reset or import. The initial script incorrectly expected Next in the linked Assess view. The passing run uses Resume guide to return to Evidence or Roadmap.

The [deployment rehearsal](rehearsal.txt) used the local production build. For live validation use SHA set to the verified public SHA with node docs/v7/live.cjs and node docs/v7/public-tests.mjs. The latter repeats selected browser tests against same-origin public GET responses cached in memory during the run. Neither test signs in, sends credentials or publishes data. The curl transport relays response bodies and MIME types into Chromium. Response headers, service workers, real network performance and user sessions are outside this test.

The first rehearsal of the public test transport returned 25 passes and one 2048 comparison failure. The host received the moves after the test read the initial save. The actual reload contained the later moves. A second diagnostic test included the animated score increment in its text comparison. The additional [2048 check](../puzzle.spec.ts) now waits for the end of the iframe input messages and compares saved positions, values, score and storage with the restored board, excluding the separate animation. [The targeted rerun](checkpoints.txt) exercised this and all six mobile mission checkpoints. These additional tests are separate from the unchanged CI run.

The [extended local rehearsal](rehearsal-extended.txt) passed all 70 selected tests using the final transport and score comparison. It covered the 35 original entertainment engines, six cyber missions, the World campaign, the 2048 save path, catalogue and appearance, 11 guided framework sequences and selected lab exercises. These tests overlap the main Chromium run. The campaign used 2D at 390 pixels here. The full suite separately exercises other configurations. The 35 engine checks use Chromium WebGL. The mobile cyber checks select lightweight mode, perform a move, pause or resume, reload, undo and restart. The game catalogue has 43 entries. The 2048 gate uses a sandbox-specific input and save check.

## Public baseline check

The V6 Network Architect check confirmed that one global palette picker remained present after the checkpoint, reload, undo and restart sequence. The same assertion found zero on the local candidate. The original request to Industry Twins without a trailing slash triggered a Pages redirect that the test transport could not follow. A direct GET returned 301 with the query retained. The keyboard activity passed against the canonical URL. The live runner now requests the canonical Pages path for these activities.
