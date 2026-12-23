import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  CatmullRomCurve3,
  BufferGeometry,
  Float32BufferAttribute,
  Vector3,
} from "three";
import { bend, turned, type Workshop, type Point } from "./workshop";

export const legs: Point[] = [
  [-595, 548, -0.83],
  [595, 548, 0.28],
  [-290, -547, 1.94],
];
export const casterContact = ([x, z, yaw]: Point): Point => [
  x + 13 * Math.sin(yaw),
  0,
  z + 13 * Math.cos(yaw),
];
const half = Math.PI / 2;

export function supports(w: Workshop) {
  for (const [x, z, yaw] of legs) {
    const top = z > 0 ? 655 : 701;
    const h = top - 124;
    const leg = w.shape(`leg${h}`, () =>
      bend(new RoundedBoxGeometry(105, h, 105, 3, 3.8), (x, y, z) => {
        const k = 0.62 + 0.38 * (y / h + 0.5);
        return [x * k, y, z * k];
      }),
    );
    w.place("lacquer", leg, [x, 77 + h / 2, z]);
    w.box("lacquer", [x, top - 23, z], [132, 48, 136], 4.6);
    w.box("lacquer", [x, top - 47, z], [111, 7, 112], 2);
    w.box("lacquer", [x, top - 4, z], [146, 10, 150], 2.6);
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
        side * 18 * (z / 120) ** 2 + w * oval(Math.cos(a)),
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

export function lyre(w: Workshop) {
  w.box("lacquer", [0, 639, 440], [306, 35, 111], 6);
  w.box("lacquer", [0, 616, 440], [247, 18, 88], 4);
  for (const side of [-1, 1]) {
    w.box("lacquer", [side * 94, 363, 440], [39, 502, 60], 3.2, [
      0,
      0,
      -side * 0.021,
    ]);
    w.box("lacquer", [side * 99, 603, 440], [46, 14, 65], 3);
    w.box("lacquer", [side * 89, 116, 440], [45, 12, 63], 2);
    w.rod("shadow", [side * 90, 112, 413], [side * 132, 655, 27], 7, 24);
    w.rod("brass", [side * 90, 112, 413], [side * 92, 138, 395], 7.5, 24);
    w.box("lacquer", [side * 132, 652, 30], [46, 10, 46], 3);
  }
  w.box("lyre", [0, 74, 443], [269, 65, 84], 5.5);
  w.box("lacquer", [0, 107, 443], [268, 10, 85], 4);
  w.box("lacquer", [0, 112, 443], [254, 7, 79], 3);
  for (const side of [-1, 0, 1]) {
    const x = side * 69;
    const socket = turned(
      [
        [0, 115],
        [9, 115],
        [9, 116.8],
        [8, 117.6],
        [5.3, 117.6],
        [5.3, 115],
      ],
      30,
    );
    w.place("brass", socket, [x * 0.57, 0, 438]);
    w.rod("leather", [x * 0.57, 115.5, 438], [x * 0.57, 117.1, 438], 5.5, 20);
    w.rod("brass", [x * 0.57, 116, 438], [x * 0.57, 608, 438], 3.25, 18);
    w.rod("gold", [x * 0.57, 116, 438], [x * 0.57, 144, 438], 4.8, 18);
    w.rod("brass", [x * 0.57, 135, 438], [x * 0.57, 141, 438], 6.1, 6);
    w.box("felt", [x, 69, 485], [32, 24, 5], 2);
    w.box("shadow", [x, 69, 486], [26, 19, 5], 1.7);
    w.place("pedal", pedal(side), [x, 0, 484]);
  }
}
