import type { Campaign, StageRecord } from "../odyssey";
import * as T from "three";
import type { ArcadeGame, ArcadeId } from "./catalogue";

export type MatchRules =
  "standard" | "clock" | "points" | "cup" | "60" | "120" | "180";
export type Direction = "up" | "down" | "left" | "right";
export type Key = Direction | "action" | "special";
export type Input = {
  held: Set<Key>;
  pressed: Set<Key>;
  released: Set<Key>;
  pointer: { x: number; y: number } | null;
  clicked: boolean;
};
export type Frame = {
  instruction: string;
  stats: [string, string | number][];
  progress: number;
};
export type RoundEnd = {
  won: boolean;
  score: number;
  detail: string;
  stageRecord?: StageRecord;
};
export type Game = {
  update(dt: number, input: Input): void;
  undo?(): void;
  frame(): Frame;
};
type Sfx = "hit" | "collect" | "win" | "miss";
export type Setup = (
  world: World,
  game: ArcadeGame,
  difficulty: number,
  campaign?: Campaign,
) => Game;
export const clamp = (n: number, low: number, high: number) =>
  Math.min(high, Math.max(low, n));
export const approach = (n: number, target: number, rate: number) =>
  n + clamp(target - n, -rate, rate);
export const smooth = (dt: number, rate = 7) => 1 - Math.exp(-dt * rate);
export const axis = (input: Input, pos: Key, neg: Key) =>
  Number(input.held.has(pos)) - Number(input.held.has(neg));
export const distance = (a: T.Vector3, b: T.Vector3) =>
  Math.hypot(a.x - b.x, a.z - b.z);
export const random = (seed: number) => {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
};

export class World {
  readonly scene = new T.Scene();
  readonly camera = new T.PerspectiveCamera(48, 1, 0.12, 700);
  readonly views = [this.camera];
  local = false;
  steeringAssist = false;
  timeTrial = false;
  matchRules: MatchRules = "standard";
  get footballSeconds() {
    return ["60", "120", "180"].includes(this.matchRules)
      ? Number(this.matchRules)
      : 0;
  }
  resumeSky = false;
  second: Input = {
    held: new Set(),
    pressed: new Set(),
    released: new Set(),
    clicked: false,
    pointer: null,
  };
  private materials = new Map<string, T.MeshStandardMaterial>();
  private geometries = new Map<string, T.BufferGeometry>();
  private ray = new T.Raycaster();
  private screen = new T.Vector2();
  private plane = new T.Plane(new T.Vector3(0, 1, 0));
  private target = new T.Vector3();
  private look = new T.Vector3();
  private cameraReady = false;
  private textures = new Set<T.Texture>();
  readonly reducedMotion =
    typeof matchMedia === "function" &&
    matchMedia("(prefers-reduced-motion: reduce)").matches;
  constructor(
    readonly end: (result: RoundEnd) => void,
    readonly sound: (sound: Sfx) => void,
    readonly visit: (id: ArcadeId) => void = () => undefined,
  ) {}

