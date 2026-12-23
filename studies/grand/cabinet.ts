import { Quaternion, Shape, Vector3 } from "three";
import {
  panel,
  path,
  turned,
  type Workshop,
  type XY,
  type Point,
} from "./workshop";

export const lidPivot: Point = [-725, 956, 0];
const hinges = [-312, 134];
// Match the approximate 1.75 m open height reported on a GB1-K Silent.
// The outermost point is the rounded corner of the folded front leaf.
const round = 2.5;
const reach = 729 - round - lidPivot[0],
  rise = 1004 + 11 - round - lidPivot[1];
export const aperture =
  Math.asin((1750 - lidPivot[1] - round) / Math.hypot(reach, rise)) -
  Math.atan2(rise, reach);
export const foldZ = 326;
export const flapDepth = 580 - foldZ - 2;
export const propBase: Point = [659, 936, 165];
const socket: Point = [586, 958, 165];
export const propTip = new Vector3(...socket)
  .sub(new Vector3(...lidPivot))
  .applyAxisAngle(new Vector3(0, 0, 1), aperture)
  .add(new Vector3(...lidPivot))
  .toArray();
export const storedTip = new Vector3(...propBase)
  .addScaledVector(
    new Vector3(-0.76, 0.022, -0.65).normalize(),
    new Vector3(...propBase).distanceTo(new Vector3(...propTip)),
  )
  .toArray();
const half = Math.PI / 2;

