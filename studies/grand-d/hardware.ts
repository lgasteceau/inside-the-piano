import {
  BufferGeometry,
  CatmullRomCurve3,
  Float32BufferAttribute,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  bend,
  hole,
  type Point,
  panel,
  path,
  turned,
  type Workshop,
} from "./workshop";

export const legs: Point[] = [
  [-638, 438, -1.29],
  [638, 438, 1.64],
  [-269, -562, 1.86],
];
export const casterContact = ([x, z, yaw]: Point): Point => [
  x + 13 * Math.sin(yaw),
  0,
  z + 13 * Math.cos(yaw),
];
const half = Math.PI / 2;

// Successive rounded rectangles preserve flat sides and fillets on the
// shoulders. A deformation of an eight-corner box would leave a straight cut.
function consoleProfile(height: number, front: boolean) {
  const vertices: number[] = [],
    indices: number[] = [];
  const sides = 24,
    rings = 20;
  for (let i = 0; i <= rings; i++) {
    const t = (i / rings) * Math.PI * 0.5;
    const k = Math.sin(t),
      s = 1 - Math.cos(t);
    const radius = 4.2 + 4 * s;
    const width = 51.2 + (front ? 19 : 31) * s,
      depth = 51.7 + (front ? 100 : 52) * s;
    const centre = front ? 29 * s : 0;
    for (let j = 0; j < sides; j++) {
      const quadrant = Math.floor(j / 6);
      const angle = (quadrant + (j % 6) / 5) * Math.PI * 0.5;
      const x =
        (quadrant === 0 || quadrant === 3 ? 1 : -1) * (width - radius) +
        radius * Math.cos(angle);
      const z =
        (quadrant < 2 ? 1 : -1) * (depth - radius) + radius * Math.sin(angle);
      vertices.push(x, height * (k - 0.5), centre + z);
      if (i === rings) continue;
      const a = i * sides + j,
        b = i * sides + ((j + 1) % sides);
      indices.push(a, a + sides, b, b, a + sides, b + sides);
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
export function supports(w: Workshop) {
  for (const [x, z, yaw] of legs) {
    const top = z > 0 ? 628 : 704;
    const neck = z > 0 ? 525 : 543;
    const h = neck - 77;
    const leg = w.shape(`leg${h}`, () =>
      bend(new RoundedBoxGeometry(98, h, 99, 3, 2.85), (x, y, z) => {
        const k = 0.657 + 0.343 * (y / h + 0.5);
        return [x * k, y, z * k];
      }),
    );
    w.place("lacquer", leg, [x, 77 + h / 2, z]);
    // A flared console follows the bed, with a much longer ogee along
    // the keyboard cheek. The shoulders blend into the tapered leg.
    const shoulder = w.shape(`console${neck}`, () =>
      consoleProfile(top - neck - 4, z > 0),
    );
    w.place("lacquer", shoulder, [x, (neck + top - 6) / 2, z]);
    w.box("lacquer", [x, neck + 1, z], [104, 9, 105], 2);
    w.box(
      "lacquer",
      [x, top - 5, z + (z > 0 ? 27 : 0)],
      [z > 0 ? 146 : 179, 15, z > 0 ? 319 : 228],
      3.2,
    );
    w.box("gold", [x, 85.5, z], [65.1, 17.2, 65.6], 1.45);
    w.box("brass", [x, 94, z], [65.8, 2.1, 66.1], 0.84);
    // The compact grand has a low round socket under the black taper.
    w.rod("shadow", [x, 75.6, z], [x, 77.4, z], 28.5, 40);
    w.place(
      "gold",
      turned([
        [0, 61],
        [18, 61],
        [20, 63],
        [20, 68],
        [24, 69],
        [25, 70],
        [25, 71.8],
        [24.5, 72.5],
        [27, 73],
        [27.5, 74],
        [27.5, 75.5],
        [27, 76],
        [0, 76],
      ]),
      [x, 0, z],
    );
    // The wheel is offset from the swivel shaft. Keep the tread exactly on Y=0.
    w.swivel(x, z, yaw, () => {
      const cz = z + 13;
      for (const s of [-1, 1]) {
        w.box("brass", [x + 16 * s, 46, z + 6], [8, 47, 24], 3, [-0.31, 0, 0]);
        w.rod("gold", [x + 12 * s, 26, cz], [x + 20 * s, 26, cz], 12, 28);
        w.rod(
          "castShade",
          [x + 19.8 * s, 26, cz],
          [x + 20.25 * s, 26, cz],
          6.7,
          28,
        );
        w.rod("brass", [x + 20 * s, 26, cz], [x + 22 * s, 26, cz], 6, 28);
        w.rod("steel", [x + 22 * s, 26, cz], [x + 22.6 * s, 26, cz], 3, 20);
        w.box("shadow", [x + 22.7 * s, 26, cz], [0.2, 1, 5]);
      }
      w.place(
        "gold",
        turned(
          [
            [0, -12],
            [21, -12],
            [24, -11],
            [25.9, -7],
            [25.9, 7],
            [24, 11],
            [21, 12],
            [0, 12],
          ],
          48,
        ),
        [x, 26, cz],
        [0, 0, half],
      );
      w.rod("brass", [x - 5, 26, cz], [x + 5, 26, cz], 26, 48);
    });
  }
}

// Smooth spoon with a neck and an offset, slightly cupped toe. Each station
// describes the half-width, height and thickness along the pedal arm.
function pedal(side: number) {
  const sections = [
    [0, 69, 11, 6],
    [24, 68, 10, 6],
    [45, 65, 10, 6],
    [72, 64, 14, 6],
    [95, 65, 19, 7],
    [105, 66, 18, 6.6],
    [114, 67, 13, 5.5],
    [119, 67, 7, 4],
    [120, 67, 0, 0],
  ];
  const spine = new CatmullRomCurve3(
    sections.map(([z, y, w]) => new Vector3(w, y, z)),
  );
  const p: number[] = [],
    indices: number[] = [];
  const n = 32;
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const { x: w, y, z } = spine.getPoint(t);
    const d =
      sections[Math.floor(8 * t)][3] * (1 - ((8 * t) % 1)) +
      sections[Math.min(8, Math.ceil(t * 8))][3] * ((8 * t) % 1);
    const oval = (v: number) => Math.sign(v) * Math.abs(v) ** 0.64;
    for (let j = 0; j < n; j++) {
      const a = (j * 2 * Math.PI) / n;
      p.push(
        side * 24 * (z / 120) ** 1.53 + w * oval(Math.cos(a)),
        y + d * oval(Math.sin(a)),
        z,
      );
      if (i === 40) continue;
      const k = i * n + j,
        l = i * n + ((j + 1) % n);
      indices.push(k, l, k + n, l, l + n, k + n);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(p, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

// Front and back share three real mortises. The reflected part of the
// lyre ends at the edge of each opening. Felt is set back inside the case.
export function pedalCase() {
  const shape = path([
    [-114.5, -28],
    [114.5, -28],
    [114.5, 28],
    [-114.5, 28],
  ]);
  for (const x of [-65, 0, 65])
    shape.holes.push(
      hole([
        [x - 16, -14],
        [x + 16, -14],
        [x + 16, 12],
        [x - 16, 12],
      ]),
    );
  return panel(shape, 70, 2, 5);
}

export function lyre(w: Workshop) {
  w.box("lacquer", [0, 610, 406], [283, 35, 111], 5);
  w.box("lacquer", [0, 588, 406], [221, 18, 88], 4);
  for (const side of [-1, 1]) {
    w.box("lacquer", [side * 64, 347, 406], [37, 476, 54], 3.2, [
      0,
      0,
      -side * 0.026,
    ]);
    w.box("lacquer", [side * 70, 577, 406], [44, 13, 61], 3);
    w.box("lacquer", [side * 58, 117, 406], [40, 9, 56], 2);
    w.rod("shadow", [side * 58, 112, 377], [side * 125, 630, 145], 5.3, 24);
    w.rod("brass", [side * 58, 112, 377], [side * 64, 141, 364], 5.9, 24);
    w.box("lacquer", [side * 125, 627, 145], [46, 10, 46], 3);
  }
  w.place("lyre", pedalCase(), [0, 72, 410.5]);
  w.box("lacquer", [0, 102.7, 410.5], [231, 4.5, 69], 1.6);
  w.place(
    "lacquer",
    bend(new RoundedBoxGeometry(211, 13, 61, 3, 1.2), (u, v, z) => [
      u * (1 - v * 0.013),
      v,
      z * (1 - v * 0.018),
    ]),
    [0, 110.5, 410.5],
  );

  for (const side of [-1, 0, 1]) {
    const x = side * 65;

    // The rods run behind the cap and pivot on three separate arms.
    // The camera on the left sees the bass rod behind its supporting post.
    const axis = side * 37.75;
    w.rod("nickel", [axis, 74, 366.7], [axis, 586, 366.7], 2.42, 20);
    w.rod("gold", [axis, 65, 366.7], [axis, 94, 366.7], 3.64, 20);
    w.rod("brass", [axis, 86, 366.7], [axis, 91, 366.7], 5.89, 6);
    w.rod("nickel", [axis, 585, 366.7], [axis, 588, 390], 2.5, 18);
    w.box("shadow", [x, 71, 383], [26, 20, 7], 1.2);
    if (side) w.rod("brass", [axis, 69, 366.7], [x, 69, 366.7], 4.7, 20);
    w.rod("brass", [x, 69, 364.6], [x, 70, 382], 4.7, 20);
    w.box("brass", [x, 71, 412.5], [21, 11.8, 64], 1.3);
    w.rod("steel", [x - 16, 71, 398], [x + 16, 71, 398], 3.7, 24);
    for (const sign of [-1, 1]) {
      w.box("felt", [x + sign * 13, 71, 437.4], [2, 22, 12], 0.55);
      w.box("felt", [x, 71 + sign * 9.52, 437.4], [24, 2.96, 12], 0.71);
    }
    w.place("pedal", pedal(side), [x, 2, 444], [0, 0, 0], [1, 1, 0.855]);
  }
}
