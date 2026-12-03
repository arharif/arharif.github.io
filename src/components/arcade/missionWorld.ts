import * as T from 'three';
import type { MissionId } from './missionCatalogue';

export type Move = 'forward' | 'back' | 'left' | 'right';
export type Quality = 'balanced' | 'performance';
export type SceneHandle = { dispose: () => void; look: (delta: number) => void; select: (x: number, y: number) => void };
export type WorldInput = { keys: Set<Move>; paused: boolean; reduced: boolean; active: number };
const colorOf = (color: string) => new T.Color(color);
const floor = '#101b2c';
const metal = '#26334c';
const place = (root: T.Object3D, object: T.Object3D, x: number, y: number, z: number) => {
  object.position.set(x, y, z); root.add(object); return object;
};
function mesh(geometry: T.BufferGeometry, color: string, bright = false) {
  return new T.Mesh(geometry, new T.MeshStandardMaterial({color, roughness: .65, emissive: bright ? color : '#000000', emissiveIntensity: bright ? .7 : 0}));
}
function box(root: T.Object3D, x: number, y: number, z: number, width: number, height: number, length: number, color: string, bright = false) {
  return place(root, mesh(new T.BoxGeometry(width, height, length), color, bright), x, y, z);
}
function cylinder(root: T.Object3D, x: number, y: number, z: number, radius: number, height: number, color: string) {
  return place(root, mesh(new T.CylinderGeometry(radius, radius, height, 14), color), x, y, z);
}
function glow(root: T.Object3D, x: number, y: number, z: number, radius: number, color: string) {
  return place(root, mesh(new T.TorusGeometry(radius, .035, 8, 40), color, true), x, y, z);
}
function cockpit(root: T.Object3D, kind: MissionId, hue: string) {
  if (kind === 'critical-infrastructure') {
    cylinder(root, 0, 1.2, 0, .75, 2.4, '#485068');
    cylinder(root, 0, 2.45, 0, .48, .13, '#889aaa');
    const ring = glow(root, 0, 1.7, 0, .77, hue); ring.rotation.x = Math.PI / 2;
    box(root, 0, 1.1, .74, .54, .35, .1, hue, true);
  } else if (kind === 'orbital-guardian') {
    box(root, 0, 1.05, 0, .95, 1.6, 1.15, '#5c5575');
    box(root, 0, 1.55, 0, 3.15, .06, .13, '#79869c');
    for (const edge of [-1, 1]) {
      box(root, edge * 1.17, 1.55, 0, .88, .09, .85, '#273774');
      for (const line of [-.25, 0, .25]) box(root, edge * 1.17, 1.61, line, .84, .015, .023, hue, true);
    }
    glow(root, 0, 2.18, 0, .48, hue);
  } else if (kind === 'quantum-escape') {
    box(root, 0, .97, 0, 1.28, 1.95, .72, '#353b57');
    box(root, 0, 1.58, .38, .85, .16, .035, hue, true);
    [0, 1, 2].forEach(i => box(root, (i - 1) * .24, 1.25, .38, .1, .11, .04, hue, true));
  } else if (kind === 'zero-trust') {
    box(root, -.7, 1.1, 0, .18, 2.2, .45, metal);
    box(root, .7, 1.1, 0, .18, 2.2, .45, metal);
    box(root, 0, 2.2, 0, 1.56, .12, .45, hue, true);
    box(root, 0, .82, 0, 1.05, .08, .28, hue, true);
  } else {
    box(root, 0, .72, 0, 2.1, .16, .94, metal);
    for (const side of [-1, 1]) box(root, 0.91 * side, .34, 0, .14, .68, .75, '#414d67');
    const screens = kind === 'cyber-defense' ? [-.68, 0, .68] : [0];
    for (const side of screens) {
      box(root, side, 1.21, -.05, .62, .48, .11, '#0b1027');
      box(root, side, 1.21, .012, .51, .35, .013, hue, true);
      for (let line = 0; line < 3; line++) box(root, side, 1.11 + .09 * line, .024, .35 - line * .05, .023, .013, '#142237');
    }
    if (kind === 'human-firewall') box(root, .65, .84, .18, .4, .025, .29, '#e7e2c5');
  }
}
function setup(canvas: HTMLCanvasElement, color: string, quality: Quality) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: quality === 'balanced', powerPreference: quality === 'performance' ? 'low-power' : 'default' });
  const scene = new T.Scene();
  scene.background = colorOf('#080f20');
  scene.fog = new T.FogExp2('#080f20', .012);
  scene.add(new T.HemisphereLight('#cbdafa', '#33213e', 2.1));
  const sun = new T.DirectionalLight(color, 2.2); sun.position.set(12, 24, 5); scene.add(sun);
  const camera = new T.PerspectiveCamera(58, 1, .15, 200);
  const resize = () => {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    renderer.setPixelRatio(quality === 'balanced' ? Math.min(1.5, devicePixelRatio) : 1);
    renderer.setSize(width, height, false);
    camera.aspect = width / height; camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  };
  const observer = new ResizeObserver(resize); observer.observe(canvas);
  const dispose = () => {
    observer.disconnect(); renderer.setAnimationLoop(null);
    scene.traverse(object => {
      if (object instanceof T.Mesh || object instanceof T.Line || object instanceof T.Points) {
        object.geometry.dispose();
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach(material => material.dispose());
      }
    });
    renderer.dispose();
  };
  return {renderer, scene, camera, dispose};
}
export function stationPoints(count: number) {
  const columns = count > 6 ? 3 : 2;
  return Array.from({length: count}, (_, index) => new T.Vector2(
    (index % columns - (columns - 1) / 2) * 6,
    -Math.floor(index / columns) * 6,
  ));
}
export function createMissionScene(canvas: HTMLCanvasElement, kind: MissionId, color: string, count: number, quality: Quality,
  input: WorldInput, onSelect: (index: number) => void, onNearby: (index: number) => void): SceneHandle {
  const { renderer, scene, camera, dispose } = setup(canvas, color, quality);
  const stations = stationPoints(count);
  const back = stations[stations.length - 1].y - 4;
  box(scene, 0, -.19, (back + 6) / 2, 21, .38, 6 - back, kind === 'human-firewall' ? '#343c44' : floor);
  const grid = new T.GridHelper(32, 32, '#3b5b73', '#1d2f48'); grid.position.y = .017; grid.position.z = back / 2; scene.add(grid);
  for (const side of [-1, 1]) {
    box(scene, side * 9.8, .45, (back + 6) / 2, .18, .9, 6 - back, '#22344c');
    box(scene, side * 9.8, .94, (back + 6) / 2, .1, .07, 6 - back, color, true);
    if (kind !== 'orbital-guardian') for (let z = 4; z > back; z -= 6) {
      box(scene, side * 9.5, 2, z, .42, 4, .42, '#526078');
      box(scene, side * 9.23, 2, z, .065, 2.7, .05, color, true);
    }
  }
  if (kind === 'orbital-guardian') {
    place(scene, mesh(new T.SphereGeometry(7, 24, 16), '#32578e'), 15, 3, -23);
    const stars = new Float32Array(420 * 3);
    for (let i = 0; i < stars.length; i++) stars[i] = 125 * (Math.sin(i * 389.41) - Math.cos(i * 18.311)) / 2;
    const geometry = new T.BufferGeometry(); geometry.setAttribute('position', new T.BufferAttribute(stars, 3));
    scene.add(new T.Points(geometry, new T.PointsMaterial({color:'#c2dafc', size:.16, fog:false})));
  }
  const fixtures = stations.map((point, index) => {
    const root = new T.Group(); root.position.set(point.x, 0, point.y); scene.add(root);
    box(root, 0, .025, 0, 3.45, .05, 2.6, '#34465c');
    cockpit(root, kind, color);
    const ring = glow(root, 0, 2.7, 0, .24, color);
    root.traverse(object => { object.userData.station = index; });
    return {root, ring};
  });
  const avatar = new T.Group(); scene.add(avatar);
  cylinder(avatar, 0, .42, 0, .24, .68, '#e4f2ff');
  place(avatar, mesh(new T.SphereGeometry(.18, 12, 8), color, true), 0, .87, 0);
  avatar.position.set(0, 0, 5);
  let yaw = 0, previous = 0, nearby = -1, pausedDrawn = false;
  const ray = new T.Raycaster();
  const target = new T.Vector3();
  const cameraPosition = new T.Vector3();
  const render = (time: number) => {
    const dt = Math.min(.05, (time - (previous || time)) / 1000); previous = time;
    if (input.paused && pausedDrawn) return;
    pausedDrawn = input.paused;
    if (!input.paused) {
      const horizontal = Number(input.keys.has('right')) - Number(input.keys.has('left'));
      const vertical = Number(input.keys.has('back')) - Number(input.keys.has('forward'));
      const length = Math.max(1, Math.hypot(horizontal, vertical));
      const step = dt * 5.9 / length;
      const nextX = T.MathUtils.clamp(avatar.position.x + step * (horizontal * Math.cos(yaw) + vertical * Math.sin(yaw)), -8.9, 8.9);
      const nextZ = T.MathUtils.clamp(avatar.position.z + step * (vertical * Math.cos(yaw) - horizontal * Math.sin(yaw)), back + .45, 5.7);
      if (stations.every(p => Math.hypot(nextX - p.x, avatar.position.z - p.y) > 1.12)) avatar.position.x = nextX;
      if (stations.every(p => Math.hypot(avatar.position.x - p.x, nextZ - p.y) > 1.12)) avatar.position.z = nextZ;
      if (horizontal || vertical) avatar.rotation.y = Math.atan2(horizontal, vertical) + yaw;
      const index = stations.findIndex(p => Math.hypot(avatar.position.x - p.x, avatar.position.z - p.y) < 3.05);
      if (index !== nearby) { nearby = index; onNearby(index); }
    }
    fixtures.forEach(({ring}, i) => {
      ring.scale.setScalar(i === input.active ? 1.45 : .7);
      if (!input.reduced && !input.paused) ring.rotation.y = time * .0018 + i;
    });
    target.set(avatar.position.x, .85, avatar.position.z - .7);
    cameraPosition.set(avatar.position.x + 6.4 * Math.sin(yaw), 5.35, avatar.position.z + 6.4 * Math.cos(yaw));
    camera.position.copy(cameraPosition); camera.lookAt(target); renderer.render(scene, camera);
  };
  renderer.setAnimationLoop(render);
  return { dispose, look: delta => { yaw += delta; }, select: (x, y) => {
    ray.setFromCamera(new T.Vector2(x, y), camera);
    const hit = ray.intersectObjects(fixtures.map(({root}) => root), true)[0];
    if (hit && hit.object.userData.station === nearby) onSelect(nearby);
  } };
}

