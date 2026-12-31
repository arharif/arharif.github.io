# Signature Intelligence release evidence

## R0 · Recovery

Production checkpoint 3fe9450c11364c66d2f37027bb370821acbb90b4, generated 2026-12-31T11:54:18Z. Main, CI and deployment.json agree. Existing PRs 164, 155 and 121 were left separate. Node 24, npm ci, build, staging scan and 199 unit tests passed on baseline and candidate. The V8 seed audit produced 66 risks per framework with 45–55 active, 28–30 tickets and 4–50 actions. Counts do not establish the quality of individual scenario links.

Storage version 1 and the existing practice-v4 URL and case-copy-v4 key remain compatible. The first edit assigns identity to older files. Reset previews the record counts and asks for confirmation. The download is supplemented by a verified raw checkpoint at x1:recovery:1: followed by the exact slot key. Each confirmed replacement rotates one generation, in the same browser profile. Project tools → Restore previous copy previews and swaps the recovery generation. Corrupt data can be downloaded unchanged. There is no silent repair, cross-device sync or encryption. Use a separate browser profile for each learner and protect exported files. Quota or stale-tab failures require a backup and reload. This change does not convert unsupported Studio formats.

Run npm run build, node scripts/check-staging.mjs, npm test, then X1_ALL_BROWSERS=1 npx playwright test v9-foundation v5.spec -g 'historical case|corrupt demo|quota failure|Isolated practice'. Test credentials are synthetic only. See acceptance.csv for limits.

## Rollback

Use a revert PR against current main for the affected merge, newest dependent changes first. Require CI and publishing preflight. After merge verify the main CI, Pages run and live /deployment.json against the revert SHA, then smoke-test / and /x1-academic/. A code revert leaves local data in place. Export before rollback and use matching project imports to recover records. Never commit backups.