// Offset along the local normal instead of shrinking the outline around its
// centre. This keeps the laminations parallel even in the concave waist.
const spline = new Shape();
spline.moveTo(-721, 0);
spline.lineTo(-721, -384);
spline.bezierCurveTo(-721, -619, -582, -746, -314, -746);
spline.bezierCurveTo(-24, -746, 142, -656, 263, -453);
spline.bezierCurveTo(376, -264, 362, -145, 545, -55);
spline.bezierCurveTo(675, 9, 721, 60, 721, 211);
const line = spline.getPoints(48);
export function contour(offset: number, front: number): XY[] {
  const side = line.map(({ x, y }, i): XY => {
    const a = line[Math.max(0, i - 1)],
      b = line[Math.min(i + 1, line.length - 1)];
    const dx = b.x - a.x,
      dz = b.y - a.y,
      len = Math.hypot(dx, dz);
    return [x - (dz * offset) / len, y + (dx * offset) / len];
  });
  return [[-721 + offset, front], ...side, [721 - offset, front]];
}
export function band(outer: number, inner: number, front: number) {
  return path([...contour(outer, front), ...contour(inner, front).reverse()]);
}
export function shell(w: Workshop) {
  // Black outer rim, maple liner, cap, and stepped bed.
  const outer = panel(band(1.7, 23, 519), 306, 1.7);
  const { normal, position } = outer.attributes;
  for (let i = 0; i < position.count; i++) {
    if (
      position.getY(i) > 200 &&
      Math.abs(position.getX(i)) > 720.999 &&
      Math.abs(normal.getX(i)) > 0.995
    )
      normal.setXYZ(i, Math.sign(position.getX(i)), 0, 0);
  }
  w.place("lacquer", outer, [0, 808, 0], [half, 0, 0]);
  w.place(
    "lining",
    panel(band(22, 39, 525), 259, 0.7),
    [0, 826, 0],
    [half, 0, 0],
  );
  w.place(
    "lacquer",
    panel(band(1, 39, 526), 5, 0.9),
    [0, 960, 0],
    [half, 0, 0],
  );
  w.place(
    "walnut",
    panel(band(20, 65, 521), 103, 1),
    [0, 747, 0],
    [half, 0, 0],
  );
  w.box("lacquer", [0, 683, 532], [1356, 56, 446], 3.2);
  // Underbeam for the two lyre braces, joined to the bed and rim laminations.
  w.box("walnut", [-30, 689, 52], [1322, 70, 62], 4);
  w.box("lacquer", [-30, 657, 52], [1324, 7, 63], 2);
  w.box("lacquer", [0, 709, 741], [1271, 13, 28], 3);
  w.box("shadow", [0, 713, 617], [1332, 5, 199]);
  w.box("lacquer", [0, 855, 508], [1375, 208, 37], 2);
  w.box("lacquer", [0, 956, 537], [1350, 13, 67], 2.7);
  w.box("lacquer", [0, 941, 555], [1350, 19, 30], 4);
  // Side profile lies in (z,y), extruded along X.
  const cheek = new Shape();
  cheek.moveTo(516, 657.4);
  cheek.lineTo(737, 658);
  cheek.quadraticCurveTo(752, 658, 752, 675);
  cheek.lineTo(752, 756);
  cheek.quadraticCurveTo(752, 785, 724, 785);
  cheek.lineTo(678, 785);
  cheek.bezierCurveTo(616, 785, 578, 836, 578, 903);
  cheek.lineTo(578, 944);
  cheek.quadraticCurveTo(578, 960, 562, 960);
  cheek.lineTo(516, 960);
  const scroll = panel(cheek, 45, 2.4);
  for (const side of [-1, 1]) {
    w.place("lacquer", scroll, [side * 698.5, 0, 0], [0, -half, 0]);
    w.box("lacquer", [side * 646.7, 747, 663], [54.5, 70, 176], 4);
    w.box("lacquer", [side * 646.7, 778, 661], [55, 9, 169], 3.8);
    w.box("lacquer", [side * 650, 842, 562], [49, 170, 39], 5);
  }
  // The bass-side pin sits below the lid lip. Odd knuckles are fixed, the
  // other pair belongs to the moving upper leaf.
  const barrel = turned(
    [
      [0, -6.3],
      [4.3, -6.3],
      [4.92, -5.7],
      [4.92, 5.7],
      [4.32, 6.3],
      [0, 6.3],
    ],
    32,
  );
  for (const z of hinges) {
    w.box("brass", [-722.45, 935.5, z], [3.1, 35, 65], 1.48);
    w.rod("brass", [-725, 956, z - 34], [-725, 956, z + 34], 2.96, 32);
    for (const dz of [-26, 0, 26]) {
      w.box("brass", [-722.5, 954, z + dz], [3, 9, 12.5], 0.58);
      w.place("gold", barrel, [-725, 956, z + dz], [half, 0, 0]);
    }
    for (const dz of [-21, 21])
      for (const y of [926, 944]) {
        w.rod("castShade", [-723.9, y, z + dz], [-724.19, y, z + dz], 3.9, 24);
        w.rod("gold", [-724.18, y, z + dz], [-724.68, y, z + dz], 3.25, 28);
        w.box("shadow", [-724.75, y, z + dz], [0.23, 0.7, 5.2], 0, [
          (y + dz) * 0.32,
          0,
          0,
        ]);
      }
  }
  for (const x of [-656, 656]) w.box("felt", [x, 941, 365], [14, 2, 248], 0.6);
}

