// Bundle only for tests. No clock overrides or QA hooks in the shipped game.
import { build } from "esbuild";
import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const base = "./src/components/arcade/entertainment/";
const bundle = await build({
  stdin: {
    contents: `
export {Chess} from "chess.js"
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
    const sports = [];
    for (const rules of ["60", "120", "180", "clock", "points", "cup"]) {
      const football = Number(rules) > 0;
      const game = activeGames.find(
        (g) => g.key === (football ? "x1-football" : "x1-basketball"),
      );
      const level = 0,
        start = await setup(game, level);
      for (const side of ["solo", "P1", "P2"]) {
        const row = { rules, side, seconds: 0 };
        const world = new World(
          (result) => {
            row.result = result;
          },
          () => {},
        );
        world.matchRules = rules;
        world.local = side !== "solo";
        const run = start(world, game, level);
        const first = input();
        function press(p, keys) {
          p.pressed = new Set(keys.filter((k) => !p.held.has(k)));
          p.released = new Set([...p.held].filter((k) => !keys.includes(k)));
          p.held = new Set(keys);
        }
        for (let i = 0; i < 60 * 360 && !row.result; i++) {
          let a = [],
            b = [];
          if (football) {
            if (i / 60 >= Number(rules)) {
              if (i % 60 === 10)
                a = side === "P2" ? ["action"] : ["action", "right"];
              if (i % 60 === 30)
                b = side === "P2" ? ["action", "right"] : ["action"];
            }
          } else {
            if (i % 120 < (side === "P2" ? 11 : 41)) a = ["action"];
            if (i % 120 < (side === "P1" ? 11 : 41)) b = ["action"];
          }
          press(first, a);
          press(world.second, b);
          run.update(1 / 60, first);
          row.seconds = (i + 1) / 60;
        }
        world.dispose();
        sports.push(row);
      }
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
          const race = ["speed-kart", "neon-racing"].includes(game.key);
          if (race) w.steeringAssist = true;
          Math.random = random(74 + level);
          const extended = ["crazy-golf", "billiards-pro"].includes(game.key);
          w.camera.aspect = 1.8;
          const set = await setup(game, level),
            run = set(w, game, level);
          const first = input();
          const opponent =
            game.key === "x1-chess" && !duo ? new suite.Chess() : null;
          let selection = null;
          function tick(player, keys) {
            player.pressed = new Set(keys.filter((x) => !player.held.has(x)));
            player.released = new Set(
              [...player.held].filter((x) => !keys.includes(x)),
            );
            player.held = new Set(keys);
          }
          const avatar = w.scene.children.find(
            (c) =>
              c.isGroup &&
              c.children.some((p) => p.isGroup && p.position.y === 0.53),
          );
          const routes = {
            "grand-adventure": [
              [
                [0, -4],
                [14, -12],
                [-6, -25],
                [13, -32],
              ],
              [
                [-4, -7],
                [-24, -9],
                [-25, -27],
                [19, -28],
                [26, -6],
              ],
              [
                [4, -5],
                [22, -8],
                [11, -25],
                [-11, -24],
                [-26, 3],
                [15, 28],
              ],
            ],
            "lost-kingdom": [
              [
                [-8, -2],
                [-11, -15],
                [7, -5],
              ],
              [
                [7, -5],
                [9, -19],
                [-8, -2],
                [-11, -15],
              ],
              [
                [0, -12],
                [-11, -15],
                [-8, -2],
                [9, -19],
                [7, -5],
              ],
            ],
            "dead-air": [
              [
                [-7, 3],
                [-7, -1],
                [7, -1],
                [7, -3],
                [7, -6],
                [-6, -6],
              ],
              [
                [-7, 3],
                [-7, -5],
                [-7, -7],
                [6, -7],
                [6, -6],
                [9, -6],
                [9, 5],
                [8, 5],
              ],
              [
                [-7, 3],
                [-8, -7],
                [0, -7],
                [8, -7],
                [8, -6],
                [8, 5],
              ],
            ],
            "survival-island": Array.from({ length: 3 }, () => [
              [0, -3],
              [-7, 0],
              [-5, -11],
              [-10, -15],
              [5, -13],
              [16, -10],
              [17, 6],
              [6, 11],
            ]),
            "ocean-explorer": [
              [
                [0, -5, -2],
                [6, -15, -4],
                [-9, -21, -6],
              ],
              [
                [4, -7, -3],
                [-9, -18, -5],
                [8, -28, -7],
                [21, -12, -9],
              ],
              [
                [0, -7, -4],
                [-14, -18, -7],
                [-19, -29, -9],
                [8, -34, -10],
                [17, -11, -6],
              ],
            ],
          };
          const walk = routes[game.key]?.[level];
          const sub =
            game.key === "ocean-explorer" &&
            w.scene.children.find(
              (c) => c.isGroup && c.position.y === -1 && c.position.z === 4,
            );
          let leg = 0,
            stuck = 0,
            prior = 0,
            dwell = 0;
          const cityCar =
            game.key === "city-driver" &&
            w.scene.children.find(
              (c) => c.isGroup && c.position.z === 5 && c.position.x === 0,
            );
          const roads = [
            [
              [0, -30],
              [-30, -30, 1],
              [-30, -60],
              [30, -60],
              [30, -30, 1],
              [30, 30, 1],
            ],
            [
              [0, -30],
              [30, -30, 1],
              [30, 60],
              [0, 60, 1],
              [-60, 60],
              [-60, 30, 1],
            ],
            [
              [0, -30],
              [-60, -30, 1],
              [-60, -60],
              [60, -60],
              [60, 30, 1],
              [0, 30],
              [0, -60, 1],
            ],
          ][level];
          const ship =
            game.key === "space-explorer" &&
            w.scene.children.filter((c) => c.isGroup).at(-1);
          const beacons = ship
            ? w.scene.children.filter(
                (c) => c.isGroup && c.children.length === 2 && c.position.z < 0,
              )
            : [];
          const buggy =
            game.key === "scrap-carnival" &&
            w.scene.children.find((c) => c.isGroup && c.position.x === -3.5);
          const parts = buggy
            ? w.scene.children.filter(
                (c) => c.position.y === 0.58 && c.scale.x === 0.53,
              )
            : [];
          const ledges = [
            [0, 7, 13.4, 20.4, 27, 34.3, 41],
            [0, 7.5, 14, 21, 27.2, 34, 40.2, 47],
            [0, 7.5, 14.5, 21, 27, 33.5, 39.9, 46.1, 53.5],
          ][level];
          const phases = [
            [0, 1, 0, 2, 0, 1, 0],
            [0, 1, 0, 2, 0, 1, 2, 0],
            [0, 1, 0, 2, 1, 0, 2, 1, 0],
          ][level];
          const orb = w.scene.children.find(
            (c) => c.isMesh && c.position.z === 9.5 && c.scale.x === 0.43,
          );
          const fields = [
            [
              [0, 0],
              [-8, 0],
              [-8, 0.6],
              [8, 0.6],
              [8, -6],
              [8, -11],
              [0, -11],
              [0, -10],
            ],
            [
              [2, 9],
              [2, 2],
              [7, 2],
              [7, 6],
              [7, 2],
              [-1, 2],
              [-1, -2],
              [-7, -2],
              [-7, -7],
              [-7, -11.5],
              [0, -11.5],
              [0, -10],
            ],
            [
              [-5.6, 9],
              [-5.6, 1],
              [-9, 1],
              [-9, 6],
              [-9, 1.35],
              [9, 1.35],
              [9, 0],
              [9, 1.35],
              [5, 1.35],
              [5, -8],
              [-6, -8],
              [0, -8],
              [0, -10],
            ],
          ][level];
          let oldX = 0,
            oldZ = 9.5;
          let jump = -90,
            phase = 1,
            delivery = false;
          let returning = false;
          const steps = extended
            ? 265000
            : race ||
                walk ||
                [
                  "x1-grand-casino",
                  "x1-chess",
                  "gravity-shift",
                  "royal-blackjack",
                  "poker-royale",
                  "golden-roulette",
                  "city-driver",
                  "space-explorer",
                  "mountain-rider",
                  "lockdown-relay",
                  "scrap-carnival",
                  "clockwork-courier",
                  "skyline-runner",
                  "midnight-service",
                  "neon-maze",
                  "monster-trucks",
                  "flight-simulator",
                  "x1-tennis",
                  "x1-football",
                  "x1-basketball",
                  "x1-bowling",
                  "air-hockey",
                  "battle-arena",
                  "lucky-arcade",
                ].includes(game.key)
              ? 15500
              : nova
                ? 2000
                : level === 0 || game.key === "moroccan-carta"
                  ? 14200
                  : 120;
          for (let i = 0; i < steps && !row.end; i++) {
            let a = [],
              other = [];
            if (game.key === "skyline-runner") {
              const note = run.frame().instruction;
              if (
                note.startsWith("Roof edge in 1") ||
                note.startsWith("Jump the barrier · 3")
              )
                a = ["action"];
              if (note.startsWith("Slide below the sign · 4")) a = ["special"];
            } else if (game.key === "clockwork-courier") {
              const x = avatar.position.x;
              if (leg === 0) leg = 1;
              const target = ledges[leg];
              if (target - x > 0.6) a = ["right"];
              else if (x - target > 0.7) a = ["left"];
              if (i - jump >= 78 && leg < ledges.length) {
                jump = i;
              }
              if (i - jump === 10 && phases[leg] && phases[leg] !== phase) {
                a.push("special");
                phase = 3 - phase;
              }
              if (i - jump < 50) a.push("action");
              if (i - jump === 67 && target - x < 2 && leg < ledges.length - 1)
                leg++;
            } else if (game.key === "lockdown-relay") {
              const route = [
                [54, 58, 62, 8, 3, 8],
                [54, 55, 62, 61, 43, 44, 26, 25, 26, 8, 0, 8],
                [54, 62, 59, 41, 44, 26, 8, 0, 3, 21, 3, 8],
              ][level];
              const idx = route[leg],
                x = ((idx % 9) - 4) * 3.55,
                z = (Math.floor(idx / 9) - 3) * 3.55,
                p = avatar.position;
              if (Math.abs(p.x - x) > 0.18) a.push(p.x < x ? "right" : "left");
              else if (Math.abs(p.z - z) > 0.18)
                a.push(p.z < z ? "down" : "up");
              else {
                if (leg < route.length - 1) leg++;
                a = ["action"];
              }
              if (i % 305 === [100, 110, 233][level]) a.push("special");
            } else if (buggy) {
              const p = buggy.position;
              const part = parts
                .filter((c) => c.visible)
                .sort(
                  (a, b) => a.position.distanceTo(p) - b.position.distanceTo(p),
                )[0];
              if (!part) throw Error("Scrap scene missing");
              if (part.position.distanceTo(p) < 2.5) delivery = true;
              if (
                Math.hypot(p.x - 8.4, p.z + 6.7) < 0.9 ||
                part.position.distanceTo(p) > 6
              )
                delivery = false;
              const { x, z } = delivery ? { x: 8.4, z: -6.7 } : part.position;
              if (Math.abs(p.x - x) > 0.35) a.push(p.x < x ? "right" : "left");
              if (Math.abs(p.z - z) > 0.35) a.push(p.z < z ? "down" : "up");
            } else if (ship) {
              const next = beacons.find((c) => c.visible);
              const delta = ship.position.clone().set(0, 0, 2);
              if (next) delta.copy(next.position);
              delta.sub(ship.position);
              const yaw = Math.atan2(delta.x, -delta.z) + ship.rotation.y;
              const steer = Math.atan2(Math.sin(yaw), Math.cos(yaw));
              const pitch =
                Math.atan2(delta.y, Math.hypot(delta.x, delta.z)) -
                ship.rotation.x;
              if (Math.abs(pitch) > 0.018) a.push(pitch > 0 ? "up" : "down");
              if (Math.abs(steer) > 0.018) a.push(steer > 0 ? "right" : "left");
              const speed = parseFloat(run.frame().stats[1][1]);
              if (
                delta.length() < 3 + speed ** 2 / 32 ||
                Math.abs(steer) > 0.22 ||
                Math.abs(pitch) > 0.24
              )
                a.push("special");
              else a.push("action");
            } else if (cityCar) {
              const [x, z, stop] = roads[leg];
              const pos = cityCar.position;
              const d = Math.hypot(pos.x - x, pos.z - z),
                v = parseFloat(run.frame().stats[0][1]) / 3.6;
              const theta =
                Math.atan2(x - pos.x, pos.z - z) + cityCar.rotation.y;
              const steer = Math.atan2(Math.sin(theta), Math.cos(theta));
              if (d < (stop ? 1.3 : 2.9)) {
                a = ["special"];
                if (!stop || v < 0.14) {
                  if (stop) a.push("action");
                  leg = Math.min(leg + 1, roads.length - 1);
                }
              } else {
                if (Math.abs(steer) > 0.02)
                  a.push(steer > 0 ? "right" : "left");
                if (
                  (v > 4 && Math.abs(steer) > 0.15) ||
                  (v > 2 && d < v * 0.28 + 1.2)
                )
                  a.push("special");
                else if (v < 10) a.push("up");
              }
            } else if (walk) {
              const [x, z, y] =
                walk[leg] ??
                (game.key === "lost-kingdom"
                  ? [0, -26]
                  : game.key === "dead-air"
                    ? [-7, 7]
                    : [0, 5, -0.8]);
              const pos = (sub || avatar).position;
              const range = Math.hypot(pos.x - x, pos.z - z);
              if (range < 0.55 && sub && Math.abs(y - pos.y) > 0.8)
                a = ["special", y > pos.y ? "up" : "down"];
              else if (range < 0.55) {
                if (game.key === "lost-kingdom" ? dwell === 0 : i % 6 === 0)
                  a = ["action"];
                if (++dwell > 24 && leg < walk.length) {
                  dwell = 0;
                  leg++;
                }
              } else {
                if (Math.abs(x - pos.x) > 0.29)
                  a.push(pos.x < x ? "right" : "left");
                if (Math.abs(z - pos.z) > 0.29)
                  a.push(pos.z < z ? "down" : "up");
                if (Math.abs(range - prior) < 0.0001) stuck++;
                else if (stuck > 0 && stuck < 8) stuck = 0;
                if (stuck >= 8) {
                  a = [["left", "right", "up", "down"][Math.floor(i / 45) % 4]];
                  if (++stuck > 42) stuck = 0;
                }
              }
              prior = range;
            } else if (game.key === "midnight-service") {
              const hud = run.frame();
              const shift = level > 2;
              const which = hud.stats[0][1];
              let [x, z] = shift
                ? [
                    [-8, -4.5],
                    [0, -4.5],
                    [8, -4.5],
                    [8, 6.5],
                    [-8, 6.5],
                  ][parseInt(which) - 1]
                : [{ PREP: -7, STOVE: 0, PASS: 7 }[which], -1];
              const pos = avatar.position;
              if (shift) {
                const energy = parseInt(hud.stats[1][1]);
                if (energy < 35) returning = true;
                if (energy >= 98) returning = false;
                if (returning) {
                  x = 0;
                  z = 1;
                }
                if (pos.z > 3 && z < 4) {
                  x = 0;
                } else if (z > 5 && Math.abs(pos.z - 6.5) > 0.2) {
                  x = 0;
                }
              }
              if (Math.abs(pos.x - x) > 0.15)
                a.push(pos.x < x ? "right" : "left");
              else if (Math.abs(pos.z - z) > 0.15)
                a.push(pos.z < z ? "down" : "up");
              else if (
                shift ||
                (i % 3 === 0 &&
                  (hud.stats[2][1] === "—" || parseInt(hud.stats[2][1]) >= 99))
              )
                a.push("action");
            } else if (game.key === "flight-simulator") {
              if (level === 2 && i < 12) a.push("right");
              if (level === 2 && i >= 81 && i < 93) a.push("left");
              if (i >= 33 && i < 134) a.push("down");
              if (i >= 340) a.push("special");
            } else if (game.key === "neon-maze") {
              const hint = run.frame().instruction.split(" · ")[1];
              if (i % 13 === 0) a = ["action"];
              if (i % 13 === 1 && hint) a = [hint];
            } else if (game.key === "monster-trucks") {
              a = ["up"];
              if (run.frame().instruction.includes("Airborne"))
                a.push("action");
            } else if (race) {
              a = ["up"];
              other = i > 70 ? ["up"] : [];
            } else if (nova) {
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
              if (!duo) {
                const ball = w.scene.children.find(
                  (o) =>
                    o.geometry?.type === "SphereGeometry" && o.scale.x === 0.29,
                );
                const p = avatar.position,
                  b = ball.position;
                const near = Math.hypot(p.x - b.x, p.z - b.z);
                a = ["special"];
                if (near > 1.02 || first.held.has("action") === false)
                  a.push("action");
                if (Math.abs(p.x - b.x) > 0.2)
                  a.push(p.x < b.x ? "right" : "left");
                if (Math.abs(p.z - b.z) > 0.2)
                  a.push(p.z < b.z ? "down" : "up");
                w.camera.updateMatrixWorld();
                first.pointer = p
                  .clone()
                  .set(i % 700 < 350 ? 2.06 : -2.06, 0, -22.6)
                  .project(w.camera);
                if (run.frame().instruction.startsWith("Penalty"))
                  a = i % 3 ? ["right"] : ["right", "action"];
              }
              other = i % 102 < 44 ? ["down", "right", "action"] : ["down"];
            } else if (
              game.key === "x1-bowling" ||
              game.key === "crazy-golf" ||
              game.key === "billiards-pro"
            ) {
              a = i % 100 < 40 ? ["action"] : [];
              if (game.key === "billiards-pro") {
                a = i % 100 < 51 ? ["action"] : [];
                if (i % 100 === 10) {
                  const balls = w.scene.children.filter(
                    (n) =>
                      n.geometry?.type === "SphereGeometry" &&
                      Math.abs(n.position.y - 1.6) < 0.01,
                  );
                  const cue = balls[0];
                  const seat = run.frame().stats[0][0].startsWith("P2") ? 1 : 0;
                  const legal = balls.filter(
                    (n, j) =>
                      n.visible &&
                      j &&
                      j !== 8 &&
                      (!duo || Number(j > 8) === seat),
                  );
                  const target =
                    legal[Math.floor(Math.random() * legal.length)] ?? balls[8];
                  if (cue && target) {
                    const t = target.position.clone(),
                      offset = t
                        .clone()
                        .set(
                          Math.sign(t.x || 1) * 4.75,
                          1.6,
                          Math.round(t.z / 8) * 8.05,
                        )
                        .sub(t)
                        .normalize();
                    t.addScaledVector(offset, -0.54);
                    t.y = 1.33;
                    w.camera.updateMatrixWorld();
                    first.pointer = t.project(w.camera);
                    first.clicked = true;
                  }
                }
              }
              if (game.key === "crazy-golf" && i % 100 === 20)
                a.push("special");
            } else if (game.key === "gravity-shift") {
              const p = orb.position;
              const [x, z] = fields[leg];
              const vx = (p.x - oldX) * 60,
                vz = (p.z - oldZ) * 60;
              oldX = p.x;
              oldZ = p.z;
              const axisX = Math.abs(p.x - x) > 0.24;
              if (Math.abs(p.z - z) < 0.24 && !axisX) {
                if (leg < fields.length - 1) leg++;
                a = ["special"];
              } else if (
                axisX
                  ? Math.abs(vx) > 0.3 + Math.abs(p.x - x) * 2
                  : Math.abs(vz) > 0.3 + Math.abs(p.z - z) * 2
              )
                a = ["special"];
              else
                a = [
                  axisX
                    ? p.x < x
                      ? "right"
                      : "left"
                    : p.z < z
                      ? "down"
                      : "up",
                ];
            } else if (game.key === "lucky-arcade") {
              const f = run.frame().stats;
              const symbols = ["Star", "Crown", "Diamond", "Moon", "Sun"];
              a =
                i % 3 === 0 &&
                symbols[(symbols.indexOf(f[2][1]) + [0, 1, 4][level]) % 5] ===
                  f[3][1]
                  ? ["action"]
                  : [];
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
              a =
                i % 15
                  ? []
                  : [game.key === "poker-royale" ? "action" : "special"];
            else if (game.key === "golden-roulette")
              a = i % 12 ? [] : ["action"];
            else if (game.key === "x1-chess") {
              let move = (
                level === 1
                  ? [
                      "e2",
                      "e4",
                      "e7",
                      "e5",
                      "f1",
                      "c4",
                      "b8",
                      "c6",
                      "d1",
                      "h5",
                      "g8",
                      "f6",
                      "h5",
                      "f7",
                    ]
                  : ["f2", "f3", "e7", "e5", "g2", "g4", "d8", "h4"]
              )[i];
              if (opponent) {
                move = undefined;
                const f = run.frame();
                if (f.stats[0][1] === "White") {
                  if (opponent.turn() === "b") opponent.move(f.stats[2][1]);
                  if (selection) {
                    move = selection.to;
                    opponent.move(selection);
                    selection = null;
                  } else {
                    const legal = opponent
                      .moves({ verbose: true })
                      .filter((m) => !m.promotion || m.promotion === "q");
                    selection =
                      legal.find((m) => m.san.includes("#")) ??
                      legal.find((m) => m.captured) ??
                      legal[Math.floor(Math.random() * legal.length)];
                    move = selection.from;
                  }
                }
              } else if (i > 15) break;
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
              other = ["down", i % 147 < 90 ? "right" : "left"];
              if (level === 0 || (level === 2 && duo)) {
                const puck = w.scene.children.find(
                  (o) => o.position.y === 1.555,
                );
                if (puck) {
                  const v = puck.position;
                  const pos = run.frame().stats[3][1].split(",").map(Number);
                  const dest = v.z > 0 ? v.z + 0.44 : 5.9;
                  a = [];
                  if (Math.abs(pos[0] - v.x) > 0.15)
                    a.push(pos[0] < v.x ? "right" : "left");
                  if (Math.abs(pos[1] - dest) > 0.15)
                    a.push(pos[1] < dest ? "down" : "up");
                  if (i % 4 === 0) a.push("action");
                }
              } else if (i % 70 === 0) a.push("action");
              if (i % 55 === 0) other.push("action");
            } else if (game.key === "battle-arena") {
              a = i % 12 ? ["up"] : ["up", "action"];
            } else if (game.key === "x1-grand-casino") {
              const [x, z] = [
                [0, 5.5],
                [6, 5.5],
                [-6, 5.5],
                [-6, -5],
                [-6, -12.5],
                [6, -12.5],
                [6, -5],
                [0, -5.5],
              ][leg];
              const p = avatar.position;
              if (Math.abs(p.x - x) > 0.16) a.push(p.x < x ? "right" : "left");
              else if (Math.abs(p.z - z) > 0.16)
                a.push(p.z < z ? "down" : "up");
              else {
                a = ["special"];
                if (leg < 7) leg++;
              }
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
      sports,
      perfect: bowlingScore(Array(12).fill(10)),
      spares: bowlingScore(Array(21).fill(5)),
    };
  });
  console.error(JSON.stringify(data.sports));
  for (const row of data.sports) {
    const ctx = JSON.stringify(row);
    assert.ok(row.result, ctx);
    if (Number(row.rules)) {
      assert.ok(row.seconds >= Number(row.rules), ctx);
      assert.match(row.result.detail, /penalt/i, ctx);
    }
    if (row.rules === "clock") assert.ok(row.seconds >= 90, ctx);
    if (row.side !== "solo")
      assert.equal(row.result.won, row.side === "P1", ctx);
    if (row.rules === "cup")
      assert.match(row.result.detail, /Street Cup.*\//, ctx);
  }
  assert.equal(data.perfect, 300);
  assert.equal(data.spares, 150);
  assert.equal(new Set(data.rows.map((r) => r.game)).size, 35);
  for (const row of data.rows) {
    const context =
      row.game + " · " + (row.duo ? "local" : "solo") + " · " + row.level;
    assert.ok(row.end, context + " did not resolve");
    assert.ok(row.end.detail?.length, context + " needs a result message");
    assert.equal(typeof row.end.won, "boolean", context);
    if (
      [
        "x1-super-adventure",
        "x1-basketball",
        "x1-football",
        "neon-racing",
        "speed-kart",
        "grand-adventure",
        "lost-kingdom",
        "survival-island",
        "clockwork-courier",
        "skyline-runner",
        "scrap-carnival",
        "monster-trucks",
        "mountain-rider",
        "space-explorer",
        "flight-simulator",
        "ocean-explorer",
        "midnight-service",
        "neon-maze",
        "gravity-shift",
        "city-driver",
        "x1-grand-casino",
        "lucky-arcade",
      ].includes(row.game)
    )
      assert.equal(row.end.won, true, context);
    if (["neon-racing", "speed-kart"].includes(row.game) && row.duo)
      assert.match(row.end.detail, /Finish line/);
    if (row.game === "x1-chess" && row.duo)
      assert.equal(
        row.end.detail,
        row.level === 1 ? "Checkmate. White wins." : "Checkmate. Black wins.",
      );
    if (row.game === "x1-bowling" && row.duo)
      assert.match(row.end.detail, /300.*300/);
    if (row.game === "air-hockey") assert.match(row.end.detail, /7/);
  }
  console.log(JSON.stringify(data.rows));
} finally {
  await b.close();
}