export type RaceSnapshot = { speed: number; elapsed: number; checkpoints: number; integrity: number; distance: number };
export type RaceState = RaceSnapshot & { lane: number; hazard: number; ended: boolean };
const gates = [34, 70, 108, 146, 188, 226];
const obstacles = [ {at:25,lane:0}, {at:59,lane:2}, {at:93,lane:-2}, {at:131,lane:0}, {at:172,lane:1.8}, {at:209,lane:-1.7} ];
export const startRace = (): RaceState => ({speed:0, elapsed:0, checkpoints:0, integrity:100, distance:0, lane:0, hazard:0, ended:false});
export function stepRace(state: RaceState, keys: Set<Move>, dt: number) {
  if (state.ended) return;
  state.elapsed += dt;
  const max = 12 + state.checkpoints * 1.8;
  const acceleration = keys.has('back') ? -30 : keys.has('forward') ? 13 : -4.5;
  state.speed = T.MathUtils.clamp(state.speed + acceleration * dt, 0, max);
  const turn = Number(keys.has('right')) - Number(keys.has('left'));
  if (state.speed > .2) state.lane += dt * turn * 5.2;
  if (Math.abs(state.lane) > 3.2) {
    state.lane = Math.sign(state.lane) * 3.2;
    state.integrity = Math.max(0, state.integrity - dt * 18);
    state.speed *= 1 - dt * 2.5;
  }
  state.distance += dt * state.speed;
  while (state.hazard < obstacles.length && obstacles[state.hazard].at <= state.distance) {
    if (Math.abs(obstacles[state.hazard].lane - state.lane) < 1.15) {
      state.integrity = Math.max(0, state.integrity - 23); state.speed *= .45;
    }
    state.hazard++;
  }
  if (state.checkpoints < gates.length && state.distance >= gates[state.checkpoints]) state.checkpoints++;
  state.ended = state.integrity <= 0 || state.checkpoints >= gates.length || state.elapsed >= 105;
}
export function createRaceScene(canvas: HTMLCanvasElement, quality: Quality, input: WorldInput, state: RaceState,
  onUpdate: (snapshot: RaceSnapshot) => void, onComplete: (snapshot: RaceSnapshot) => void): SceneHandle {
  const {renderer, scene, camera, dispose} = setup(canvas, '#ff8ad5', quality);
  const bend = (distance: number) => 5.4 * Math.sin(distance * .038) + 2.7 * Math.sin(distance * .08);
  const road = new T.Group(); scene.add(road);
  for (let distance = -8; distance < 240; distance += 2) {
    const x = bend(distance), next = bend(distance + 2);
    const piece = new T.Group(); piece.position.set((x + next) / 2, 0, -distance - 1);
    piece.rotation.y = -Math.atan2(next - x, 2); road.add(piece);
    box(piece, 0, -.09, 0, 7.25, .18, 2.16, distance % 4 ? '#232443' : '#27284b');
    for (const edge of [-3.6, 3.6]) box(piece, edge, .18, 0, .12, .35, 2.15, edge < 0 ? '#47dbe7' : '#f268bd', true);
    if (distance % 8 === 0) box(piece, 0, .014, 0, .08, .025, 1.32, '#a1aecc', true);
    if (distance % 6 === 0) for (const side of [-1, 1]) {
      const h = 2 + Math.abs(10 * Math.sin(distance * .31 + side));
      box(scene, x + side * (7 + h * .4), h / 2 - 1, -distance, 2.4, h, 3, '#171d39');
      box(scene, x + side * (7 + h * .4), h - 1, -distance, 2.24, .13, 2.85, side < 0 ? '#386c94' : '#632956', true);
    }
  }
  const checkpointMeshes = gates.map(distance => {
    const root = new T.Group(); root.position.set(bend(distance), 0, -distance); scene.add(root);
    for (const side of [-1, 1]) box(root, side * 3.5, 1.75, 0, .15, 3.5, .24, '#5dffc2', true);
    box(root, 0, 3.5, 0, 7, .15, .22, '#5dffc2', true);
    return root;
  });
  for (const obstacle of obstacles) {
    box(scene, bend(obstacle.at) + obstacle.lane, .33, -obstacle.at, 1.18, .66, .52, '#f99146', true);
  }
  const car = new T.Group(); scene.add(car);
  box(car, 0, .32, 0, 1.15, .42, 1.8, '#f376c1');
  box(car, 0, .62, -.14, .78, .23, .65, '#4d6495');
  for (const x of [-.45, .45]) {
    box(car, x, .37, .92, .25, .12, .08, '#f82e70', true);
    box(car, x, .31, -.91, .25, .1, .08, '#a1fdff', true);
  }
  let previous = 0, lastUpdate = 0, finished = false, pausedDrawn = false;
  const target = new T.Vector3();
  renderer.setAnimationLoop(time => {
    const dt = Math.min(.05, (time - (previous || time)) / 1000); previous = time;
    if (input.paused && pausedDrawn) return;
    pausedDrawn = input.paused;
    if (!input.paused) stepRace(state, input.keys, dt);
    const {distance, lane} = state;
    car.position.set(bend(distance) + lane, 0, -distance);
    car.rotation.y = -Math.atan2(bend(distance + 1) - bend(distance), 1);
    camera.position.set(bend(distance - 5) + lane * .7, 3.1, 6 - distance);
    target.set(bend(distance + 7), .8, -distance - 7); camera.lookAt(target);
    checkpointMeshes.forEach((item,i) => { item.visible = i >= state.checkpoints; });
    renderer.render(scene, camera);
    if (time - lastUpdate > 160) { lastUpdate = time; onUpdate({...state}); }
    if (state.ended && !finished) { finished = true; onComplete({...state}); }
  });
  return {dispose, look: () => undefined, select: () => undefined};
}
