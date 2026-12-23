import {
  BufferGeometry,
  CatmullRomCurve3,
  Float32BufferAttribute,
  Vector3,
} from "three";
import type { Point } from "./workshop";

// A rib follows the gap in the damped register before sweeping over the bed.
// Stations are [x, lower face height, z]. The last one seats in the casting.
export const ribs = [
  {
    width: 23,
    stations: [
      [-643, 913, 348],
      [-636, 914, 222],
      [-541, 916, -124],
      [-373, 914, -510],
      [-333, 897, -574],
      [-314, 862, -619],
    ],
  },
  {
    width: 21,
    stations: [
      [-240, 913, 348],
      [-232, 916, 227],
      [-132, 918, 12],
      [99, 916, -294],
      [145, 912, -356],
      [169, 860, -391],
    ],
  },
  {
    width: 17,
    stations: [
      [206, 904, 348],
      [173, 904, 231],
      [211, 904, 103],
      [238, 904, -13],
      [244, 899, -71],
      [245, 863, -110],
    ],
  },
  {
    width: 16,
    stations: [
      [454, 902, 348],
      [434, 899, 250],
      [475, 901, 170],
      [513, 899, 117],
      [542, 861, 78],
    ],
  },
] as { width: number; stations: Point[] }[];

export function ribPath(stations: Point[]) {
  return new CatmullRomCurve3(
    stations.map((station) => new Vector3(...station)),
  );
}

export function casting({ width, stations }: (typeof ribs)[number]) {
  const spline = ribPath(stations);
  const positions: number[] = [],
    indices: number[] = [];
  const steps = 64;
  // Rounded flanges with a slightly raised bead on the top surface.
  const section = [
    [-0.39, 0],
    [0.39, 0],
    [0.49, 1],
    [0.5, 2],
    [0.44, 14],
    [0.42, 16],
    [0.34, 17],
    [0.18, 17],
    [0.12, 18.3],
    [0, 18.8],
    [-0.12, 18.3],
    [-0.18, 17],
    [-0.34, 17],
    [-0.42, 16],
    [-0.44, 14],
    [-0.5, 2],
    [-0.49, 1],
  ];
  const count = section.length;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const { x, y, z } = spline.getPoint(t);
    const tangent = spline.getTangent(t);
    const cross = new Vector3(-tangent.z, 0, tangent.x).normalize();
    const scale = 1 + 0.44 * Math.exp(-t * 24) + 0.57 * Math.exp((t - 1) * 21);
    for (const [j, [u, v]] of section.entries()) {
      positions.push(
        x + cross.x * u * width * scale,
        y + v * scale,
        z + cross.z * u * width * scale,
      );
      if (i === steps) continue;
      const a = i * count + j,
        b = i * count + ((j + 1) % count);
      indices.push(a, a + count, b, b, a + count, b + count);
    }
  }
  for (let i = 1; i < count - 1; i++) {
    const k = steps * count;
    indices.push(0, i, i + 1, k, k + i + 1, k + i);
  }
  const g = new BufferGeometry();
  g.setIndex(indices);
  g.setAttribute("position", new Float32BufferAttribute(positions, 3));
  g.computeVertexNormals();
  return g;
}
