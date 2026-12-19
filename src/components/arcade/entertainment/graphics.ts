export type Quality = "performance" | "balanced" | "high";

export function graphicsContext(canvas: HTMLCanvasElement, mode: Quality) {
  // Some drivers refuse a multisampled buffer even when WebGL 2 is available.
  for (const antialias of mode === "performance" ? [false] : [true, false]) {
    try {
      const gl = canvas.getContext("webgl2", {
        alpha: true,
        antialias,
        powerPreference: mode === "high" && antialias ? "high-performance" : "default",
      });
      if (gl && !gl.isContextLost()) return gl;
    } catch {
      /* Policy or driver refused this configuration. */
    }
  }
  return null;
}

export function supports3D() {
  const probe = document.createElement("canvas");
  probe.width = probe.height = 1;
  const gl = graphicsContext(probe, "performance");
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  return Boolean(gl);
}

export function defaultQuality(saved: string | null): Quality {
  if (saved === "performance" || saved === "high" || saved === "balanced") return saved;
  const threads = navigator.hardwareConcurrency;
  return threads && threads <= 4 ? "performance" : "balanced";
}
