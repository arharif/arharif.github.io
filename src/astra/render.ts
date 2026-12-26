import * as T from "three";
import type { Model } from "./Scene";
// Event-driven rendering keeps static diagrams idle and the DOM hit targets aligned.
export function mount(host: HTMLElement, fail: (message: string) => void) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    powerPreference: "low-power",
  });
  if (!context) throw Error();
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true });
  host.append(canvas);
  const camera = new T.OrthographicCamera(-10, 10, 6, -6, 0.1, 100),
    scene = new T.Scene();
  const key = new T.DirectionalLight(0xfff4df, 3);
  key.position.set(-4, 12, 7);
  scene.add(key, new T.HemisphereLight(0xbdefff, 0x5b498a, 2));
  const shapes = [
    new T.BoxGeometry(),
    new T.CylinderGeometry(0.5, 0.5, 1, 16),
    new T.IcosahedronGeometry(0.6, 1),
    new T.ConeGeometry(0.7, 1, 4),
    new T.TorusGeometry(0.65, 0.045, 6, 32),
  ];
  const materials = new Map<string, T.MeshStandardMaterial>(),
    group = new T.Group();
  scene.add(group);
  function block(
    parent: T.Object3D,
    index: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    lit = false,
  ) {
    const id = color + lit;
    if (!materials.has(id))
      materials.set(
        id,
        new T.MeshStandardMaterial({
          color,
          roughness: 0.54,
          metalness: 0.32,
          emissive: lit ? color : "#000000",
          emissiveIntensity: 0.65,
        }),
      );
    const obj = new T.Mesh(shapes[index], materials.get(id));
    obj.position.set(x, y, z);
    obj.scale.set(w, h, d);
    parent.add(obj);
    return obj;
  }
  let current: Model | undefined;
  function draw(model: Model) {
    current = model;
    if (document.hidden || !host.clientWidth || !host.clientHeight) return;
    const { angle, zoom, pins, world, low } = model;
    renderer.setPixelRatio(low ? 1 : Math.min(devicePixelRatio, 1.6));
    renderer.setSize(host.clientWidth, host.clientHeight, false);
    const ratio = host.clientWidth / host.clientHeight;
    camera.left = -6 * ratio;
    camera.right = 6 * ratio;
    camera.position.set(0, 18, 18);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    group.clear();
    const colors = ["#4ee5ff", "#ffc779", "#a4a5ff", "#a973ff", "#6cefa9"];
    pins.forEach((p, i) => {
      const a = new T.Group(),
        region = world === 5 ? i : world;
      const tone = p.lit ? "#5dffc9" : colors[region] || "#76c7ff",
        wall = "#21577a",
        night = "#18354e";
      a.position.set(
        (p.x - 50) * 0.12 * ratio,
        0,
        (p.y - 50) * 0.12 * Math.SQRT2,
      );
      a.rotation.y = angle + 0.55;
      a.scale.setScalar(Math.min(1.05, ratio * 0.85) * zoom);
      group.add(a);
      block(a, 1, 0, 0.05, 0, 2.35, 0.25, 2.35, night);
      block(a, 4, 0, 0.2, 0, 1.65, 1.65, 1.65, tone, true).rotation.x =
        Math.PI / 2;
      if (p.kind === "player" || p.kind === "npc") {
        block(a, 2, 0, 1.7, 0, 0.69, 0.74, 0.69, "#e0a687");
        block(
          a,
          1,
          0,
          1.05,
          0,
          0.75,
          0.87,
          0.61,
          p.kind === "npc" ? "#ffaf55" : "#00bbbd",
        );
        for (const side of [-1, 1]) {
          block(a, 0, 0.21 * side, 0.46, 0, 0.26, 0.55, 0.29, wall);
          block(a, 0, 0.47 * side, 1, 0, 0.18, 0.69, 0.25, tone);
        }
      } else if (region === 0) {
        for (let j = 0; j < (low ? 3 : 6); j++) {
          const h = 0.85 + ((i + j * 5) % 7) * 0.32,
            x = ((j % 3) - 1) * 0.52,
            z = j < 3 ? -0.39 : 0.28;
          block(a, 0, x, h / 2 + 0.18, z, 0.46, h, 0.55, wall);
          for (let l = 0.45; l < h; l += 0.5)
            block(a, 0, x, l, z + 0.29, 0.34, 0.06, 0.02, tone, true);
        }
      } else if (region === 1 || region === 4) {
        for (let j = 0; j < 4; j++)
          block(
            a,
            0,
            0,
            0.32 + j * 0.34,
            0,
            1.9 - j * 0.31,
            0.34,
            1.9 - j * 0.31,
            region === 1 ? "#b57042" : "#9a9258",
          );
        for (let x of [-0.52, 0, 0.52])
          block(a, 1, x, 1.65, 0, 0.18, 1, 0.2, tone);
        block(a, 3, 0, 2.38, 0, 1.4, 0.74, 1.35, tone);
      } else if (region === 2 || region === 3 || region === -2) {
        block(a, 1, 0, 0.67, 0, 1.2, 0.93, 1.2, wall);
        block(a, 2, 0, 1.6, 0, 1.1, 1.1, 1.1, tone, true);
        for (const t of [-0.7, 0.7])
          block(a, 4, 0, 1.6, 0, 1.55, 1.55, 1.55, tone, true).rotation.x = t;
      } else {
        block(
          a,
          p.kind === "Data Store" ? 1 : 0,
          0,
          0.86,
          0,
          1.3,
          1.19,
          1.3,
          wall,
        );
        block(a, 0, 0, 1.5, 0, 1.22, 0.08, 1.22, tone, true);
        for (let j = 0; j < 3; j++)
          block(a, 0, 0, 0.65 + j * 0.24, 0.67, 0.84, 0.075, 0.04, tone, true);
      }
    });
    renderer.render(scene, camera);
  }
  function resize() {
    if (current)
      try {
        draw(current);
      } catch {
        fail("Resize failed.");
      }
  }
  function loss(e: Event) {
    e.preventDefault();
    fail("Graphics context lost.");
  }
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  document.addEventListener("visibilitychange", resize);
  canvas.addEventListener("webglcontextlost", loss);
  return {
    draw,
    dispose() {
      observer.disconnect();
      document.removeEventListener("visibilitychange", resize);
      canvas.removeEventListener("webglcontextlost", loss);
      group.clear();
      materials.forEach((m) => m.dispose());
      shapes.forEach((g) => g.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
