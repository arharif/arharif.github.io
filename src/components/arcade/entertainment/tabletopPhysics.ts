import * as T from "three";
import { v, clamp } from "./world";

export type Disc = { position: T.Vector3; velocity: T.Vector3 };
export const disc = (x: number, z: number): Disc => ({
  position: v(x, 0, z),
  velocity: v(0, 0, 0),
});

export function bounceDiscs(
  a: Disc,
  b: Disc,
  radius: number,
  elasticity: number,
  fixedB = false,
) {
  const dx = b.position.x - a.position.x,
    dz = b.position.z - a.position.z;
  const length = Math.hypot(dx, dz);
  if (length >= radius) return 0;
  const normal = length > 1e-6 ? v(dx / length, 0, dz / length) : v(1, 0, 0);
  const divide = fixedB ? 1 : 0.5;
  const overlap = radius - length + 0.002;
  a.position.addScaledVector(normal, -overlap * divide);
  if (!fixedB) b.position.addScaledVector(normal, overlap * divide);
  const contact =
    (a.velocity.x - b.velocity.x) * normal.x +
    (a.velocity.z - b.velocity.z) * normal.z;
  if (contact <= 0) return 0;
  const impulse = (1 + elasticity) * contact * divide;
  a.velocity.addScaledVector(normal, -impulse);
  if (!fixedB) b.velocity.addScaledVector(normal, impulse);
  return contact;
}

export function rail(body: Disc, x: number, z: number, elasticity: number) {
  let hit = false;
  if (Math.abs(body.position.x) > x) {
    body.position.x = clamp(body.position.x, -x, x);
    body.velocity.x =
      -Math.sign(body.position.x) * Math.abs(body.velocity.x) * elasticity;
    hit = true;
  }
  if (Math.abs(body.position.z) > z) {
    body.position.z = clamp(body.position.z, -z, z);
    body.velocity.z =
      -Math.sign(body.position.z) * Math.abs(body.velocity.z) * elasticity;
    hit = true;
  }
  return hit;
}
