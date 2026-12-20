import * as T from "three";

// A small depth-buffered rasterizer for the Arcade's procedural geometry.
// Only mesh detail changes. Camera, picking, simulation and clocks are shared.
type Vertex = { x: number; y: number; z: number; u: number; v: number };
type MapPixels = { w: number; h: number; pixels: Uint32Array };
const samples = new WeakMap<T.Texture, MapPixels>();
function sample(map: T.Texture) {
  const prior = samples.get(map);
  if (prior) return prior;
  const source = map.image as HTMLCanvasElement | HTMLImageElement;
  const canvas =
    source instanceof HTMLCanvasElement
      ? source
      : document.createElement("canvas");
  if (canvas !== source) {
    canvas.width = source.width;
    canvas.height = source.height;
    canvas.getContext("2d")!.drawImage(source, 0, 0);
  }
  const { width: w, height: h } = canvas;
  const pixels = new Uint32Array(
    canvas.getContext("2d")!.getImageData(0, 0, w, h).data.buffer,
  );
  const result = { w, h, pixels };
  samples.set(map, result);
  return result;
}
const pack = (hex: number, k = 1) =>
  (255 << 24) |
  (Math.min(255, (hex & 255) * k) << 16) |
  (Math.min(255, ((hex >> 8) & 255) * k) << 8) |
  Math.min(255, ((hex >> 16) & 255) * k);
const sphere = new T.SphereGeometry(1, 8, 5),
  ring = new T.TorusGeometry(1, 0.048, 4, 26),
  tube = new T.CylinderGeometry(1, 1, 1, 9);
