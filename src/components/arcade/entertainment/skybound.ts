import { ConeGeometry } from "three";
import { axis, clamp, figure, random, v, type Setup } from "./world";
import { safeStorage } from "@/lib/storage";

// A route is a sequence of ledges, with a moving ferry between two of them.
// Distances are in metres. Both views use this same collision surface.
export const skybound: Setup = (w, game, level) => {
  const stage = level - 6,
    region = Math.floor(stage / 3),
    length = 6 + stage,
    seed = random(227 + stage);
  const colour = ["#ffe2a6", "#a3e4b4", "#ff9975"][region];
  const leaf = ["#678d44", "#25c9ae", "#c375b7"][region];
  w.light("#c892c5", "#54487f", "#fff2d9", 0.012);
  w.backdrop(region === 2 ? "stardust" : "cloudbank");
  const ledges = Array.from({ length }, (_, i) => {
    const moving = i > 1 && i < length - 1 && (i + stage) % 3 === 0;
    const base = i * 5.1,
      y = i === 0 ? 0 : 0.77 * Math.sin(i * 1.18 + stage);
    const node = w.group(base, y, 0),
      width = !i || i === length - 1 ? 5.5 : moving ? 3.1 : 3.85;
    w.box(0, -0.28, 0, width, 0.55, 3, moving ? "#875543" : "#9c7965", 0, node);
    w.box(
      0,
      -0.065,
      0,
      width + 0.08,
      0.13,
      3.06,
      moving ? colour : leaf,
      0.14,
      node,
    );
    if (!moving) {
      const rock = w.mesh(
        "cliff",
        () => new ConeGeometry(1, 1, 7),
        "#765568",
        0,
        node,
      );
      rock.scale.set(width * 0.47, 2 + seed() * 3, 1.4);
      rock.rotation.x = Math.PI;
      rock.position.y = -rock.scale.y / 2 - 0.45;
      for (let j = 0; j < 8; j++) {
        const x = (seed() - 0.5) * width;
        w.ball(
          x,
          -seed() * 0.44,
          1.51,
          0.09 + seed() * 0.17,
          j % 3 ? leaf : colour,
          0,
          node,
        );
      }
      if (i % 2 === 0)
        for (let j = 0; j < 4; j++)
          w.box(
            0.32 + j * 0.18,
            -5,
            -0.76,
            0.2,
            9.3,
            0.38,
            j % 2 ? "#c6f5fc" : "#77cee6",
            0.28,
            node,
          );
    } else
      for (let j = -1; j <= 1; j++)
        w.box(j * 0.65, -0.27, 1.52, 0.34, 0.1, 0.08, "#ffcc61", 1, node);
    const jewel =
      i && i !== length - 1 ? w.gem(base, y + 1.3, 0, 0.36, "#ffb220") : null;
    return { node, base, y, width, moving, jewel };
  });
  for (let i = 0; i < length; i++) {
    const arch = w.group(i * 7 - 6, -2 + seed() * 3, -8 - seed() * 8);
    for (const side of [-1, 1]) {
      w.box(side * 2.6, -4, 0, 1, 11, 1, "#b59686", 0, arch);
      w.box(side * 2.6, 1.4, 0, 1.27, 0.35, 1.3, "#ffe0a9", 0, arch);
    }
    w.ring(0, 1.35, 0, 2.6, "#ffdabe", arch);
    for (let j = 0; j < 13; j++) {
      const a = (j * Math.PI) / 12;
      w.box(
        2.6 * Math.cos(a),
        1.3 + 2.6 * Math.sin(a),
        0,
        0.84,
        0.76,
        1,
        j % 2 ? "#e6c29f" : "#b89e93",
        0,
        arch,
      ).rotation.z = a;
    }
  }
  const exit = ledges[length - 1];
  const gate = w.ring(exit.base, exit.y + 1.45, -0.8, 1.45, "#ffe195");
  const explorers = Array.from({ length: w.local ? 2 : 1 }, (_, i) => {
    const suit = i ? "#ee6950" : "#1685ab";
    const person = figure(w, 0, i ? 0.4 : -0.2, suit);
    w.ball(0, 1.5, 0, 0.325, "#ffdfb5", 0, person.actor);
    w.box(0, 0.88, -0.34, 0.56, 0.6, 0.25, "#7e4833", 0, person.actor);
    w.gem(0, 0.91, -0.5, 0.12, "#ffcf48", person.actor);
    const scarf = w.box(
      0,
      1.15,
      -0.51,
      0.32,
      0.09,
      0.92,
      suit,
      0,
      person.actor,
    );
    return {
      person,
      scarf,
      p: person.actor.position,
      ground: 0,
      vy: 0,
      jumps: 0,
      atExit: false,
    };
  });
  const drone = w.group();
  w.ball(0, 0, 0, 0.24, "#ffad39", 0.2, drone);
  w.ball(0, 0, 0.13, 0.18, "#22345b", 0, drone);
  for (const sign of [-1, 1])
    w.ball(sign * 0.12, 0.02, 0.26, 0.04, "#6ffffb", 1, drone);
  const wings = [-1, 1].map((s) =>
    w.box(s * 0.29, 0.26, 0, 0.47, 0.055, 0.18, "#ffe7a1", 0.4, drone),
  );
  let time = 0,
    found = 0,
    hearts = 4,
    checkpoint = 0,
    notice =
      "Collect the gold shards in order. Jump twice, then hold to glide.";
  const key = "x1-arcade-sky:" + stage + ":" + explorers.length;
  const checkpointAt = (n: number) => {
    while (n > 0 && ledges[n].moving) n--;
    return n;
  };
  function reset(i: number) {
    const a = explorers[i];
    a.ground = checkpoint;
    a.jumps = 0;
    a.vy = 0;
    a.atExit = false;
    a.p.x = ledges[checkpoint].base;
    a.p.y = ledges[checkpoint].y;
  }
  if (w.resumeSky) {
    try {
      const data = JSON.parse(safeStorage.get(key) || "null");
      if (
        data?.v === 1 &&
        Number.isInteger(data.found) &&
        data.found > 0 &&
        data.found < length - 1 &&
        Number.isInteger(data.hearts) &&
        data.hearts > 0 &&
        data.hearts <= 4 &&
        Number.isFinite(data.time) &&
        data.time >= 0 &&
        data.time < 86400
      ) {
        found = data.found;
        hearts = data.hearts;
        time = data.time;
        checkpoint = checkpointAt(found);
        explorers.forEach((_, i) => reset(i));
      }
    } catch {
      /* Ignore invalid optional checkpoints. */
    }
  }
  const camera = (dt: number) => {
    const xs = explorers.map((a) => a.p.x),
      focus = (Math.max(...xs) + Math.min(...xs)) / 2;
    const wide = Math.max(...xs) - Math.min(...xs);
    const x = clamp(focus + 2.7, 2.7, exit.base - 2);
    w.view(
      v(x, 3.3, Math.max(12, (10 + wide) / w.camera.aspect)),
      v(x, 0.85, 0),
      dt,
      6,
    );
  };
  camera(1);
  return {
    update(dt, input) {
      time += dt;
      const delta = ledges.map(({ node, moving, base, jewel }, i) => {
        const prior = node.position.x;
        if (moving)
          node.position.x =
            base + Math.sin(time * (1 + stage * 0.05) + i) * 0.88;
        if (jewel) {
          jewel.visible = i > found;
          jewel.position.x = node.position.x;
          if (!w.reducedMotion) jewel.rotation.y = time * 2;
        }
        return node.position.x - prior;
      });
      gate.material = w.material(
        found === length - 2 ? "#71ffec" : "#927077",
        0.65,
      );
      for (let i = 0; i < explorers.length; i++) {
        const a = explorers[i],
          k = i ? w.second : input,
          p = a.p;
        if (a.atExit) continue;
        const dx = axis(k, "right", "left");
        if (a.ground >= 0) p.x += delta[a.ground];
        if (k.pressed.has("action") && a.jumps < 2) {
          a.vy = 8.6;
          a.jumps++;
          a.ground = -1;
          w.sound("hit");
        }
        const old = p.y;
        a.vy = Math.max(a.vy - 23 * dt, k.held.has("action") ? -3.1 : -16);
        p.x = clamp(
          p.x + dx * dt * (k.held.has("special") ? 8 : 6),
          -2,
          Math.min(exit.base + 1, ledges[found + 1].base + 1),
        );
        p.y += a.vy * dt;
        a.ground = -1;
        for (let j = 0; j < length; j++) {
          const ledge = ledges[j];
          if (
            a.vy <= 0 &&
            old >= ledge.y - 0.001 &&
            p.y <= ledge.y &&
            Math.abs(p.x - ledge.node.position.x) < ledge.width / 2 + 0.13
          ) {
            p.y = ledge.y;
            a.ground = j;
            a.vy = a.jumps = 0;
            if (j === found + 1 && j < length - 1) {
              found = j;
              checkpoint = checkpointAt(j);
              w.sound("collect");
              const val = JSON.stringify({ v: 1, hearts, time, found });
              safeStorage.set(key, val);
              notice =
                safeStorage.get(key) === val
                  ? "Shard secured. Checkpoint saved."
                  : "Shard secured. This checkpoint is session only.";
            }
            if (
              j === length - 1 &&
              found === length - 2 &&
              Math.abs(p.x - exit.base) < 1
            ) {
              a.atExit = true;
              notice = "Waiting at the gate for your partner.";
            }
            break;
          }
        }
        if (dx) a.person.actor.rotation.y = (dx * Math.PI) / 2;
        a.person.animate(time, dx ? 5 : 0);
        a.scarf.rotation.x =
          0.1 + (w.reducedMotion ? 0 : Math.sin(7 * time) * 0.15);
        if (p.y < -5) {
          hearts--;
          reset(i);
          notice = "Back at the last safe island.";
          w.sound("miss");
        }
      }
      const lead = explorers.reduce((a, b) => (a.p.x > b.p.x ? a : b));
      if (explorers.length === 2)
        explorers.forEach((a, i) => {
          if (lead.p.x - a.p.x > 12 && !a.atExit) reset(i);
        });
      drone.position.copy(lead.p).add(v(-1.15, 2.2, 0.25));
      if (!w.reducedMotion)
        wings.forEach(
          (wing, i) =>
            (wing.rotation.z =
              (i ? 1 : -1) * (0.4 + 0.5 * Math.sin(time * 21))),
        );
      camera(dt);
      const won = explorers.every((a) => a.atExit);
      if (won || hearts <= 0) {
        if (won) safeStorage.remove(key);
        w.end({
          won,
          score: won
            ? Math.round(80 + hearts * 5)
            : Math.round((70 * found) / (length - 2)),
          detail: won
            ? "Gate reached in " + time.toFixed(1) + " seconds."
            : "Out of hearts. Reopen this stage to continue from your checkpoint.",
        });
      }
    },
    frame: () => ({
      instruction:
        found === length - 2 && !explorers.some((a) => a.atExit)
          ? "The gate is open. Reach the glowing ring."
          : notice,
      stats: [
        ["Fragments", found + "/" + (length - 2)],
        ["Hearts", Math.max(0, hearts)],
        ["Time", time.toFixed(1) + " s"],
        [
          "At gate",
          explorers.filter((a) => a.atExit).length + "/" + explorers.length,
        ],
      ],
      progress: found / (length - 2),
    }),
  };
};
