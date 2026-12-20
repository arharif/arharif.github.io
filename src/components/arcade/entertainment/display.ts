import * as T from "three";
import { Software } from "./software";
import { graphicsContext, type Quality } from "./graphics";
import type { World } from "./world";

export type DisplayMode = "auto" | "3d" | "lightweight";
export function createDisplay(
  gpu: HTMLCanvasElement,
  cpu: HTMLCanvasElement,
  world: World,
  preference: DisplayMode,
  quality: () => Quality,
  change: (lite: boolean, interrupted: boolean) => void,
) {
  const software = new Software(cpu);
  let renderer: T.WebGLRenderer | undefined,
    disposed = false,
    scale = 1;
  function release() {
    const r = renderer;
    renderer = undefined;
    r?.dispose();
  }
  function fallback(interrupted: boolean) {
    release();
    change(true, interrupted);
    resize(scale);
  }
  function lost(e: Event) {
    e.preventDefault();
    if (renderer && !disposed) fallback(true);
  }
  function retry() {
    if (disposed) return;
    const context = graphicsContext(gpu, quality());
    if (!context) return fallback(false);
    try {
      renderer = new T.WebGLRenderer({ canvas: gpu, context });
      renderer.toneMapping = T.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;
      renderer.debug.onShaderError = () => {
        throw Error("Shader compilation failed");
      };
      change(false, false);
      resize(scale);
    } catch {
      fallback(false);
    }
  }
  function resize(next: number) {
    scale = next;
    const width = gpu.parentElement!.clientWidth,
      height = gpu.parentElement!.clientHeight;
    if (!width || !height || disposed) return;
    const mode = quality();
    if (renderer) {
      renderer.setPixelRatio(
        mode === "performance"
          ? 0.76
          : Math.min(devicePixelRatio, mode === "high" ? 1.75 : 1.15) *
              (mode === "balanced" ? scale : 1),
      );
      renderer.shadowMap.enabled = mode === "high";
      renderer.shadowMap.type = T.PCFShadowMap;
      renderer.setSize(width, height, false);
    } else {
      const ratio = Math.min(
        1,
        (mode === "high" ? 910 : mode === "performance" ? 480 : 720 * scale) /
          width,
      );
      cpu.width = Math.round(width * ratio);
      cpu.height = Math.round(height * ratio);
    }
    for (const camera of world.views) {
      camera.aspect = width / height / world.views.length;
      // Retain the horizontal playing area on narrow screens and split views.
      camera.fov =
        (2 *
          Math.atan(
            Math.tan((Math.PI * 24) / 180) * Math.max(1, 1.42 / camera.aspect),
          ) *
          180) /
        Math.PI;
      camera.updateProjectionMatrix();
    }
    draw();
  }
  function draw() {
    const cameras = world.views;
    if (!renderer) {
      cameras.forEach((c, i) =>
        software.draw(world.scene, c, i, cameras.length),
      );
      return;
    }
    try {
      const size = renderer.getSize(new T.Vector2()),
        w = size.x / cameras.length;
      renderer.setScissorTest(cameras.length > 1);
      for (let i = 0; i < cameras.length; i++) {
        renderer.setViewport(i * w, 0, w, size.y);
        renderer.setScissor(i * w, 0, w, size.y);
        renderer.render(world.scene, cameras[i]);
      }
    } catch {
      fallback(true);
    }
  }
  gpu.addEventListener("webglcontextlost", lost);
  if (preference === "lightweight") fallback(false);
  else retry();
  return {
    resize,
    draw,
    retry,
    dispose() {
      disposed = true;
      gpu.removeEventListener("webglcontextlost", lost);
      const old = renderer;
      release();
      old?.forceContextLoss();
    },
  };
}