  light(
    sky: string,
    floor: string,
    ambient: string,
    fog = 0.015,
    daylight = 3.1,
  ) {
    this.scene.background = new T.Color(sky);
    this.scene.fog = new T.FogExp2(sky, fog);
    const fill = new T.HemisphereLight(ambient, floor, 2);
    const sun = new T.DirectionalLight("#fff6e6", daylight);
    sun.position.set(-22, 38, 20);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, {
      left: -42,
      right: 42,
      top: 42,
      bottom: -42,
      near: 0.1,
      far: 118,
    });
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.04;
    this.scene.add(fill, sun);
  }

  backdrop(name: "corniche" | "cloudbank" | "stardust") {
    if (typeof document === "undefined") return;
    const texture = new T.TextureLoader().load(
      "/art/arcade/playverse/" + name + ".webp",
      (map) => {
        if (this.textures.has(map)) {
          map.colorSpace = T.SRGBColorSpace;
          this.scene.background = map;
        }
      },
    );
    this.textures.add(texture);
  }

  material(color: string, glow = 0) {
    const key = color + ":" + glow;
    if (!this.materials.has(key))
      this.materials.set(
        key,
        new T.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: glow,
          roughness: glow ? 0.34 : 0.7,
          metalness: glow ? 0.22 : 0.05,
        }),
      );
    return this.materials.get(key)!;
  }

  mesh(
    shape: string,
    geometry: () => T.BufferGeometry,
    color: string,
    glow = 0,
    parent: T.Object3D = this.scene,
  ) {
    if (!this.geometries.has(shape)) this.geometries.set(shape, geometry());
    const mesh = new T.Mesh(
      this.geometries.get(shape)!,
      this.material(color, glow),
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  box(
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    color: string,
    glow = 0,
    parent?: T.Object3D,
  ) {
    const mesh = this.mesh(
      "box",
      () => new T.BoxGeometry(),
      color,
      glow,
      parent,
    );
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    return mesh;
  }

  ball(
    x: number,
    y: number,
    z: number,
    r: number,
    color: string,
    glow = 0,
    parent?: T.Object3D,
  ) {
    const mesh = this.mesh(
      "sphere",
      () => new T.SphereGeometry(1, 20, 14),
      color,
      glow,
      parent,
    );
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(r);
    return mesh;
  }

  cylinder(
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    color: string,
    glow = 0,
    parent?: T.Object3D,
  ) {
    const mesh = this.mesh(
      "cylinder",
      () => new T.CylinderGeometry(1, 1, 1, 18),
      color,
      glow,
      parent,
    );
    mesh.position.set(x, y, z);
    mesh.scale.set(r, h, r);
    return mesh;
  }

  gem(
    x: number,
    y: number,
    z: number,
    r: number,
    color: string,
    parent?: T.Object3D,
  ) {
    const mesh = this.mesh(
      "gem",
      () => new T.OctahedronGeometry(1),
      color,
      0.4,
      parent,
    );
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(r);
    return mesh;
  }

  ring(
    x: number,
    y: number,
    z: number,
    r: number,
    color: string,
    parent?: T.Object3D,
  ) {
    const mesh = this.mesh(
      "ring",
      () => new T.TorusGeometry(1, 0.036, 8, 48),
      color,
      0.6,
      parent,
    );
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(r);
    return mesh;
  }

  line(
    from: T.Vector3,
    to: T.Vector3,
    radius: number,
    color: string,
    glow = 0,
    parent?: T.Object3D,
  ) {
    const shape = this.cylinder(
      0,
      0,
      0,
      radius,
      from.distanceTo(to),
      color,
      glow,
      parent,
    );
    shape.position.copy(from).lerp(to, 0.5);
    shape.quaternion.setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      to.clone().sub(from).normalize(),
    );
    return shape;
  }

  group(x = 0, y = 0, z = 0, parent = this.scene as T.Object3D) {
    const group = new T.Group();
    group.position.set(x, y, z);
    parent.add(group);
    return group;
  }

  view(eye: T.Vector3, at: T.Vector3, dt = 1, rate = 7) {
    const factor = this.cameraReady ? smooth(dt, rate) : 1;
    this.camera.position.lerp(eye, factor);
    this.look.lerp(at, factor);
    this.camera.lookAt(this.look);
    this.cameraReady = true;
  }

  aim(input: Input, height = 0) {
    if (!input.pointer) return null;
    this.plane.constant = -height;
    this.ray.setFromCamera(
      this.screen.set(input.pointer.x, input.pointer.y),
      this.camera,
    );
    return (
      this.ray.ray.intersectPlane(this.plane, this.target)?.clone() ?? null
    );
  }

  stars(count: number, radius: number, seed: number, color = "#bde1ff") {
    const rng = random(seed);
    const data = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      data[i * 3] = (rng() - 0.5) * radius;
      data[i * 3 + 1] = 13 + rng() * radius * 0.34;
      data[i * 3 + 2] = (rng() - 0.5) * radius;
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.BufferAttribute(data, 3));
    this.scene.add(
      new T.Points(
        geometry,
        new T.PointsMaterial({
          color,
          size: 0.17,
          sizeAttenuation: true,
          fog: false,
        }),
      ),
    );
  }

  illustrated(
    width: number,
    height: number,
    paint: (ctx: CanvasRenderingContext2D) => void,
  ) {
    const panel = document.createElement("canvas");
    panel.width = width;
    panel.height = height;
    paint(panel.getContext("2d")!);
    const texture = new T.CanvasTexture(panel);
    texture.colorSpace = T.SRGBColorSpace;
    this.textures.add(texture);
    return texture;
  }

  dispose() {
    const assets = new Set<T.Material | T.BufferGeometry>();
    this.scene.traverse((object) => {
      if (
        object instanceof T.Mesh ||
        object instanceof T.Points ||
        object instanceof T.Line
      ) {
        assets.add(object.geometry);
        for (const material of Array.isArray(object.material)
          ? object.material
          : [object.material])
          assets.add(material);
      }
      if (object instanceof T.Light && "shadow" in object)
        (object as T.DirectionalLight).shadow.dispose();
    });
    this.geometries.forEach((asset) => assets.add(asset));
    this.materials.forEach((asset) => assets.add(asset));
    assets.forEach((asset) => asset.dispose());
    this.textures.forEach((texture) => texture.dispose());
    this.scene.clear();
  }
}
export const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);

