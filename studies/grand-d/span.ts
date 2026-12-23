import { BufferGeometry, Float32BufferAttribute, Vector3 } from "three";
import type { Point } from "./workshop";

// A single inclined afterlength and the speaking length meet on a miter.
// Project both cylinders onto the bisector plane at the bearing pin. The
// ring is elliptical in that plane and circular in BOTH normal sections.
// The shared vertices prevent a sliver of daylight at grazing incidence.
export function span(start: Point, bearing: Point, end: Point, radius: number) {
  const centre = new Vector3(...bearing);
  const a = new Vector3(...start),
    b = new Vector3(...end);
  const entry = centre.clone().sub(a).normalize();
  const exit = b.clone().sub(centre).normalize();
  const normal = entry.clone().add(exit).normalize();
  const lateral = new Vector3()
    .crossVectors(new Vector3(0, 1, 0), exit)
    .normalize();
  // Entry and exit are coplanar with the piano's vertical axis.
  const inbound = new Vector3().crossVectors(entry, lateral);
  const outward = new Vector3().crossVectors(exit, lateral);
  const bend = new Vector3().crossVectors(normal, lateral);
  const secant = 1 / normal.dot(exit);
  const positions: number[] = [],
    normals: number[] = [],
    indices: number[] = [];
  const sides = 12;
  for (const [u, p, stretch] of [
    [inbound, a, 1],
    [bend, centre, secant],
    [outward, b, 1],
  ] as const) {
    for (let i = 0; i < sides; i++) {
      const angle = (Math.PI * 2 * i) / sides;
      const x = Math.cos(angle),
        y = Math.sin(angle);
      const n = lateral.clone().multiplyScalar(x).addScaledVector(u, y);
      const v = p
        .clone()
        .addScaledVector(lateral, x * radius)
        .addScaledVector(u, y * radius * stretch);
      positions.push(v.x, v.y, v.z);
      normals.push(n.x, n.y, n.z);
    }
  }
  for (let ring = 0; ring < 2; ring++)
    for (let i = 0; i < sides; i++) {
      const v = ring * sides + i,
        next = ring * sides + ((i + 1) % sides);
      indices.push(v, next, v + sides, next, next + sides, v + sides);
    }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geo.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  geo.setIndex(indices);
  return geo;
}
