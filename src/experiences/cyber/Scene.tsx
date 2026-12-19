import { useLayoutEffect, useRef } from "react";
import * as T from "three";
import { workshop } from "../../academic/hybrid/models";
import type { Cell } from "./engine";
type Props = {
  game: number;
  cells: Cell[];
  links: number[][];
  pick: (i: number) => void;
  fail: () => void;
  low: boolean;
  paused: boolean;
  last: number;
};
export default function Scene(p: Props) {
  const host = useRef<HTMLDivElement>(null),
    current = useRef(p),
    refresh = useRef<() => void>();
  current.current = p;
  useLayoutEffect(() => {
    const el = host.current!,
      g = p.game,
      map = g < 0,
      canvas = document.createElement("canvas");
    let renderer: T.WebGLRenderer;
    try {
      const context = canvas.getContext("webgl2", {
        alpha: true,
        antialias: !p.low,
      });
      if (!context) throw Error();
      renderer = new T.WebGLRenderer({ canvas, context, alpha: true });
    } catch {
      p.fail();
      return;
    }
    const kit = workshop(),
      scene = new T.Scene(),
      cam = new T.OrthographicCamera(-6, 6, 4, -4, 0.1, 120);
    cam.position.set(0, 24, 32);
    cam.lookAt(0, 0, 0);
    const sky = new T.HemisphereLight(0xb8caff, 0x8046cc, 2.2),
      sun = new T.DirectionalLight(0xffebdf, 3),
      rim = new T.DirectionalLight(0x60ceff, 4);
    sun.position.set(-6, 10, 5);
    rim.position.set(4, 6, -8);
    scene.add(sky, sun, rim);
    const box = new T.BoxGeometry(),
      cyl = new T.CylinderGeometry(1, 1, 1, 12),
      prism = new T.OctahedronGeometry(),
      ring = new T.TorusGeometry(1, 0.043, 6, 40),
      sphere = new T.SphereGeometry(1, 12, 8);
    const mats = new Map<number, T.Material>(),
      mint = 0x54ffda,
      ice = 0x7cdcff,
      purple = 0xb390ff,
      night = 0x211c4b,
      gold = 0xffbf62;
    function add(
      parent: T.Object3D,
      geo: T.BufferGeometry,
      color: number,
      x: number,
      y: number,
      z: number,
      w: number,
      h = w,
      d = w,
      bright = false,
    ) {
      const key = bright ? -color : color;
      if (!mats.has(key))
        mats.set(
          key,
          bright
            ? new T.MeshBasicMaterial({ color })
            : new T.MeshStandardMaterial({
                color,
                metalness: 0.33,
                roughness: 0.36,
              }),
        );
      const m = new T.Mesh(geo, mats.get(key));
      m.position.set(x, y, z);
      m.scale.set(w, h, d);
      parent.add(m);
      return m;
    }
    const stars = new T.BufferGeometry();
    stars.setAttribute(
      "position",
      new T.Float32BufferAttribute(
        Array.from({ length: 1200 }, (_, i) =>
          i % 3 === 1 ? -2 : Math.sin(i * 735.18) * 11,
        ),
        3,
      ),
    );
    const dust = new T.PointsMaterial({ color: 0xe4d6ff, size: 0.024 });
    scene.add(new T.Points(stars, dust));
    const zones: T.Group[] = [],
      lights: T.Mesh[] = [],
      spin: T.Object3D[] = [],
      ports: T.Mesh[][] = [];
    const coords = [
      [-3.98, -1.8],
      [-0.48, -3.85],
      [4, -1.97],
      [2.86, 3.4],
      [-3.54, 3.48],
    ];
    const count = p.cells.length;
    function halo(a: T.Object3D, r: number, y: number, color: number) {
      const b = add(a, ring, color, 0, y, 0, r, r, r, true);
      b.rotation.x = Math.PI / 2;
      return b;
    }
    function island(a: T.Object3D, r: number, c: number) {
      add(a, cyl, night, 0, -0.19, 0, r, 0.35, r);
      halo(a, r, -0.09, c);
      for (let j = 0; j < 9; j++) {
        const t = j * 2.4;
        add(
          a,
          prism,
          j % 2 ? 0x322264 : 0x504082,
          Math.cos(t) * r * 0.55,
          -0.27,
          Math.sin(t) * r * 0.55,
          0.38 * r,
          (0.4 + (j % 3) * 0.23) * r,
          0.4 * r,
        );
      }
    }
    if (map) {
      const hub = new T.Group();
      scene.add(hub);
      hub.position.z = 0.35;
      island(hub, 0.83, mint);
      add(hub, prism, 0x62cfff, 0, 0.47, 0, 0.45, 0.74, 0.45);
      halo(hub, 0.67, 0.32, mint);
      spin.push(hub);
    } else {
      for (let j = 0; j < 30; j++) {
        const a = new T.Group();
        scene.add(a);
        a.position.set(
          (j % 2 ? 1 : -1) * (5.6 + Math.sin(j) * 0.63),
          -0.85,
          (j % 15) - 7,
        );
        const h = 0.5 + ((j * 13) % 7) * 0.28;
        add(a, box, night, 0, h / 2, 0, 0.68, h, 0.77);
        add(a, box, j % 2 ? ice : purple, 0, h, 0, 0.69, 0.05, 0.78, true);
        if (!p.low)
          for (let k = 1; k < h * 4; k++)
            add(
              a,
              box,
              k % 3 ? 0x504695 : ice,
              0,
              k * 0.23,
              0.39,
              0.47,
              0.04,
              0.02,
              true,
            );
      }
    }
    for (let i = 0; i < count; i++) {
      const a = new T.Group();
      a.userData.id = i;
      scene.add(a);
      zones.push(a);
      const [x, z] = map
        ? coords[i]
        : [
            ((i % 3) - 1) * (g === 1 ? 3 : 3.3),
            (Math.floor(i / 3) - (count / 3 - 1) / 2) * (g === 1 ? 3.85 : 5.1),
          ];
      a.position.set(x, 0, z);
      if (map) {
        const c = [mint, gold, ice, purple, 0x94ff8c][i];
        island(a, 0.69, c);
        if (i === 2 || i === 3) {
          for (let j = 0; j < 3; j++) {
            const b = halo(a, 0.62 - j * 0.1, 0.45, c);
            b.rotation.y = j * 0.75;
          }
          add(a, prism, c, 0, 0.48, 0, 0.22, 0.57, 0.22);
        } else
          for (let j = -2; j <= 2; j++) {
            const h = 0.35 + (2 - Math.abs(j)) * 0.31;
            add(
              a,
              i === 1 ? cyl : box,
              i === 4 ? 0x6ebba2 : 0x9382cc,
              j * 0.21,
              h / 2,
              0,
              0.16,
              h,
              0.32,
            );
            add(a, box, c, j * 0.21, h, 0, 0.17, 0.05, 0.33, true);
          }
      } else if (g === 0 || g === 4) {
        island(a, 1.3, g === 4 ? gold : purple);
        const kind = (
          g === 0
            ? ["plant", "racks", "tower", "office", "clinic", "shop"]
            : ["clinic", "tank", "tower", "pump", "bank", "factory"]
        ) as Parameters<typeof kit.build>[0][];
        const { root } = kit.build(kind[i], i);
        a.add(root);
        root.rotation.y = -0.46;
        root.scale.setScalar(0.87);
      } else if (g === 1) {
        add(a, box, night, 0, -0.2, 0, 2.87, 0.42, 3.67);
        add(a, box, 0x524485, 0, 0.02, 0, 2.69, 0.09, 3.5);
        ports[i] = Array.from({ length: 4 }, (_, j) =>
          add(
            a,
            box,
            ice,
            [0, 0.75, 0, -0.75][j],
            0.16,
            [-0.96, 0, 0.96, 0][j],
            j % 2 ? 1.51 : 0.14,
            0.11,
            j % 2 ? 0.14 : 1.94,
            true,
          ),
        );
        add(a, cyl, night, 0, 0.16, 0, 0.56, 0.32, 0.56);
      } else {
        island(a, 1.36, g === 3 ? purple : ice);
        add(a, cyl, 0x525090, 0, 0.11, 0, 1.12, 0.2, 1.12);
        const core = new T.Group();
        a.add(core);
        spin.push(core);
        if (g === 2) {
          add(core, cyl, 0xbbd7ed, 0, 0.5, 0, 0.49, 0.6, 0.49);
          halo(core, 1.15, 0.61, ice);
          for (let j = 0; j < 6; j++) {
            const s = new T.Group();
            core.add(s);
            s.rotation.y = (j * Math.PI) / 3;
            add(s, box, 0x6383af, 0.83, 0.49, 0, 1.0, 0.17, 0.22);
            add(s, box, 0x4556ad, 1.27, 0.5, 0, 0.35, 0.14, 0.67);
            add(s, box, gold, 1.27, 0.6, 0, 0.24, 0.04, 0.47, true);
          }
        } else if (g === 3) {
          for (const j of [-1, 1])
            add(a, box, 0x715aa3, j * 0.83, 0.91, 0, 0.32, 1.85, 0.53);
          add(a, box, 0xb891ff, 0, 1.85, 0, 2, 0.18, 0.46);
          add(core, prism, purple, 0, 1, 0, 0.52, 0.78, 0.52);
        } else {
          const c = [ice, 0xff8966, gold, 0x8eff99, 0xffaafa, mint][i];
          for (let j = 0; j <= i; j++) {
            const t = (j * Math.PI * 2) / (i + 1);
            add(
              core,
              prism,
              c,
              Math.cos(t) * 0.48,
              0.84,
              Math.sin(t) * 0.48,
              0.22,
              0.54,
              0.22,
            );
          }
          halo(a, 0.84, 0.45, c);
        }
      }
      lights.push(
        halo(
          a,
          map ? 0.78 : g === 1 ? 0.49 : 1.26,
          g === 1 ? 0.36 : 0.23,
          mint,
        ),
      );
    }
    const edges = new T.Group();
    scene.add(edges);
    let lines: T.Line[] = [],
      beads: T.Mesh[] = [],
      previous = "",
      stamp = 0;
    function update() {
      const state = current.current;
      const pairs = map
        ? zones.map((_, i) => [i, -1])
        : g === 4
          ? [
              [0, 1],
              [1, 2],
              [3, 4],
              [4, 5],
              [1, 4],
            ]
          : state.links;
      if (previous !== JSON.stringify(pairs)) {
        previous = JSON.stringify(pairs);
        lines.forEach((l) => {
          l.geometry.dispose();
          (l.material as T.Material).dispose();
        });
        edges.clear();
        beads = [];
        lines = [];
        for (const [i, j] of pairs) {
          const from = zones[i].position.clone(),
            to = j < 0 ? new T.Vector3() : zones[j].position.clone();
          from.y = to.y = 0.08;
          const line = new T.Line(
            new T.BufferGeometry().setFromPoints([from, to]),
            new T.LineBasicMaterial({ color: mint }),
          );
          edges.add(line);
          lines.push(line);
          beads.push(
            add(edges, sphere, mint, 0, 0.1, 0, 0.089, 0.089, 0.089, true),
          );
        }
      }
      pairs.forEach(([i, j], k) => {
        let live = state.cells[i].on && (j < 0 || state.cells[j].on);
        beads[k].visible = live;
        (lines[k].material as T.LineBasicMaterial).color.set(
          live ? mint : 0x9585ec,
        );
      });
      state.cells.forEach(({ on, mask, detail }, i) => {
        const tint = on
          ? mint
          : detail === "fault"
            ? 0xff6c80
            : detail === "isolated"
              ? gold
              : purple;
        lights[i].material = material(tint);
        ports[i]?.forEach((port, j) => {
          port.visible = !!((mask ?? 0) & (1 << j));
          port.material = material(tint);
        });
        zones[i].scale.setScalar(map && on ? 1.25 : 1);
      });
      stamp = performance.now();
      draw(stamp);
    }
    function material(color: number) {
      if (!mats.has(-color))
        mats.set(-color, new T.MeshBasicMaterial({ color }));
      return mats.get(-color)!;
    }
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0,
      active = true,
      prev = 0,
      disposed = false;
    function draw(t: number) {
      cancelAnimationFrame(frame);
      if (disposed || !active || document.hidden) return;
      const animate = !motion.matches && !current.current.paused;
      if (animate) frame = requestAnimationFrame(draw);
      if (t !== stamp && t - prev < (p.low ? 82 : 34)) return;
      prev = t;
      spin.forEach((obj) => (obj.rotation.y = animate ? t * 0.00038 : 0));
      zones.forEach((a, i) => {
        a.position.y = animate
          ? map
            ? 0.08 * Math.sin(t * 0.002 + i)
            : i === current.current.last
              ? 0.28 * Math.max(0, 1 - (t - stamp) / 400)
              : 0
          : 0;
      });
      beads.forEach((b, k) => {
        const v = lines[k].geometry.getAttribute("position");
        b.position
          .set(v.getX(0), 0.27, v.getZ(0))
          .lerp(
            new T.Vector3(v.getX(1), 0.27, v.getZ(1)),
            animate ? (t / 1500 + k * 0.13) % 1 : 0.5,
          );
      });
      try {
        renderer.render(scene, cam);
      } catch {
        p.fail();
      }
    }
    function resize() {
      renderer.setPixelRatio(Math.min(devicePixelRatio, p.low ? 1 : 1.65));
      renderer.setSize(el.clientWidth, el.clientHeight, false);
      update();
    }
    function lost(e: Event) {
      e.preventDefault();
      p.fail();
    }
    function click(e: MouseEvent) {
      const r = canvas.getBoundingClientRect(),
        ray = new T.Raycaster();
      ray.setFromCamera(
        new T.Vector2(
          (2 * (e.clientX - r.left)) / r.width - 1,
          1 - (2 * (e.clientY - r.top)) / r.height,
        ),
        cam,
      );
      let o: T.Object3D | undefined = ray.intersectObjects(zones, true)[0]
        ?.object;
      while (o && o.userData.id === undefined) o = o.parent ?? undefined;
      if (o) current.current.pick(o.userData.id);
    }
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("click", click);
    el.append(canvas);
    const ro = new ResizeObserver(resize),
      io = new IntersectionObserver(([e]) => {
        active = e.isIntersecting;
        update();
      });
    ro.observe(el);
    io.observe(el);
    document.addEventListener("visibilitychange", update);
    motion.addEventListener("change", update);
    refresh.current = update;
    resize();
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", update);
      motion.removeEventListener("change", update);
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.remove();
      scene.traverse((o) => {
        if (o instanceof T.InstancedMesh) o.dispose();
        if (o instanceof T.Mesh || o instanceof T.Line) {
          o.geometry.dispose();
          o.material.dispose();
        }
      });
      kit.dispose();
      mats.forEach((m) => m.dispose());
      stars.dispose();
      dust.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    };
  }, [p.game, p.low]);
  useLayoutEffect(() => refresh.current?.());
  return <div className="cw-canvas" aria-hidden ref={host} />;
}