const near = 0.12;
function cut(a: Vertex, b: Vertex) {
  const t = (near - a.z) / (b.z - a.z);
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    z: near,
    u: a.u + (b.u - a.u) * t,
    v: a.v + (b.v - a.v) * t,
  };
}
export class Software {
  private buffer?: ImageData;
  private pixels = new Uint32Array();
  private depth = new Float32Array();
  private vertices: Vertex[] = [];
  private clip = new T.Matrix4();
  private transform = new T.Matrix4();
  private frustum = new T.Frustum();
  private width = 0;
  private height = 0;
  private focal = 0;
  private left = 0;
  constructor(private canvas: HTMLCanvasElement) {}
  draw(scene: T.Scene, camera: T.PerspectiveCamera, index = 0, count = 1) {
    const { width, height } = this.canvas;
    if (!width || !height) return;
    const ctx = this.canvas.getContext("2d", { alpha: false });
    if (!ctx) throw Error("2D unavailable");
    const w = (this.width = Math.floor(width / count)),
      h = (this.height = height);
    this.left = index * w;
    if (this.buffer?.width !== w || this.buffer.height !== h) {
      this.buffer = ctx.createImageData(w, h);
      this.pixels = new Uint32Array(this.buffer.data.buffer);
      this.depth = new Float32Array(w * h);
    }
    this.pixels.fill(
      pack(
        scene.background instanceof T.Color
          ? scene.background.getHex()
          : 0x191933,
      ),
    );
    if (scene.background instanceof T.Texture) {
      const sky = sample(scene.background);
      for (let y = 0; y < h; y++) {
        const row = Math.floor((y * sky.h) / h) * sky.w;
        for (let x = 0; x < w; x++)
          this.pixels[y * w + x] =
            sky.pixels[row + Math.floor((x * sky.w) / w)];
      }
    }
    this.depth.fill(0);
    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
    this.focal = camera.projectionMatrix.elements[5] * h * 0.5;
    this.frustum.setFromProjectionMatrix(
      this.clip.multiplyMatrices(
        camera.projectionMatrix,
        camera.matrixWorldInverse,
      ),
    );
    const instance = new T.Matrix4();
    scene.traverseVisible((obj) => {
      if (!(obj instanceof T.Mesh) || !this.frustum.intersectsObject(obj))
        return;
      const mat = obj.material as T.MeshStandardMaterial;
      if (!mat.visible || mat.opacity < 0.25) return;
      const geom = obj.geometry as T.BufferGeometry;
      const g =
        geom instanceof T.SphereGeometry && geom.parameters.radius === 1
          ? sphere
          : geom instanceof T.TorusGeometry &&
              geom.parameters.radius === 1 &&
              geom.parameters.tube === 0.036
            ? ring
            : geom instanceof T.CylinderGeometry &&
                geom.parameters.radiusTop === 1 &&
                geom.parameters.radiusBottom === 1 &&
                geom.parameters.height === 1
              ? tube
              : geom;
      if (obj instanceof T.InstancedMesh) {
        for (let j = 0; j < obj.count; j++) {
          obj.getMatrixAt(j, instance);
          this.mesh(
            g,
            mat,
            this.transform
              .multiplyMatrices(camera.matrixWorldInverse, obj.matrixWorld)
              .multiply(instance),
          );
        }
      } else
        this.mesh(
          g,
          mat,
          this.transform.multiplyMatrices(
            camera.matrixWorldInverse,
            obj.matrixWorld,
          ),
        );
    });
    ctx.putImageData(this.buffer, this.left, 0);
  }
  private mesh(g: T.BufferGeometry, mat: T.MeshStandardMaterial, m: T.Matrix4) {
    const pos = g.attributes.position,
      uv = g.attributes.uv,
      idx = g.index?.array;
    const pts = this.vertices,
      e = m.elements,
      texture = mat.map ? sample(mat.map) : undefined;
    const base = mat.color.getHex();
    for (let i = 0; i < pos.count; i++) {
      const p = pts[i] ?? (pts[i] = { x: 0, y: 0, z: 0, u: 0, v: 0 });
      const x = pos.getX(i),
        y = pos.getY(i),
        z = pos.getZ(i);
      p.x = e[0] * x + e[4] * y + e[8] * z + e[12];
      p.y = e[1] * x + e[5] * y + e[9] * z + e[13];
      p.z = -(e[2] * x + e[6] * y + e[10] * z + e[14]);
      if (texture) {
        p.u = uv.getX(i);
        p.v = 1 - uv.getY(i);
      }
    }
    for (let i = 0; i < (idx?.length ?? pos.count); i += 3) {
      const j = idx ? idx[i] : i,
        a = pts[j],
        b = pts[idx ? idx[i + 1] : i + 1],
        c = pts[idx ? idx[i + 2] : i + 2];
      if (a.z < near && b.z < near && c.z < near) continue;
      const abx = b.x - a.x,
        aby = b.y - a.y,
        abz = b.z - a.z,
        acx = c.x - a.x,
        acy = c.y - a.y,
        acz = c.z - a.z;
      const nx = aby * acz - abz * acy,
        ny = abz * acx - abx * acz,
        nz = abx * acy - aby * acx;
      if (mat.side === T.FrontSide && nx * a.x + ny * a.y + nz * a.z <= 0)
        continue;
      const light =
        0.68 +
        Math.max(
          0,
          (0.24 * nx - 0.34 * ny + 0.18 * nz) /
            (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1),
        ) +
        (mat.emissiveIntensity || 0) * 0.5;
      const col = g.attributes.color;
      const pixel = pack(
        col
          ? new T.Color()
              .fromBufferAttribute(col as T.BufferAttribute, j)
              .getHex()
          : base,
        light,
      );
      if (a.z >= near && b.z >= near && c.z >= near)
        this.triangle(a, b, c, pixel, texture);
      else {
        const poly: Vertex[] = [];
        let prev = c;
        for (const v of [a, b, c]) {
          if (prev.z >= near !== v.z >= near) poly.push(cut(prev, v));
          if (v.z >= near) poly.push(v);
          prev = v;
        }
        for (let k = 2; k < poly.length; k++)
          this.triangle(poly[0], poly[k - 1], poly[k], pixel, texture);
      }
    }
  }
  private triangle(
    a: Vertex,
    b: Vertex,
    c: Vertex,
    color: number,
    tex?: MapPixels,
  ) {
    const w = this.width,
      h = this.height,
      f = this.focal,
      az = 1 / a.z,
      bz = 1 / b.z,
      cz = 1 / c.z;
    const ax = w / 2 + f * a.x * az,
      ay = h / 2 - f * a.y * az,
      bx = w / 2 + f * b.x * bz,
      by = h / 2 - f * b.y * bz,
      cx = w / 2 + f * c.x * cz,
      cy = h / 2 - f * c.y * cz;
    const left = Math.max(0, Math.ceil(Math.min(ax, bx, cx))),
      right = Math.min(w - 1, Math.max(ax, bx, cx)),
      top = Math.max(0, Math.ceil(Math.min(ay, by, cy))),
      bottom = Math.min(h - 1, Math.max(ay, by, cy));
    if (left > right || top > bottom) return;
    const det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (!det) return;
    const du = (by - cy) / det,
      dv = (cy - ay) / det;
    for (let y = top; y <= bottom; y++) {
      let u = (left - cx) * du + ((cx - bx) * (y - cy)) / det,
        v = (left - cx) * dv + ((ax - cx) * (y - cy)) / det;
      for (
        let x = left, k = y * w + x;
        x <= right;
        x++, k++, u += du, v += dv
      ) {
        const t = 1 - u - v;
        if (u < -0.000001 || v < -0.000001 || t < -0.000001) continue;
        const depth = u * az + v * bz + t * cz;
        if (depth <= this.depth[k]) continue;
        let pixel = color;
        if (tex) {
          const tx = Math.round(
            ((tex.w - 1) * (u * a.u * az + v * b.u * bz + t * c.u * cz)) /
              depth,
          );
          const ty = Math.round(
            ((tex.h - 1) * (u * a.v * az + v * b.v * bz + t * c.v * cz)) /
              depth,
          );
          pixel = tex.pixels[ty * tex.w + tx];
          if (!(pixel >>> 24)) continue;
        }
        this.depth[k] = depth;
        this.pixels[k] = pixel;
      }
    }
  }
}
