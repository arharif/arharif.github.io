// Sunken Gardens uses metres and seconds. All stepping comes from the shared
// 60 Hz arcade loop. Rendering and browser storage are intentionally separate.
export const odysseyTitles = [
  "Restore the garden bridge",
  "Floating sanctuary",
  "The wind mechanism",
] as const;
export const timeGoals = [23, 32, 42];
export type Checkpoint = { version: 1; stage: number; found: number; hearts: number; seconds: number };
export type StageRecord = { stage: number; stars: number; seconds: number };
export type Campaign = { resume?: Checkpoint; save: (checkpoint: Checkpoint) => void };
type Point = { x: number; y: number; z: number };
type Pad = Point & { width: number; depth: number };
const pad = (x: number, y: number, z: number, width = 9, depth = 10): Pad => ({ x, y, z, width, depth });
const courses = [
  [pad(0, 0, 0, 12, 14), pad(0, 0.4, -14), pad(-3, 0.9, -27), pad(0, 1, -40, 12, 12), pad(0, 1, -69, 13, 12)],
  [
    pad(0, 0, 0, 11, 14),
    pad(3, 1, -15),
    pad(-2, 2, -28),
    pad(2, 3, -41),
    pad(0, 3.5, -54, 11, 12),
    pad(0, 3.5, -85, 13, 12),
  ],
  [
    pad(0, 0, 0, 11, 14),
    pad(-3, 0.8, -15, 8),
    pad(2, 1.8, -29, 8),
    pad(-2, 1, -42, 8),
    pad(0, 1, -56, 14, 14),
    pad(0, 1, -87, 14, 14),
  ],
];
export function validCheckpoint(value: unknown): value is Checkpoint {
  if (!value || typeof value !== "object") return false;
  const c = value as Checkpoint;
  return (
    c.version === 1 &&
    Number.isInteger(c.stage) &&
    c.stage >= 0 &&
    c.stage < courses.length &&
    Number.isInteger(c.found) &&
    c.found > 0 &&
    c.found <= courses[c.stage].length - 2 &&
    Number.isInteger(c.hearts) &&
    c.hearts > 0 &&
    c.hearts <= 3 &&
    Number.isFinite(c.seconds) &&
    c.seconds > 0 &&
    c.seconds <= 86400
  );
}
const over = (p: Point, base: Pad) =>
  Math.abs(p.x - base.x) <= base.width / 2 && Math.abs(p.z - base.z) <= base.depth / 2;
const near = (a: Point, b: Point, r: number) =>
  Math.hypot(a.x - b.x, a.z - b.z) < r && Math.abs(a.y - b.y) < 1.2;
const approach = (v: number, target: number, step: number) =>
  v + Math.sign(target - v) * Math.min(step, Math.abs(target - v));

