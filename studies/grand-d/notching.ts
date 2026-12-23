import { BufferGeometry, Float32BufferAttribute } from "three";
import type { scalePlan } from "./strings";
import type { Point } from "./workshop";

// The sides of each cut follow the fan of strings. At the two pin
// lines a flat, graphite-dark bearing changes to exposed figured maple.
// Notch depth is a workshop-scale estimate, not a Yamaha specification.
export function carveCap(
  courses: ReturnType<typeof scalePlan>,
  curve: (x: number) => number,
  bearing: (x: number) => number,
  limits: [number, number],
  bottom: number,
) {
  const dark: number[] = [],
    light: number[] = [];
  const geom = (vertices: number[]) => {
    const mesh = new BufferGeometry();
    mesh.setAttribute("position", new Float32BufferAttribute(vertices, 3));
    mesh.computeVertexNormals();
    return mesh;
  };
  for (const [index, c] of courses.entries()) {
    const left = courses[index - 1],
      right = courses[index + 1];
    // Cells share both the outer edge of the cap and the boundary of
    // adjacent notches. The narrow transition reflects the chisel bevel.
    function section(u: number) {
      function xAt(z: number) {
        const x = c.at(z);
        const a = left ? (left.at(z) + x) / 2 : limits[0];
        const b = right ? (right.at(z) + x) / 2 : limits[1];
        return a * (1 - u) + b * u;
      }
      const zOffset =
        u === 0 && left
          ? (left.bz - c.bz) / 2
          : u === 1 && right
            ? (right.bz - c.bz) / 2
            : 0;
      function cut(sign: number) {
        const depth = 2.31 + 0.092 * Math.cos(21.316 * (index + u)) * 0.5;
        let lo = c.bz - 96,
          hi = c.bz + 96;
        for (let i = 0; i < 36; i++) {
          const z = (lo + hi) * 0.5;
          if (z - curve(xAt(z)) < sign * 16.5) lo = z;
          else hi = z;
        }
        const edge = (lo + hi) * 0.5;
        let pin = c.bz + zOffset + sign * 9;
        if ((edge - pin) * sign < 0.43) pin = edge - sign * 0.43;
        const top = (t: number, d: number): Point => {
          const z = pin + (edge - pin) * t;
          const x = xAt(z);
          return [x, bearing(x) - d, z];
        };
        return [
          top(0, 0),
          top(0.09, 0.124 * depth),
          top(0.88, 0.923 * depth),
          top(0.982, depth),
          top(1, depth + 0.26),
          [xAt(edge), bottom, edge] as Point,
        ];
      }
      return [...cut(-1).reverse(), ...cut(1)];
    }
    const offsets = new Set([0, 0.057, 0.329, 0.5, 0.671, 0.943, 1]);
    // The highest bass pairs reach the bevel obliquely. Place exact
    // stations at both ivory-side and tail-side speaking points so no
    // triangle spans the pin and the bottom of the next notch.
    for (const z of [c.bz - 9, c.bz + 9]) {
      const x = c.at(z),
        a = left ? (left.at(z) + x) / 2 : limits[0];
      const b = right ? (right.at(z) + x) / 2 : limits[1];
      for (const voice of c.voices) {
        const u = (x + voice.dx - a) / (b - a);
        if (u > 0 && u < 1) offsets.add(Math.round(u * 10000) / 10000);
      }
    }
    const strips = Array.from(offsets)
      .sort((a, b) => a - b)
      .map(section);
    for (let i = 1; i < strips.length; i++) {
      const left = strips[i - 1],
        right = strips[i];
      for (let j = 0; j < left.length - 1; j++) {
        const vertices = j === 5 || j === 0 || j === 10 ? dark : light;
        vertices.push(
          ...left[j],
          ...left[j + 1],
          ...right[j],
          ...right[j],
          ...left[j + 1],
          ...right[j + 1],
        );
      }
    }
    if (!left || !right) {
      const edge = left ? strips[strips.length - 1] : strips[0];
      const centre: Point = [
        left ? limits[1] : limits[0],
        bottom,
        (edge[0][2] + edge[edge.length - 1][2]) / 2,
      ];
      for (let j = 1; j < edge.length; j++) {
        dark.push(
          ...centre,
          ...edge[left ? j - 1 : j],
          ...edge[left ? j : j - 1],
        );
      }
    }
  }
  return { cap: geom(dark), cut: geom(light) };
}
