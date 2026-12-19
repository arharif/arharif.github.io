// Orthographic dioramas. Repeated structural details share instanced geometry and finishes.
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Kind } from "./topology";
type V = [number, number, number];
export function workshop() {
  const block = new T.BoxGeometry(),
    tube = new T.CylinderGeometry(1, 1, 1, 24),
    cone = new T.CylinderGeometry(0.18, 1, 1, 24),
    orb = new T.IcosahedronGeometry(1, 1),
    base = new RoundedBoxGeometry(2.56, 0.17, 2.04, 2, 0.07);
  const ceramic = new T.MeshStandardMaterial({ roughness: 0.73 }),
    steel = new T.MeshStandardMaterial({ roughness: 0.35, metalness: 0.42 }),
    glass = new T.MeshStandardMaterial({ roughness: 0.16, metalness: 0.18 }),
    lit = new T.MeshBasicMaterial();
  const graphite = 0x263743,
    black = 0x101f2d,
    metal = 0x8496a5,
    rim = 0xc0ccd0,
    light = 0xe4e6e3,
    stone = 0x91a1a8,
    blue = 0x254458,
    copper = 0xd2843a,
    warm = 0xffcb70,
    aqua = 0x59ebdd;
  function build(kind: Kind, index: number) {
    const root = new T.Group();
    root.userData.nodeId = index;
    const batches = new Map<
      string,
      { geo: T.BufferGeometry; mat: T.Material; parts: [T.Matrix4, T.Color][] }
    >();
    const up = new T.Vector3(0, 1, 0);
    function part(
      geo: T.BufferGeometry,
      c: number,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      mat: T.Material = ceramic,
      q = new T.Quaternion(),
    ) {
      const id = geo.uuid + mat.uuid;
      if (!batches.has(id)) batches.set(id, { geo, mat, parts: [] });
      batches
        .get(id)!
        .parts.push([
          new T.Matrix4().compose(new T.Vector3(x, y, z), q, new T.Vector3(w, h, d)),
          new T.Color(c),
        ]);
    }
    function box(
      c: number,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      mat?: T.Material,
    ) {
      part(block, c, x, y, z, w, h, d, mat);
    }
    function cyl(c: number, x: number, y: number, z: number, r: number, h: number, mat: T.Material = steel) {
      part(tube, c, x, y, z, r, h, r, mat);
    }
    function bar(c: number, r: number, ...pts: V[]) {
      for (let i = 1; i < pts.length; i++) {
        const a = new T.Vector3(...pts[i - 1]),
          b = new T.Vector3(...pts[i]),
          p = a.clone().lerp(b, 0.5);
        const delta = b.sub(a);
        part(
          tube,
          c,
          p.x,
          p.y,
          p.z,
          r,
          delta.length() + r * 0.5,
          r,
          steel,
          new T.Quaternion().setFromUnitVectors(up, delta.normalize()),
        );
        if (i > 1) part(orb, c, a.x, a.y, a.z, r * 1.06, r * 1.06, r * 1.06, steel);
      }
    }
    part(base, graphite, 0, -0.09, 0, 1, 1, 1, steel);
    part(base, stone, 0, -0.025, 0, 0.98, 0.36, 0.98);
    for (let i = -3; i <= 3; i++) box(0x677780, i * 0.32, 0.008, 0, 0.008, 0.005, 1.94);
    for (let i = -2; i <= 2; i++) box(0x677780, 0, 0.009, i * 0.36, 2.42, 0.005, 0.008);
    const strip = new T.Mesh(base, new T.MeshBasicMaterial({ color: aqua }));
    strip.position.y = -0.076;
    strip.scale.set(1.016, 0.32, 1.016);
    root.add(strip);
    function tree(x: number, z: number, h: number) {
      cyl(graphite, x, 0.08, z, 0.14, 0.14);
      cyl(0x674733, x, h * 0.36, z, 0.029, h * 0.58);
      for (let i = 0; i < 4; i++)
        part(
          orb,
          [0x27533c, 0x45672c, 0x597c30, 0x73903c][i],
          x + Math.sin(i * 4) * 0.053,
          h * (0.62 + i * 0.113),
          z + Math.cos(i * 4) * 0.04,
          0.16 - i * 0.017,
          h * 0.24,
          0.14 - i * 0.012,
        );
    }
    function fan(x: number, y: number, z: number) {
      box(metal, x, y + 0.098, z, 0.46, 0.19, 0.35, steel);
      cyl(black, x, y + 0.2, z, 0.135, 0.02);
      for (let i = -2; i <= 2; i++) box(rim, x + 0.046 * i, y + 0.215, z, 0.014, 0.01, 0.2);
      for (let i = 0; i < 4; i++) box(graphite, x, y + 0.042 + i * 0.034, z + 0.177, 0.39, 0.018, 0.014);
    }
    function office(floors: number, isShop = false) {
      const h = floors * 0.45 + 0.16;
      box(graphite, 0, h / 2, -0.09, 1.8, h, 1.36);
      for (let i = 0; i <= floors; i++) {
        const y = i * 0.45 + 0.1;
        box(i === floors ? light : metal, 0, y, -0.09, 1.92, 0.082, 1.46, steel);
        if (i === floors) break;
        for (let j = 0; j < 8; j++) {
          const x = -0.765 + j * 0.22;
          box(blue, x, y + 0.22, 0.605, 0.208, 0.35, 0.024, glass);
          box(
            (i * 3 + j) % 5 === 0 ? warm : kind === "queue" ? 0xffb945 : 0x4aafbc,
            x,
            y + 0.2,
            0.62,
            0.178,
            j % 2 ? 0.23 : 0.17,
            0.01,
            lit,
          );
          box(graphite, x, y + 0.21, 0.637, 0.19, 0.018, 0.015);
          box(stone, x - 0.108, y + 0.22, 0.64, 0.023, 0.36, 0.04);
        }
        for (let j = 0; j < 6; j++)
          for (const side of [-1, 1]) {
            box(
              (i + j) % 3 === 1 ? 0x328a98 : blue,
              0.91 * side,
              y + 0.217,
              -0.64 + j * 0.22,
              0.012,
              0.32,
              0.19,
              glass,
            );
            box(
              (i + j) % 4 ? 0x436578 : warm,
              0.922 * side,
              y + 0.25,
              -0.64 + j * 0.22,
              0.015,
              0.085,
              0.18,
              lit,
            );
          }
      }
      for (const x of [-0.89, 0.89])
        for (const z of [-0.74, 0.58]) box(stone, x, h / 2, z, 0.1, h, 0.12, steel);
      box(graphite, 0, h + 0.005, -0.09, 1.78, 0.05, 1.34);
      fan(-0.43, h, -0.32);
      fan(0.1, h, -0.32);
      box(metal, -0.3, h + 0.08, 0.26, 0.93, 0.15, 0.18);
      box(black, 0.05, 0.28, 0.62, 0.4, 0.49, 0.1);
      box(0x4896a3, 0.05, 0.27, 0.68, 0.27, 0.37, 0.025, glass);
      for (let i = 0; i < 3; i++) box(light, 0, 0.025 + i * 0.032, 0.91 - i * 0.069, 0.59, 0.048, 0.09);
      if (isShop) {
        for (let j = 0; j < 10; j++)
          box(j % 2 ? light : 0x118880, -0.68 + j * 0.15, 0.58, 0.77, 0.151, 0.11, 0.39);
        box(warm, 0.05, 0.5, 0.82, 1.45, 0.023, 0.06, lit);
      } else box(metal, 0, 0.49, 0.75, 0.65, 0.055, 0.38, steel);
      if (kind === "office") {
        bar(metal, 0.025, [0.6, h, -0.37], [0.6, h + 0.5, -0.37]);
        part(
          orb,
          light,
          0.6,
          h + 0.45,
          -0.37,
          0.23,
          0.2,
          0.05,
          steel,
          new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -0.6),
        );
        bar(black, 0.014, [0.6, h + 0.4, -0.34], [0.6, h + 0.48, -0.18]);
      }
      if (kind === "clinic") {
        box(light, 0.48, h + 0.23, 0.47, 0.53, 0.5, 0.07);
        box(0x0a8e83, 0.48, h + 0.23, 0.515, 0.32, 0.1, 0.02);
        box(0x0a8e83, 0.48, h + 0.23, 0.52, 0.1, 0.32, 0.02);
      }
    }
    if (kind === "shop" || kind === "office" || kind === "queue" || kind === "clinic") {
      office(kind === "shop" ? 2 : kind === "office" ? 2 : 3, kind === "shop");
      tree(-1.04, 0.54, 0.84);
      tree(1.08, -0.55, 1.02);
      tree(0.98, 0.73, 0.54);
    } else if (kind === "bank") {
      box(rim, 0, 0.19, -0.1, 1.93, 0.35, 1.54);
      box(0xb4aa93, 0, 0.84, -0.28, 1.78, 1.05, 1.02);
      for (let i = 0; i < 5; i++) box(warm, -0.62 + i * 0.31, 0.83, 0.24, 0.18, 0.82, 0.031, lit);
      for (let i = 0; i < 4; i++) box(light, 0, 0.055 + i * 0.07, 0.925 - i * 0.09, 1.26, 0.1, 0.13);
      for (const x of [-0.8, -0.49, -0.18, 0.18, 0.49, 0.8]) {
        cyl(light, x, 0.82, 0.564, 0.093, 0.96, ceramic);
        for (const y of [0.37, 0.44, 1.23, 1.3]) cyl(rim, x, y, 0.564, 0.131, 0.06, ceramic);
      }
      for (let i = 0; i < 4; i++)
        for (const side of [-1, 1]) box(blue, side * 0.896, 0.83, -0.62 + i * 0.23, 0.018, 0.65, 0.14);
      box(light, 0, 1.39, -0.04, 2, 0.17, 1.58);
      box(0x536071, 0, 1.5, -0.04, 2.08, 0.08, 1.64);
      for (let i = 0; i < 23; i++) {
        const w = 2.11 - i * 0.09;
        box(light, 0, 1.56 + i * 0.015, 0.77, w, 0.018, 0.064);
        box(0x435264, 0, 1.56 + i * 0.015, -0.06, w, 0.02, 1.62, steel);
      }
      bar(light, 0.035, [-1.1, 1.54, 0.8], [0, 1.924, 0.8], [1.1, 1.54, 0.8]);
      tree(-1, 0.78, 0.65);
      tree(1, 0.79, 0.66);
    } else if (kind === "store") {
      // Layered storage appliances on isolated plinths.
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * 0.74,
          z = i === 1 ? -0.36 : 0.24;
        cyl(graphite, x, 0.07, z, 0.444, 0.14);
        for (let tier = 0; tier < 4; tier++) {
          const y = 0.16 + 0.32 * tier;
          cyl(black, x, y + 0.03, z, 0.35, 0.08);
          cyl(aqua, x, y + 0.06, z, 0.367, 0.032, lit);
          cyl(i === 1 ? metal : blue, x, y + 0.185, z, 0.386, 0.22);
          cyl(rim, x, y + 0.295, z, 0.386, 0.026);
          box(black, x, y + 0.19, z + 0.37, 0.27, 0.132, 0.035);
          for (let j = 0; j < 3; j++)
            box(j === 2 ? warm : aqua, x - 0.08 + j * 0.08, y + 0.19, z + 0.391, 0.04, 0.04, 0.02, lit);
        }
        cyl(graphite, x, 1.49, z, 0.39, 0.08);
        cyl(metal, x, 1.54, z, 0.32, 0.03);
      }
    } else if (kind === "tank" || kind === "plant" || kind === "pump") {
      const refinery = kind === "plant";
      for (let i = 0; i < 3; i++) {
        const x = [-0.64, 0.53, -0.05][i],
          z = [-0.32, -0.39, 0.39][i],
          r = refinery ? 0.205 : [0.39, 0.372, 0.34][i],
          h = refinery ? [1.48, 1.92, 1.15][i] : [1.18, 1.44, 0.85][i];
        cyl(graphite, x, 0.082, z, r + 0.055, 0.14);
        cyl(i === 1 ? rim : light, x, h / 2 + 0.06, z, r, h, steel);
        part(cone, rim, x, h + 0.14, z, r + 0.025, 0.16, r + 0.025, steel);
        cyl(black, x, h + 0.232, z, 0.062, 0.07);
        for (let j = 0; j <= 5; j++)
          cyl(metal, x, 0.07 + (h * j) / 5, z, r + 0.018, j === 4 ? 0.055 : 0.027, steel);
        for (const dx of [-0.055, 0.055]) bar(copper, 0.016, [x + dx, 0.1, z + r], [x + dx, h + 0.21, z + r]);
        for (let j = 0; j < h / 0.087; j++)
          box(copper, x, 0.15 + j * 0.087, z + r, 0.114, 0.018, 0.02, steel);
        bar(
          metal,
          0.046,
          [x, h * 0.61, z],
          [x + 0.46, h * 0.61, z],
          [x + 0.46, 0.19, z],
          [x + 0.46, 0.19, 0.81],
        );
      }
      for (let i = 0; i < 3; i++) {
        const y = 0.18 + i * 0.14;
        bar(
          i === 1 ? copper : metal,
          0.045,
          [-1.11, 0.06, -0.69],
          [-1.11, y, -0.69],
          [-1.11, y, 0.79],
          [1.09, y, 0.79],
          [1.09, y, -0.81],
          [0.55, y, -0.81],
        );
      }
      if (refinery) {
        for (let j = 0; j < 3; j++) {
          const y = 0.4 + j * 0.43;
          box(graphite, 0, y, -0.29, 1.68, 0.053, 0.23, steel);
          for (let k = -4; k < 5; k++) cyl(copper, k * 0.195, y + 0.1, -0.17, 0.012, 0.21);
          bar(copper, 0.016, [-0.79, y + 0.195, -0.17], [0.79, y + 0.195, -0.17]);
        }
      }
      if (kind === "pump") {
        cyl(0x187d91, 0.71, 0.355, 0.364, 0.25, 0.59);
        cyl(graphite, 0.71, 0.66, 0.364, 0.27, 0.04);
        bar(copper, 0.06, [0.71, 0.7, 0.364], [0.71, 0.87, 0.364], [0.71, 0.87, 0.87], [0.71, 0.45, 0.87]);
      }
    } else if (kind === "tower") {
      for (let k = 0; k < 2; k++) {
        const x = k ? 0.58 : -0.51,
          z = k ? 0.18 : -0.18,
          h = k ? 1.46 : 2.05;
        box(graphite, x, 0.12, z, 0.78, 0.22, 0.72);
        const point = (i: number, j: number): V => [
          x + Math.cos((i * Math.PI) / 2) * (0.365 - 0.038 * j),
          0.22 + (h * j) / 7,
          z + Math.sin((i * Math.PI) / 2) * (0.365 - 0.038 * j),
        ];
        for (let j = 0; j < 7; j++)
          for (let i = 0; i < 4; i++) {
            const c = j % 3 === 1 ? light : 0xb93d2e;
            bar(c, 0.027, point(i, j), point(i, j + 1));
            bar(c, 0.016, point(i, j), point(i + 1, j + 1), point(i, j + 1));
          }
        for (let i = 0; i < 4; i++)
          box(
            light,
            x + 0.17 * Math.cos(i * 1.57),
            h + 0.035,
            z + 0.17 * Math.sin(i * 1.57),
            0.082,
            0.46,
            0.095,
          );
        cyl(warm, x, h + 0.32, z, 0.041, 0.09, lit);
        part(orb, rim, x, h * 0.76, z + 0.23, 0.19, 0.19, 0.056, steel);
      }
      fan(-0.41, 0.04, 0.63);
      tree(0.97, -0.6, 0.86);
    } else if (kind === "cell" || kind === "factory") {
      box(graphite, 0, 0.54, -0.51, 1.84, 1, 0.59);
      box(metal, 0, 1.06, -0.51, 1.95, 0.11, 0.7);
      for (let j = 0; j < 12; j++)
        box(
          j % 3 === 0 ? warm : blue,
          -0.81 + j * 0.148,
          0.78,
          -0.2,
          0.13,
          0.22,
          0.04,
          j % 3 === 0 ? lit : glass,
        );
      if (kind === "factory")
        for (let i = 0; i < 3; i++) {
          fan(-0.6 + i * 0.6, 1.11, -0.52);
          cyl(stone, -0.81 + i * 0.29, 1.35, -0.69, 0.088, 0.87);
          cyl(black, -0.81 + i * 0.29, 1.8, -0.69, 0.095, 0.05);
        }
      box(black, 0, 0.26, 0.6, 2.16, 0.17, 0.44);
      for (let i = 0; i < 20; i++) box(metal, -0.97 + i * 0.102, 0.358, 0.6, 0.069, 0.039, 0.41);
      for (let i = 0; i < 3; i++) {
        const x = -0.71 + 0.65 * i;
        cyl(0xc8791a, x, 0.28, 0.02, 0.18, 0.52);
        bar(
          0xff9d2b,
          0.092,
          [x, 0.55, 0],
          [x + 0.19, 0.97, 0.16],
          [x + 0.22, 0.84, 0.56],
          [x + 0.22, 0.645, 0.56],
        );
        part(orb, graphite, x + 0.19, 0.97, 0.16, 0.112, 0.112, 0.112);
        box(rim, x + 0.22, 0.47, 0.57, 0.23, 0.2, 0.23);
      }
    } else {
      for (let i = 0; i < 4; i++) {
        const x = -0.735 + i * 0.49;
        box(black, x, 0.74, 0, 0.45, 1.42, 1.21, steel);
        box(metal, x, 1.46, 0, 0.48, 0.055, 1.25);
        for (let j = 0; j < 10; j++) {
          box(blue, x, 0.13 + j * 0.13, 0.61, 0.4, 0.102, 0.045, glass);
          box(j % 4 === 0 ? warm : aqua, x - 0.095, 0.14 + j * 0.13, 0.64, 0.12, 0.038, 0.02, lit);
          box(aqua, x + 0.14, 0.14 + j * 0.13, 0.64, 0.026, 0.028, 0.02, lit);
        }
        fan(x, 1.5, -0.22);
      }
      for (let i = 0; i < 3; i++)
        bar(
          i === 1 ? copper : metal,
          0.047,
          [-1.09, 0.25 + i * 0.15, 0.64],
          [-1.09, 0.25 + i * 0.15, -0.68],
          [1.09, 0.25 + i * 0.15, -0.68],
          [1.09, 0.25 + i * 0.15, 0.64],
        );
      if (kind === "cloud")
        for (const [x, y, r] of [
          [-0.4, 1.94, 0.25],
          [0, 2.04, 0.36],
          [0.39, 1.93, 0.26],
        ])
          part(orb, 0x92e4eb, x, y, 0, r * 1.2, r, r);
    }
    for (const { geo, mat, parts } of batches.values()) {
      const mesh = new T.InstancedMesh(geo, mat, parts.length);
      parts.forEach(([matrix, color], i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, color);
      });
      root.add(mesh);
    }
    return { root, strip };
  }
  return {
    build,
    dispose() {
      for (const resource of [block, tube, cone, orb, base, ceramic, steel, glass, lit]) resource.dispose();
    },
  };
}
