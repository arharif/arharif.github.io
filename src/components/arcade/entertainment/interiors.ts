import * as T from "three";
import { axis, clamp, figure, v, type Input, type World } from "./world";

export type Fixture = { x: number; z: number; w: number; d: number };

export function clearance(x: number, z: number, fixtures: Fixture[], radius = 0.35) {
  return !fixtures.some(f =>
    Math.abs(f.x - x) < f.w / 2 + radius && Math.abs(f.z - z) < f.d / 2 + radius,
  );
}

export function walk(
  world: World, x: number, z: number, suit: string,
  fixtures: Fixture[], width: number, depth: number,
) {
  const model = figure(world, x, z, suit);
  const { position } = model.actor;
  return {
    ...model,
    position,
    move(dt: number, input: Input, time: number, speed: number) {
      const right = axis(input, "right", "left");
      const forward = axis(input, "down", "up");
      const step = speed * dt / Math.max(1, Math.hypot(right, forward));
      const nextX = clamp(position.x + right * step, -width / 2 + 0.65, width / 2 - 0.65);
      const nextZ = clamp(position.z + forward * step, -depth / 2 + 0.65, depth / 2 - 0.65);
      const moving = right !== 0 || forward !== 0;
      if (clearance(nextX, position.z, fixtures)) position.x = nextX;
      if (clearance(position.x, nextZ, fixtures)) position.z = nextZ;
      if (moving) model.actor.rotation.y = Math.atan2(right, forward);
      model.animate(time, moving ? speed : 0);
      return moving;
    },
  };
}

export function followRoom(world: World, position: T.Vector3, dt: number, height: number, back: number) {
  world.view(v(position.x * 0.73, height, position.z * 0.85 + back),
    v(position.x * 0.76, 0.55, position.z * 0.82 - 1.4), dt);
}

export function sign(world: World, text: string, x: number, y: number, z: number, ink: string, width = 2.7) {
  const map = world.illustrated(384, 88, ctx => {
    ctx.fillStyle = "#151b27";
    ctx.fillRect(0, 0, 384, 88);
    ctx.fillStyle = ink;
    ctx.fillRect(0, 80, 384, 8);
    ctx.font = "bold 37px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 192, 43, 356);
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(width, width * 88 / 384),
    new T.MeshBasicMaterial({ map, side: T.DoubleSide }));
  mesh.position.set(x, y, z);
  world.scene.add(mesh);
  return mesh;
}

export function beacon(world: World, x: number, z: number, color: string, intensity = 24) {
  const light = new T.PointLight(color, intensity, 9, 2);
  light.position.set(x, 2, z);
  world.scene.add(light);
  return light;
}

export function roomFloor(world: World, width: number, depth: number, color: string, stripe: string) {
  world.box(0, -0.24, 0, width, 0.48, depth, color);
  for (let x = -width / 2 + 2; x < width / 2; x += 2)
    world.box(x, 0.004, 0, 0.025, 0.014, depth - 0.36, stripe);
  for (let z = -depth / 2 + 2; z < depth / 2; z += 2)
    world.box(0, 0.004, z, width - 0.36, 0.014, 0.025, stripe);
}
