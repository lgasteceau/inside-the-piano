import {
  BufferAttribute,
  BufferGeometry,
  DynamicDrawUsage,
  type Material,
  Mesh,
} from "three";
import { jack, type Pose, repetition, turn, x } from "../grand-key/motion";

// Two elastic arms of the return spring. Relative rotations keep both
// seats attached while the jack slips free. This is a geometric wire path,
// not a force, tension or stiffness model. Coordinates in the lever frame.
export function springArms(material: Material) {
  const sides = 7,
    steps = 20,
    rings = steps + 1;
  const position = new BufferAttribute(
    new Float32Array(2 * rings * sides * 3),
    3,
  ).setUsage(DynamicDrawUsage);
  const normal = position.clone();
  const geo = new BufferGeometry();
  const indices: number[] = [];
  for (let arm = 0; arm < 2; arm++) {
    for (let j = 0; j < steps; j++)
      for (let k = 0; k < sides; k++) {
        const off = (arm * rings + j) * sides;
        const a = off + k,
          b = off + ((k + 1) % sides);
        indices.push(a, b, a + sides, b, b + sides, a + sides);
      }
  }
  geo.setAttribute("position", position);
  geo.setAttribute("normal", normal);
  geo.setIndex(indices);
  const mesh = new Mesh(geo, material);
  mesh.name = "drawn";
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.userData.flexible = true;
  const offsets = Array.from({ length: sides }, (_, i) => [
    Math.cos((i * Math.PI * 2) / sides),
    Math.sin((i * Math.PI * 2) / sides),
  ]);
  let forkAngle = NaN,
    fly = NaN;
  function arm(
    start: number,
    dx: number,
    y0: number,
    z1: number,
    y1: number,
    z2: number,
    y2: number,
    endX: number,
  ) {
    for (let i = 0; i < rings; i++) {
      const t = i / steps,
        u = 1 - t;
      const z = 381 * u * u + 2 * z1 * u * t + z2 * t * t,
        y = y0 * u * u + 2 * y1 * u * t + y2 * t * t;
      let dz = (z1 - 381) * u + (z2 - z1) * t,
        dy = (y1 - y0) * u + (y2 - y1) * t;
      const len = Math.hypot(dz, dy);
      dz /= len;
      dy /= len;
      for (let j = 0; j < sides; j++) {
        const [a, b] = offsets[j],
          idx = (i + start) * sides + j;
        normal.setXYZ(idx, a, b * dz, -b * dy);
        position.setXYZ(
          idx,
          x + dx * u + endX * t + 0.265 * a,
          y + 0.265 * b * dz,
          z - 0.265 * b * dy,
        );
      }
    }
  }
  return {
    mesh,
    update(p: Pose) {
      const angle = p.forkAngle - p.wippen,
        free = p.fly - p.wippen;
      if (angle === forkAngle && free === fly) return;
      forkAngle = angle;
      fly = free;
      const [seat, h] = turn([401.4, 766.32 - 0.26], repetition, angle);
      const [hook, k] = turn([426.45, 760.2], jack, free);
      arm(0, -2.72, 765.48, 392.92, 766.23, seat, h, -1.42);
      arm(rings, 3.32, 763.16, 415.81, 763.33, hook, k + 1.01, 3.32);
      position.needsUpdate = normal.needsUpdate = true;
      geo.computeBoundingBox();
      geo.computeBoundingSphere();
    },
  };
}