export function figure(
  world: World,
  x: number,
  z: number,
  suit: string,
  darker = "#172046",
) {
  const actor = world.group(x, 0, z);
  world.cylinder(0, 0.78, 0, 0.27, 0.75, suit, 0, actor);
  world.ball(0, 1.38, 0, 0.25, "#ffc595", 0, actor);
  world.ball(0, 1.5, -0.034, 0.247, darker, 0, actor).scale.y = 0.65;
  world.cylinder(0, 0.56, 0, 0.274, 0.077, darker, 0, actor);
  world.box(0, 0.91, -0.259, 0.12, 0.18, 0.02, "#fff6d9", 0.2, actor);
  world.box(0, 1.06, -0.26, 0.25, 0.042, 0.022, "#fff6d9", 0.1, actor);
  world.box(0, 1.43, 0.16, 0.38, 0.16, 0.17, darker, 0.2, actor);
  const legs = [-1, 1].map((side) => world.group(side * 0.14, 0.53, 0, actor));
  legs.forEach((leg) => {
    world.box(0, -0.19, 0, 0.17, 0.4, 0.18, darker, 0, leg);
    world.box(0, -0.4, 0.07, 0.2, 0.12, 0.3, suit, 0, leg);
  });
  const arms = [-1, 1].map((side) => world.group(side * 0.32, 1, 0, actor));
  arms.forEach((arm) => {
    world.box(0, -0.11, 0, 0.155, 0.25, 0.18, suit, 0, arm);
    world.box(
      0,
      -0.315,
      0.045,
      0.125,
      0.21,
      0.135,
      "#f4b784",
      0,
      arm,
    ).rotation.x = -0.36;
    world.ball(0, -0.416, 0.095, 0.083, "#f4b784", 0, arm);
  });
  return {
    actor,
    animate(time: number, speed: number) {
      const swing = Math.sin(time * 12) * clamp(speed / 4, 0, 1) * 0.78;
      legs[0].rotation.x = swing;
      legs[1].rotation.x = -swing;
      arms[0].rotation.x = -swing;
      arms[1].rotation.x = swing;
    },
  };
}

export function tree(
  world: World,
  x: number,
  z: number,
  y: number,
  size: number,
  color: string,
) {
  world.cylinder(x, y + size * 0.6, z, size * 0.12, size * 1.2, "#544143");
  const crown = world.mesh("crown", () => new T.ConeGeometry(1, 1, 7), color);
  crown.scale.set(size, size * 2.4, size);
  crown.position.set(x, y + size * 1.6, z);
  crown.rotation.y = x + z;
}