export function createOdyssey(stage: number, campaign?: Campaign) {
  const islands = courses[stage];
  const fragments = islands.slice(1, -1);
  const shore = fragments[fragments.length - 1],
    gate = islands[islands.length - 1];
  const bank = shore.z - shore.depth / 2;
  const far = gate.z + gate.depth / 2;
  const crossing = pad(0, shore.y, (bank + far) / 2, 4.5, stage === 1 ? 5 : bank - far + 0.3);
  const plates = stage === 2 ? [-3.5, 0, 3.5].map((x) => pad(x, shore.y, shore.z - 3.6, 2, 2)) : [];
  const sequence = [1, 0, 2];
  const hostiles =
    stage === 0
      ? []
      : fragments.slice(0, -1).map((base) => ({
          x: base.x,
          y: base.y + 0.55,
          z: base.z + 2,
          base,
          active: true,
        }));
  const resume =
    validCheckpoint(campaign?.resume) && campaign.resume.stage === stage ? campaign.resume : undefined;
  const start = islands[resume?.found ?? 0];
  const player = { x: start.x, y: start.y, z: start.z + 1.4 };
  const velocity = { x: 0, y: 0, z: 0 };
  let grounded: Pad | undefined = start,
    windowLeft = 0.11,
    buffer = 0,
    jumps = 0,
    dash = 0,
    cooldown = 0,
    lastPlate = -1;
  const state = {
    stage,
    islands,
    fragments,
    player,
    velocity,
    crossing,
    plates,
    hostiles,
    gate,
    found: resume?.found ?? 0,
    seconds: resume?.seconds ?? 0,
    hearts: resume?.hearts ?? 3,
    charge: 0,
    open: false,
    safe: 1,
    won: false,
    lost: false,
    airborne: false,
    gliding: false,
  };
  const chargeComplete = () => state.found === fragments.length && (!plates.length || state.charge === 3);
  state.open = chargeComplete();
  function respawn() {
    const home = islands[state.found];
    Object.assign(player, { x: home.x, y: home.y, z: home.z + 1.4 });
    Object.assign(velocity, { x: 0, y: 0, z: 0 });
    state.safe = 1.6;
    grounded = home;
    jumps = dash = buffer = 0;
  }
  function step(dt: number, input: { x: number; z: number; jump: boolean; hold: boolean; dash: boolean }) {
    if (state.won || state.lost) return;
    state.seconds += dt;
    state.safe = Math.max(0, state.safe - dt);
    cooldown -= dt;
    dash = Math.max(0, dash - dt);
    if (stage === 1) {
      const before = crossing.z;
      crossing.z = (bank + far) / 2 + Math.cos(state.seconds * 1.15) * ((bank - far) / 2 - 2.35);
      if (grounded === crossing) player.z += crossing.z - before;
    }
    const direction = Math.hypot(input.x, input.z);
    if (input.dash && cooldown <= 0 && direction) {
      dash = 0.22;
      cooldown = 1.25;
    }
    const speed = (dash ? 14 : 7.6) / Math.max(1, direction);
    const acceleration = grounded ? 48 : 26;
    velocity.x = approach(velocity.x, input.x * speed, acceleration * dt);
    velocity.z = approach(velocity.z, input.z * speed, acceleration * dt);
    windowLeft = grounded ? 0.11 : Math.max(0, windowLeft - dt);
    buffer = input.jump ? 0.12 : Math.max(0, buffer - dt);
    if (buffer && (windowLeft || jumps < 2)) {
      jumps = windowLeft ? 1 : 2;
      velocity.y = jumps === 1 ? 9 : 8;
      grounded = undefined;
      windowLeft = buffer = 0;
    }
    state.gliding = input.hold && jumps === 2 && velocity.y < 0;
    velocity.y -= 21 * dt;
    if (state.gliding) velocity.y = Math.max(-3.4, velocity.y);
    player.x += velocity.x * dt;
    player.z += velocity.z * dt;
    const before = player.y;
    player.y += velocity.y * dt;
    grounded = undefined;
    for (const base of state.open ? [...islands, crossing] : islands) {
      if (velocity.y <= 0 && before >= base.y - 0.001 && player.y <= base.y && over(player, base)) {
        player.y = base.y;
        grounded = base;
        velocity.y = jumps = 0;
        break;
      }
    }
    if (
      state.found < fragments.length &&
      grounded === fragments[state.found] &&
      near(player, grounded, 1.45)
    ) {
      state.found++;
      campaign?.save({ version: 1, stage, found: state.found, hearts: state.hearts, seconds: state.seconds });
    }
    if (plates.length && !state.open && state.found === fragments.length) {
      const index = plates.findIndex((p) => !!grounded && over(player, p));
      if (index !== -1 && lastPlate !== index)
        state.charge = index === sequence[state.charge] ? state.charge + 1 : 0;
      lastPlate = index;
    }
    state.open = chargeComplete();
    for (const enemy of hostiles) {
      enemy.x = enemy.base.x + Math.sin(state.seconds * (1.25 + stage * 0.17) + enemy.z) * 3;
      if (state.safe || !enemy.active || !near(player, enemy, 0.8)) continue;
      if (dash || (velocity.y < 0 && player.y > enemy.y + 0.12)) {
        enemy.active = false;
      } else {
        state.hearts--;
        state.safe = 2;
        velocity.z = 4;
      }
    }
    if (player.y < -6) {
      state.hearts--;
      respawn();
    }
    state.airborne = !grounded;
    state.lost = state.hearts <= 0;
    state.won = !state.lost && state.open && grounded === gate && near(player, gate, 1.5);
  }
  function instruction() {
    if (state.found < fragments.length)
      return "NOVA · Land on each gold fragment in order. Jump again in the air, then hold to glide.";
    if (!state.open)
      return (
        "NOVA · Step on the pads in order: centre, left, right. Jump over lit pads. " + state.charge + "/3"
      );
    return stage === 1
      ? "NOVA · Board the moving lift, ride across and enter the gate."
      : "NOVA · Bridge restored. Cross the light path to the Celestial Gate.";
  }
  const stars = () =>
    state.won ? 1 + Number(state.hearts === 3) + Number(state.seconds <= timeGoals[stage]) : 0;
  return { state, step, instruction, stars };
}
