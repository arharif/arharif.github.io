// Adapted from the Astra orthographic renderer. A single context survives model updates.
import { useLayoutEffect, useRef } from "react";
import * as T from "three";
import { workshop } from "./models";
import { colours, type Graph } from "./topology";
type Props = {
  zoom: boolean;
  graph: Graph;
  selected: number;
  points: number[][];
  angle: number;
  onSelect: (i: number) => void;
  onFail: () => void;
};
export default function ThreeInfrastructure(props: Props) {
  const mount = useRef<HTMLDivElement>(null),
    refresh = useRef<(p: Props) => void>();
  const signature = props.graph.nodes.map((n) => n.kind).join();
  useLayoutEffect(() => {
    const host = mount.current!;
    const canvas = document.createElement("canvas");
    let renderer: T.WebGLRenderer;
    try {
      const context = canvas.getContext("webgl2", { antialias: true, alpha: true });
      if (!context) throw Error("No WebGL2");
      renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
    } catch {
      props.onFail();
      return;
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.65));
    const scene = new T.Scene(),
      camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 6500);
    camera.position.set(0, 1570, 2700);
    camera.lookAt(0, 0, 0);
    const sun = new T.DirectionalLight(0xffe7c8, 3.4);
    sun.position.set(-4, 7, 4);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    sun.castShadow = true;
    sun.shadow.mapSize.set(1536, 1024);
    sun.shadow.normalBias = 0.7;
    sun.shadow.bias = -0.00018;
    sun.shadow.radius = 2.5;
    const rim = new T.DirectionalLight(0x91dbff, 2.35);
    rim.position.set(4, 3, -4);
    scene.add(sun, rim, new T.HemisphereLight(0xe5f4ff, 0x3d4d66, 1.16));
    const kit = workshop(),
      models = props.graph.nodes.map((n, i) => kit.build(n.kind, i));
    for (const { root } of models) {
      root.traverse((part) => {
        if (part instanceof T.InstancedMesh) {
          part.castShadow = true;
          part.receiveShadow = true;
        }
      });
      scene.add(root);
    }
    host.appendChild(canvas);
    let latest = props,
      alive = true,
      visible = true,
      raf = 0,
      angle = props.angle;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    function draw() {
      if (!alive || document.hidden || !visible) return;
      const w = host.clientWidth,
        h = host.clientHeight;
      if (!w || !h) return;
      const { graph, points, selected } = latest;
      const size = Math.min(w / (points[0][0] < 20 ? 15.6 : 8.4), h / (points[0][0] < 20 ? 8.3 : 12.8));
      const target = latest.angle;
      if (motion.matches || Math.abs(target - angle) < 0.003) angle = target;
      else angle += (target - angle) * 0.19;
      const span = Math.max(w, h) * 0.72;
      sun.position.set(-span, span * 1.8, span);
      Object.assign(sun.shadow.camera, {
        left: -span,
        right: span,
        top: span,
        bottom: -span,
        near: 1,
        far: span * 5,
      });
      sun.shadow.camera.updateProjectionMatrix();
      camera.left = -w / 2;
      camera.right = w / 2;
      camera.top = h / 2;
      camera.bottom = -h / 2;
      camera.updateProjectionMatrix();
      models.forEach(({ root, strip }, i) => {
        const [x, y] = points[i],
          factor = i === selected ? 1.065 : 1;
        root.visible = !latest.zoom || i === selected;
        root.position.set(
          latest.zoom ? 0 : w * (x / 100 - 0.5),
          0,
          (h * ((latest.zoom ? 0.64 : y / 100) - 0.5)) / 0.503,
        );
        root.scale.setScalar(
          (latest.zoom ? Math.min(w / 3.9, h / 3.75) : size * factor) *
            (graph.nodes[i].kind === "tower" || graph.nodes[i].kind === "cloud" ? 0.86 : 1),
        );
        root.rotation.y = angle;
        strip.material.color.set(colours[graph.nodes[i].status]);
        strip.scale.y = i === selected ? 0.65 : 0.32;
      });
      try {
        renderer.render(scene, camera);
      } catch {
        latest.onFail();
        return;
      }
      if (target !== angle) raf = requestAnimationFrame(draw);
    }
    function resize() {
      if (!alive) return;
      renderer.setSize(host.clientWidth || 1, host.clientHeight || 1, false);
      cancelAnimationFrame(raf);
      draw();
    }
    refresh.current = (p) => {
      const changed =
        p.selected !== latest.selected ||
        p.zoom !== latest.zoom ||
        p.angle !== latest.angle ||
        p.points !== latest.points ||
        p.graph.nodes.some((n, i) => n.status !== latest.graph.nodes[i].status);
      latest = p;
      if (changed) {
        cancelAnimationFrame(raf);
        draw();
      }
    };
    const observer = new ResizeObserver(resize);
    const visibility = new IntersectionObserver(([entry]) => {
      const wasVisible = visible;
      visible = entry.isIntersecting;
      if (visible && !wasVisible) resize();
    });
    visibility.observe(host);
    observer.observe(host);
    resize();
    function loss(e: Event) {
      e.preventDefault();
      alive = false;
      latest.onFail();
    }
    const ray = new T.Raycaster();
    function pick(e: MouseEvent) {
      const r = canvas.getBoundingClientRect();
      ray.setFromCamera(
        new T.Vector2(((e.clientX - r.left) * 2) / r.width - 1, 1 - ((e.clientY - r.top) * 2) / r.height),
        camera,
      );
      const hit = ray.intersectObjects(
        scene.children.filter((item) => item.visible),
        true,
      )[0];
      const id = hit?.object.parent?.userData.nodeId;
      if (typeof id === "number") latest.onSelect(id);
    }
    canvas.addEventListener("webglcontextlost", loss);
    canvas.addEventListener("click", pick);
    document.addEventListener("visibilitychange", resize);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      observer.disconnect();
      visibility.disconnect();
      refresh.current = undefined;
      canvas.removeEventListener("webglcontextlost", loss);
      canvas.removeEventListener("click", pick);
      document.removeEventListener("visibilitychange", resize);
      models.forEach(({ root, strip }) => {
        strip.material.dispose();
        root.traverse((o) => {
          if (o instanceof T.InstancedMesh) o.dispose();
        });
      });
      kit.dispose();
      sun.shadow.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    };
  }, [signature]);
  useLayoutEffect(() => {
    refresh.current?.(props);
  });
  return <div className="hx-render" ref={mount} aria-hidden="true" />;
}
