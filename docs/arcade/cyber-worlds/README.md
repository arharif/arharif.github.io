# X1 Arcade · Cyber Worlds

Open /world-tour/ and choose a world. Each mission has three checkpoints, one per difficulty. Use the numbered controls or pick an object. The 2D layout shares the same state and objectives. All decisions are untimed. Sound is optional.

## Visual review

The supplied World Tour concept guided the floating islands and mission panel. The production map forms a backdrop beneath selectable geometry. The six environments use the supplied illustrations as scenery behind a foreground play space. The controls remain outside the scene for keyboard access. On phones the panels stack. The reference HUD and sample account statistics are replaced with local results.

![World Tour before and after in Chromium](map.webp)

![Six Scout missions at launch](games.webp)

![Completed Scout missions](results.webp)

## Verification and recovery

Run npm test for all 18 winning and losing paths. After npm run build, run npm run test:e2e -- worlds.spec.ts for phone-sized touch, keyboard, checkpoint, pause and replay checks. The captures above are from Chromium with software WebGL. They do not measure physical device performance.

Progress is stored per mission and stage under x1:cyber-worlds:v1: in local storage. The engine replays validated moves. No account or schema change is required. Existing games keep their identifiers and storage. Revert the Arcade merge and redeploy Pages to restore the previous tour. Leave stored progress intact.
