// Bundle only for tests. No clock overrides or QA hooks in the shipped game.
import { build } from "esbuild";
import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const base = "./src/components/arcade/entertainment/";
const bundle = await build({
  stdin: {
    contents: `
export {setup} from "${base}PlayGame.tsx"
export {World,random} from "${base}world.ts"
export {activeGames} from "${base}catalogue.ts"
export {bowlingScore} from "${base}court.ts"
export {catalog} from "./src/components/arcade/playverse.ts"
`,
    resolveDir: process.cwd(),
  },
  tsconfig: "tsconfig.app.json",
  bundle: true,
  format: "iife",
  globalName: "suite",
  write: false,
  define: { "import.meta.env.DEV": "false" },
});
const b = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
  args: ["--no-sandbox"],
});
try {
  const page = await b.newPage();
  await page.route("http://localhost/**", (r) =>
    r.fulfill({ contentType: "text/html", body: "<html></html>" }),
  );
  await page.goto("http://localhost/test");
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  const data = await page.evaluate(async () => {
    const { setup, World, activeGames, catalog, bowlingScore, random } = suite;
    const rows = [];
    Math.random = random(74);
    function input() {
      return {
        held: new Set(),
        pressed: new Set(),
        released: new Set(),
        clicked: false,
        pointer: null,
      };
    }
    for (const game of activeGames) {
      const nova = game.key === "x1-super-adventure",
        local = catalog.find((c) => c.key === game.key).local;
      const levels = nova
        ? [6, 7, 8, 9, 10, 11, 12, 13, 14]
        : game.levels.map((_, i) => i);
      for (const duo of local ? [false, true] : [false])
        for (const level of levels) {
          const row = { game: game.key, duo, level };
          const w = new World(
            (r) => {
              row.end = r;
            },
            () => {},
          );
          w.local = duo;
          w.camera.aspect = 1.8;
          const set = await setup(game, level),
            run = set(w, game, level);
          const first = input();
          function tick(player, keys) {
            player.pressed = new Set(keys.filter((x) => !player.held.has(x)));
            player.released = new Set(
              [...player.held].filter((x) => !keys.includes(x)),
            );
            player.held = new Set(keys);
          }
          const steps = nova
            ? 2000
            : level === 0 || game.key === "moroccan-carta"
              ? 14200
              : 120;
          for (let i = 0; i < steps && !row.end; i++) {
            let a = [],
              other = [];
            if (nova) {
              const done = Number(run.frame().stats[0][1].split("/")[0]);
              const goal = done + 1;
              const actors = w.scene.children.filter(
                (c) =>
                  c.isGroup &&
                  c.children.some((p) => p.isGroup && p.position.y === 0.53),
              );
              const pad = w.scene.children.filter(
                (c) =>
                  c.isGroup &&
                  c.children.some((n) => n.isMesh && n.position.y === -0.28),
              )[goal];
              if (!pad || !actors[0]) throw Error("Missing landing surface");
              const drive = (actor) => {
                const d = pad.position.x - actor.position.x;
                const keys =
                  Math.abs(d) > 0.15 ? [d > 0 ? "right" : "left"] : [];
                if (i % 66 < 63) keys.push("action");
                return keys;
              };
              a = drive(actors[0]);
              if (duo) other = drive(actors[1]);
            } else if (game.key === "x1-basketball") {
              a = other = i % 120 < 41 ? ["action"] : [];
            } else if (game.key === "x1-football") {
              a = i % 90 < 40 ? ["up", "action"] : ["up"];
              other = i % 102 < 44 ? ["down", "right", "action"] : ["down"];
            } else if (
              game.key === "x1-bowling" ||
              game.key === "crazy-golf" ||
              game.key === "billiards-pro"
            ) {
              a = i % 100 < 40 ? ["action"] : [];
            } else if (game.key === "lucky-arcade") {
              const f = run.frame().stats;
              a = i % 3 === 0 && f[2][1] === f[3][1] ? ["action"] : [];
            } else if (game.key === "moroccan-carta") {
              a =
                i % 2
                  ? []
                  : i % 14 === 0
                    ? ["special"]
                    : i % 4 === 0
                      ? ["right"]
                      : ["action"];
            } else if (game.key === "x1-tennis") {
              a = i % 52 === 0 ? ["action"] : [];
              other = i % 64 === 0 ? ["action"] : [];
            } else if (
              game.key === "royal-blackjack" ||
              game.key === "poker-royale"
            )
              a = i % 15 ? [] : ["special"];
            else if (game.key === "golden-roulette")
              a = i % 12 ? [] : ["action"];
            else if (game.key === "x1-chess") {
              if (!duo) break;
              if (i > 12) break;
              const move = ["f2", "f3", "e7", "e5", "g2", "g4", "d8", "h4"][i];
              if (move) {
                const x = move.charCodeAt(0) - 97,
                  y = Number(move[1]) - 1;
                w.camera.updateMatrixWorld();
                const p = w.camera.position
                  .clone()
                  .set((x - 3.5) * 1.42, 0.15, (3.5 - y) * 1.42)
                  .project(w.camera);
                first.pointer = p;
                first.clicked = true;
              }
            } else if (game.key === "air-hockey") {
              a = ["up", i % 180 < 90 ? "left" : "right"];
              other = ["down"];
            } else if (game.key === "battle-arena") {
              a = i % 12 ? ["up"] : ["up", "action"];
            } else if (game.key === "x1-grand-casino") {
              a = [
                i < 64 ? "up" : i < 144 ? "right" : i < 320 ? "left" : "down",
              ];
              if (i % 6 === 0) a.push("special");
              if (i > 450) break;
            } else if (i < 60) a = ["up"];
            tick(first, a);
            tick(w.second, other);
            run.update(1 / 60, first);
            first.clicked = false;
          }
          const f = run.frame();
          if (!Number.isFinite(f.progress) || !f.stats.length || !f.instruction)
            throw Error(game.key + " invalid HUD");
          if (
            row.end &&
            (!Number.isInteger(row.end.score) ||
              row.end.score < 0 ||
              row.end.score > 100)
          )
            throw Error(game.key + " invalid result");
          if (!row.end) row.last = f.stats;
          rows.push(row);
          w.dispose();
        }
    }
    return {
      rows,
      perfect: bowlingScore(Array(12).fill(10)),
      spares: bowlingScore(Array(21).fill(5)),
    };
  });
  assert.equal(data.perfect, 300);
  assert.equal(data.spares, 150);
  console.log(JSON.stringify(data.rows));
} finally {
  await b.close();
}
