# Browser test provenance

The [candidate workflow](https://github.com/arharif/arharif.github.io/actions/runs/52702528535) is authoritative for revision 7773ead. The [production preflight](https://github.com/arharif/arharif.github.io/actions/runs/52702528455) passed. It does not simulate real people or prove cross-account isolation.

The [previous full workflow](https://github.com/arharif/arharif.github.io/actions/runs/52645173442) for 80f2b62 failed. The subsequent commit changed two test files and README only. Its application code, assets and build configuration are identical.

| Engine on 80f2b62 | Passed | Failed | Skipped |
|---|---:|---:|---:|
| Chromium | 422 | 8 | 14 |
| Firefox | 371 | 8 | 65 |
| WebKit | 371 | 8 | 65 |

The six cinematic return tests and cross-tab appearance test expected a global selector in Arcade. They now require its absence and the Classic default. Each still verifies global preference retention. The DORA assistant test expected Boardroom to be immediately visible. It now requires Learn, navigates to Boardroom explicitly and checks the organisation. All eight revised tests [passed in Chromium](navigation.txt). Skips remain distinct from passes. WebGL checks are Chromium-specific. Synthetic publishing tests require a separate test build.

The three-engine mobile lightweight catalogue pass included all 43 destinations in an earlier development fixture. The [saved repeat](arcade.json) uses the 7773ead code and Chromium. World launch is a single entry here. See guardian.spec.ts for the separate 20-mission 2D and 3D runs. Matrix and lifecycle coverage comes from v5.spec.ts, v6.spec.ts, integrated.spec.ts, refinement.spec.ts, v7.spec.ts and v7-labs.spec.ts. The [independent comparison](reconciliation.txt) exercises all eleven workspaces on the candidate including baseline rollback.
