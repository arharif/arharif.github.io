# X1 Universe release candidate

**Decision pending.** The development branch `x1/foundation-and-gateway` builds on `d260715`. The public site is unchanged. [Implementation backlog](ROADMAP.md) · [Changed files](FILES.md) · [Test evidence](VALIDATION.md) · [Rollback](#rollback)

![The three destinations on desktop](after/home-1440.jpg)

| Area | Earlier build | Candidate |
| --- | --- | --- |
| Gateway | [Desktop](before/home-1440.jpg) · [Tablet](before/home-820.jpg) · [Phone](before/home-390.jpg) | [Desktop](after/home-1440.jpg) · [Tablet](after/home-820.jpg) · [Phone](after/home-390.jpg) |
| Academic | [Desktop](before/academy-1440.jpg) · [Tablet](before/academy-820.jpg) · [Phone](before/academy-390.jpg) | [Desktop](after/academy-1440.jpg) · [Tablet](after/academy-820.jpg) · [Phone](after/academy-390.jpg) |
| Arcade | [Desktop](before/arcade-1440.jpg) · [Tablet](before/arcade-820.jpg) · [Phone](before/arcade-390.jpg) | [Desktop](after/arcade-1440.jpg) · [Tablet](after/arcade-820.jpg) · [Phone](after/arcade-390.jpg) |
| Super Adventure | [Classic](before/game-classic.jpg) | [Classic](after/game-retained.jpg) · [Bridge](after/game-new.jpg) · [Lift](after/game-lift.jpg) · [Wind](after/game-wind.jpg) |
| Assurance Studio | New workspace in Assess & Simulate | [Desktop](after/studio.jpg) · [Phone](after/studio-phone.jpg) |

## Review locally

Use Node 24. Run `npm ci`, `npm run lint`, `npm test`, and `npm run build`. Serve the compiled site with `X1_PAGES_GZIP=1 node scripts/serve-pages.mjs`. Open `http://127.0.0.1:4174`. No backend credentials are needed for the following checks.

1. Open the three destinations with keyboard or touch. Press **Ctrl or Cmd + K**. Save a tool and a game, switch pages, check **Saved** and **Continue**, then press Escape to restore focus. Sound starts only after a gesture and ends on tab visibility change or game entry. Use the header selector for Midnight Blue, Aurora or the previous themes.
2. Visit `/x1-academic/assess-simulate?standard=dora&view=assurance&demo=1`. Filter by outstanding decisions, open a control and inspect its evidence, owner and linked work. Use fictional entries only. Try the full-project downloads. These sample files came directly from the demo in the built app. [Editable Excel workbook](examples/dora.xlsx) · [Editable PowerPoint](examples/dora.pptx) · [PDF briefing](examples/dora.pdf)
3. Visit `/games?game=x1-super-adventure`. Select a classic course or any Sunken Gardens stage. Move with WASD or arrows, jump with Space, jump again and hold to glide, dash with Shift. The equivalent buttons support touch. Land near each gold fragment in sequence. Use the bridge, board the moving platform or activate the centre, left and right pads, then enter the gate. P pauses. Each finish earns one star, plus one for all hearts and one for meeting the displayed time. Close after a fragment and reopen to continue.

## Architecture and data

### Shared shell

React Router retains the Pages URLs. Vite produces route chunks and the build generates route documents, fallback, sitemap and CSP. The gateway uses component-scoped styles, responsive WebP, local fonts and a reduced-motion branch. Existing cinematic transitions and theme migration remain. Search loads on demand. One listener in the application shell handles the shortcut and avoids opening over another modal. The dialog uses the same article IDs and Arcade favourite keys as their respective pages. Continuation rebuilds known destinations from catalogue identifiers and saved personal projects. General game links open the game details. Campaign checkpoints resume only in Sunken Gardens.

This branch adds a manifest. It does not install a service worker or cache private pages. Existing optional publishing authentication stays isolated. Browser storage is device-local, readable by scripts on the origin and subject to browser deletion. People sharing the browser profile can see its contents. Use non-sensitive evidence references, avoid confidential files, export project JSON before clearing storage and keep downloads private. No cloud player service, verified reviewer identity, user tracking or credentials were introduced.

### Assurance Studio

The existing version 1 project schema accepts optional review and decision fields. Personal and fictional projects retain separate slots. The original rating, risk register, remediation schedule and planner remain the sources of truth. `review.ts` evaluates completeness and inclusive UTC dates. `trace.ts` joins applicable controls to case-insensitive risk IDs, explicit task sources and grouped remediation work. `Assurance.tsx` filters that projection. `reportData.ts` derives the figures for the PDF and presentation. Excel uses the same projection plus detailed project records. Export modules load on demand. Searches and filters only change the displayed table.

* X1 implementation ratings run from 0 to 4. Unrated controls remain in scope and cannot be supported at target. Official NIST CSF Tiers remain separate. The legacy review count records declared statuses. A current pass needs a tested reference, a named reviewer, procedure, passing outcome and dates covering today. A current document review clears a request without creating a pass. A changed reference resets the review. An expired review needs renewal.
* A gap, finding or failed test needs a named, dated decision with rationale. Changing a rating or finding reopens the decision. A validated task must be complete, marked validated, passed, and have a reviewer and evidence. Finishing work does not change an implementation rating without reassessment.
* Active exposure uses separate inherent and residual likelihood × impact indices on 1–5 input scales. The register shows the highest active linked residual score. Executive totals sum active risks once each. These ordinal indices do not estimate monetary losses. Scheduled cost uses the existing eight-hour weekday capacity and engineering, assurance and programme rates of USD 95, 110 and 120 per hour respectively.
* Downloads are snapshots of self-reported records. They provide no certification, attestation or independent assurance. The workbook includes workpapers, requests, decisions, a risk register and a roadmap. A Gantt sheet appears when work is scheduled. Spreadsheet-like input is escaped. The one-page PDF preserves unsupported display characters in project names through a rasterised name line. The PDF lacks semantic tagging. Use the labelled HTML register for accessible inspection.

### Arcade

The initial error covered multiple failure modes. In Chromium a forced loss after a successful Neon Racing start caused the original app to stay on the startup error after restoration. The branch separates capability failures, load errors and interrupted rounds. A small disposable context probes WebGL 2 before launch. The renderer retries without multisampling, honours the saved graphics preference, adapts balanced mode resolution and reports sampled FPS. Loss clears held input and stops stepping. After the browser restores GL, Three rebuilds its state and the same round stays paused until the user resumes. Retry starts over. Signal Maze remains available for keyboard and touch without 3D or false round credit. No code can guarantee that a browser or driver will restore a context.

`odyssey.ts` defines three original courses, deterministic fixed-step physics, fragment gates, sentries, moving platforms, a switch puzzle, respawns, timers and stars. `celestial.ts` draws these through the shared Three.js world, renderer, input, HUD, audio and teardown. The classic engine still handles challenges 0–2. Gardens uses 3–5. The existing IndexedDB database `x1-arcade-v1` retains the player store and adds an optional versioned gardens field. The most recent fragment saves stage, count, hearts and elapsed time in a transaction without adding a round. Restart begins a fresh attempt. Resuming rebuilds transient puzzle and enemy state. Finishing keeps each stage's fastest time and best stars separately. A checkpoint from a different stage remains until another fragment replaces it.

## Asset and dependency record

| Resource | Origin and use |
| --- | --- |
| Three gateway scenes and derivatives | Original OpenAI ImageGen artwork generated for this branch, split into three 506 × 850 WebP files and smaller 256 px wide copies. Decorative images use empty alt text beside descriptive links. Orbit SVG, lighting and scene composition were authored for X1. |
| Sunken Gardens | Original layouts and procedural geometry using the existing X1 figure, tree and world helpers. NOVA, switches, floating platforms, sentries and effects use geometry and synthesised tones. No external game models, music or commercial game assets were added. |
| Fonts and icons | Newsreader Latin regular and italic from @fontsource/newsreader 5.3.1, [SIL OFL](../../public/fonts/Newsreader-OFL.txt). Existing Inter and DM Serif Text notices remain in public/fonts. Existing lucide-react 0.474.0 uses ISC. |
| Dependencies | Existing Three 0.187.0 and ExcelJS 4.4.0 use MIT. Added pdf-lib 1.17.1 and pptxgenjs 4.0.1 use MIT. The image-size override pins 2.4.0 to avoid a high-severity advisory. [Bundled notices](../../public/licenses/executive-reports.txt) and [lockfile](../../package-lock.json) record the versions and dependencies. |

## Production and release gates

The local Pages fixture served the compiled site with synthetic records. No public staging environment, production data, permissions or secrets were changed. Before authorising release, review the PR matrix, assistive technology and hardware testing, publisher access and the dependency findings in [validation](VALIDATION.md). Preserve the current deployment SHA and a backup of personal project JSON. The existing Pages workflow deploys a push to main or an authorised manual dispatch. It checks compiled references, uploads only dist, writes deployment.json and runs `scripts/verify-deployment.mjs` against the deployed revision. Documentation and sample downloads in docs do not ship in dist.

## Rollback

* Before merge, keep the draft open or close it. No production rollback is needed.
* After an approved release, branch from the current main and revert the release through a reviewed PR. For a merge commit use `git revert -m 1 <merge-sha>`. For a squash use `git revert <squash-sha>`. For a rebase revert only the release commits in reverse order. Preserve subsequent unrelated changes and never force-push main.
* Repeat the automated checks and approve the rollback deployment through the normal process. Verify the rollback commit with `GITHUB_SHA=<published-sha> node scripts/verify-deployment.mjs`. Check the three destinations, project restoration, sample download and game launch on the published revision.
* Keep browser storage intact. An older build can discard unfamiliar optional fields on save. Back up JSON before opening older editors and retain the same browser profile for IndexedDB. There is no portable campaign export in this increment.