export function cover(w: Workshop, open: boolean) {
  // Rotation of both leaves is about the same bass-side hinge. The front
  // flap doubles back over the rear leaf before the instrument opens.
  w.place(
    "lid",
    panel(path(contour(-6.5, foldZ - 4)), 22, 2.5),
    [0, 976, 0],
    [half, 0, 0],
  );
  w.box(
    "lid",
    [0, open ? 1004 : 976, foldZ + (open ? -1 : 1) * (flapDepth / 2 + 2)],
    [1458, 22, flapDepth],
    round,
  );
  w.box("brass", [0, 986, foldZ - 6], [1420, 1.8, 11], 0.6);
  for (let i = 0; i < 78; i++) {
    const x = (i - 39) * 18;
    w.rod(
      i % 2 ? "brass" : "gold",
      [x, 987, foldZ],
      [x + 17.8, 987, foldZ],
      3,
      18,
    );
  }
  const barrel = turned(
    [
      [0, -6.3],
      [4.3, -6.3],
      [4.92, -5.7],
      [4.92, 5.7],
      [4.32, 6.3],
      [0, 6.3],
    ],
    32,
  );
  for (const z of hinges) {
    w.box("brass", [-705, 964, z], [42, 2, 65], 0.9);
    for (const dz of [-13, 13]) {
      w.box("brass", [-724.55, 961, z + dz], [3.1, 7, 12.5], 0.55);
      w.place("brass", barrel, [-725, 956, z + dz], [half, 0, 0]);
    }
    for (const dz of [-19, 19]) {
      w.rod("gold", [-698, 965, z + dz], [-698, 962, z + dz], 3.2);
      w.box("shadow", [-698, 961.8, z + dz], [4, 0.5, 0.5]);
    }
  }
  w.rod("lacquer", [586, 965, 165], socket, 26, 48);
  w.rod("gold", socket, [586, 956, 165], 15, 40);
  for (const [x, z] of [
    [-650, -465],
    [0, -637],
    [681, 200],
    [393, -106],
  ]) {
    w.rod("shadow", [x, 966, z], [x, 962.5, z], 9);
  }
}
export function prop(w: Workshop, open: boolean) {
  const base = new Vector3(...propBase);
  const delta = new Vector3(...(open ? propTip : storedTip)).sub(base);
  const length = delta.length();
  const q = new Quaternion().setFromUnitVectors(
    new Vector3(0, 1, 0),
    delta.normalize(),
  );
  w.box("brass", [659, 918, 165], [49, 24, 51], 3);
  // The clevis swivels about its vertical socket when the prop is stowed.
  const axis = new Vector3(-delta.z, 0, delta.x).normalize();
  const yaw = Math.atan2(axis.x, axis.z);
  const at = (d: number) => base.clone().addScaledVector(axis, d).toArray();
  w.rod("gold", at(-18), at(18), 6, 24);
  for (const side of [-1, 1]) {
    w.box("brass", at(16 * side), [25, 22, 4], 1.7, [0, yaw, 0]);
    w.rod("gold", at(17 * side), at(20 * side), 7, 24);
    w.box("shadow", at(20.1 * side), [8, 1, 0.28], 0, [0, yaw, 0]);
  }
  w.place(
    "lacquer",
    turned([
      [0, -10],
      [10, -10],
      [13, 0],
      [13, 42],
      [11, 85],
      [8.8, length - 19],
      [7, length - 3],
      [4, length],
      [0, length],
    ]),
    propBase,
    q,
  );
  w.place(
    "brass",
    turned([
      [0, 19],
      [13.2, 19],
      [13.2, 26],
      [0, 26],
    ]),
    propBase,
    q,
  );
}

export function desk(w: Workshop, open: boolean) {
  const shape = new Shape();
  shape.moveTo(-403, 0);
  shape.lineTo(403, 0);
  shape.bezierCurveTo(388, 44, 381, 74, 393, 125);
  shape.bezierCurveTo(400, 163, 383, 181, 345, 181);
  shape.lineTo(-345, 181);
  shape.bezierCurveTo(-383, 181, -400, 163, -393, 125);
  shape.bezierCurveTo(-381, 74, -388, 44, -403, 0);
  w.place(
    "lacquer",
    panel(shape, 15, 2.4),
    [0, 949, 469],
    [open ? -0.285 : -half, 0, 0],
  );
  w.box("lacquer", [0, 936, 490], [1352, 13, 95], 2);
  w.box("lacquer", [0, 952, 509], [884, 18, 59], 4);
  w.box("leather", [0, 961, 507], [855, 2, 43], 0.8);
  w.box("lacquer", [0, 959, 534], [878, 7, 10], 2.9);
  for (const x of [-306, 306]) {
    w.rod("brass", [x - 28, 949, 477], [x + 28, 949, 477], 4);
    if (open) {
      w.box("lacquer", [x, 941, 392], [24, 9, 147], 2);
      w.rod("gold", [x - 12, 948, 374], [x + 12, 948, 374], 5);
      w.rod("brass", [x, 947, 374], [x, 1037, 444], 4);
      w.box("brass", [x, 943, 359], [18, 6, 137], 1);
    }
  }
}
