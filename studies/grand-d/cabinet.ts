import { Quaternion, Shape, Vector3 } from "three";
import {
  type Point,
  panel,
  path,
  turned,
  type Workshop,
  type XY,
} from "./workshop";

export const lidPivot: Point = [-725, 956, 0];
const hinges = [-308, 164];
export const leafThickness = 21.6;
export const foldAxis = 987;
export const leafCentre = 965 + leafThickness / 2;
// Joint fit to the four cabinet views of J3049585. The longer rectangular
// front leaf really does overhang the bent side when folded back.
const round = 2.5;
export const aperture = (27.8 * Math.PI) / 180;
export const foldZ = 225;
export const foldPoint = (y: number, z: number, folded: boolean): XY =>
  folded ? [2 * foldAxis - y, 2 * foldZ - z] : [y, z];
export const flapDepth = 604 - foldZ - 2;
export const propBase: Point = [667, 936, 200];
export const socket: Point = [510, 958, 200];
export const propTip = new Vector3(...socket)
  .sub(new Vector3(...lidPivot))
  .applyAxisAngle(new Vector3(0, 0, 1), aperture)
  .add(new Vector3(...lidPivot))
  .toArray();
export const storedTip = new Vector3(...propBase)
  .addScaledVector(
    new Vector3(-0.76, 0.018, -0.65).normalize(),
    new Vector3(...propBase).distanceTo(new Vector3(...propTip)),
  )
  .toArray();
const half = Math.PI / 2;

// Offset along the local normal instead of shrinking the outline around its
// centre. This keeps the laminations parallel even in the concave waist.
const spline = new Shape();
spline.moveTo(-721, 0);
spline.lineTo(-721, -384);
spline.bezierCurveTo(-721, -609, -506, -746, -261, -746);
spline.bezierCurveTo(-17, -746, 117, -647, 253, -451);
spline.bezierCurveTo(381, -266, 375, -157, 574, -62);
spline.bezierCurveTo(669, -16, 721, 13, 721, 123);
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
  const outer = panel(band(1.7, 23, 519), 262, 1.7);
  const { normal, position } = outer.attributes;
  for (let i = 0; i < position.count; i++) {
    if (
      position.getY(i) > 200 &&
      Math.abs(position.getX(i)) > 720.999 &&
      Math.abs(normal.getX(i)) > 0.995
    )
      normal.setXYZ(i, Math.sign(position.getX(i)), 0, 0);
  }
  w.place("lacquer", outer, [0, 830, 0], [half, 0, 0]);
  w.place(
    "lining",
    panel(band(22, 39, 525), 255, 0.7),
    [0, 826, 0],
    [half, 0, 0],
  );
  w.place(
    "lacquer",
    panel(band(1, 39, 526), 5, 0.9),
    [0, 960, 0],
    [half, 0, 0],
  );
  w.place("walnut", panel(band(20, 65, 521), 97, 1), [0, 750, 0], [half, 0, 0]);
  // The keyboard bed is deeper than the tail. End its two skirts in a
  // concave ogee under the rim, visible at the side of the real instrument.
  w.box("lacquer", [0, 669, 452.3], [1358, 84, 602.6], 2.65);
  w.box("lacquer", [0, 704, 743], [1353, 20, 24], 3.1);
  w.box("lacquer", [0, 715, 742], [1299, 3.8, 25], 1.7);
  w.box("lacquer", [0, 632, 455], [1401, 10.5, 579], 3);
  w.box("walnut", [0, 708, 169], [1348, 57, 51], 3.3);
  w.box("shadow", [0, 713, 617], [1332, 5, 199]);

  w.box("lacquer", [0, 956, 548], [1350, 13, 91], 2.7);
  w.box("lacquer", [0, 941, 566], [1350, 19, 53], 4);
  const skirt = new Shape();
  skirt.moveTo(155, 630);
  skirt.lineTo(551, 630);
  skirt.lineTo(551, 717);
  skirt.lineTo(132, 717);
  skirt.lineTo(132, 701);
  skirt.bezierCurveTo(144, 701, 150, 682, 150, 660);
  skirt.lineTo(150, 635);
  skirt.quadraticCurveTo(150, 630, 155, 630);
  const apron = panel(skirt, 44, 2.2);
  // Smooth ogee at each cheek. This is the outer profile, the key blocks
  // fitted between the cheeks and the end naturals are separate components.
  const cheek = new Shape();
  cheek.moveTo(516, 630);
  cheek.lineTo(746, 630);
  cheek.quadraticCurveTo(752, 630, 752, 638);
  cheek.lineTo(752, 743);
  cheek.quadraticCurveTo(752, 764, 729, 764);
  cheek.lineTo(686, 764);
  cheek.bezierCurveTo(613, 764, 579, 801, 579, 877);
  cheek.bezierCurveTo(579, 904, 592, 929, 592, 948);
  cheek.quadraticCurveTo(592, 960, 582, 960);
  cheek.lineTo(516, 960);
  const scroll = panel(cheek, 45, 2.4);
  for (const side of [-1, 1]) {
    w.place("lacquer", apron, [side * 698.72, 0, 0], [0, -half, 0]);
    w.place("lacquer", scroll, [side * 698.5, 0, 0], [0, -half, 0]);
    w.box("lacquer", [side * 646.7, 732, 663], [54.5, 50, 175], 3.2);
    w.box("lacquer", [side * 646.7, 757, 663], [55, 10, 174], 4.6);
    w.box("lacquer", [side * 650, 841, 562], [49, 170, 39], 5);
    w.box("lacquer", [side * 646, 734, 746], [50, 36, 13], 3.4);
  }
  w.box("lacquer", [0, 692, 746], [1285, 4, 14], 1.8);
  w.box("lacquer", [0, 712, 746], [1288, 3, 14], 1.25);
  // Recessed lock with escutcheon in the front rail.
  w.box("shadow", [0, 690, 753.69], [54, 14, 0.32], 0.136);
  w.box("nickel", [0, 690, 754.16], [50, 12, 0.87], 0.41);
  w.box("shadow", [0, 690, 754.77], [21, 3.8, 0.34], 0.16);
  for (const x of [-19, 19]) {
    w.rod("steel", [x, 690, 754.48], [x, 690, 754.91], 1.45, 16);
    w.box("shadow", [x, 690, 754.99], [1.84, 0.27, 0.15], 0, [0, 0, x * 0.112]);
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
    // Mortised into the rim cap. Only the knuckles and the bent end of
    // the removable pin remain visible when the lid is closed.
    w.box("brass", [-701.7, 962.46, z], [38.8, 1.34, 65], 0.54);
    w.rod("brass", [-725, 956, z - 34], [-725, 956, z + 34], 2.96, 32);
    for (const dz of [-26, 0, 26]) {
      w.box("brass", [-722.27, 959.3, z + dz], [2.12, 7.3, 12.42], 0.42);
      w.box("brass", [-720.36, 962.36, z + dz], [5.49, 1.48, 12.42], 0.44);
      w.place("gold", barrel, [-725, 956, z + dz], [half, 0, 0]);
    }
    for (const dz of [-21, 21])
      for (const x of [-711, -692]) {
        w.rod("castShade", [x, 962.7, z + dz], [x, 963.2, z + dz], 3.71, 24);
        w.rod("gold", [x, 963.14, z + dz], [x, 963.49, z + dz], 3.22, 28);
        w.box("shadow", [x, 963.53, z + dz], [5.12, 0.14, 0.56], 0, [
          0,
          (x + dz) * 0.317,
          0,
        ]);
      }
    const a: Point = [-725, 956, z + 33],
      b: Point = [-725, 956, z + 38.5],
      c: Point = [-725, 954.5, z + 41.35],
      d: Point = [-725, 948.47, z + 44.13];
    w.rod("gold", a, b, 2.38, 20);
    w.rod("gold", b, c, 2.38, 20);
    w.rod("gold", c, d, 2.38, 20);
  }
  for (const x of [-656, 656]) w.box("felt", [x, 941, 365], [14, 2, 248], 0.6);
}

export function cover(w: Workshop, open: boolean) {
  // Rotation of both leaves is about the same bass-side hinge. The front
  // flap doubles back over the rear leaf before the instrument opens.
  w.place(
    "lid",
    panel(path(contour(-6.5, foldZ - 4)), leafThickness, 2.5),
    [0, leafCentre, 0],
    [half, 0, 0],
  );
  w.box(
    "lid",
    [0, ...foldPoint(leafCentre, foldZ + flapDepth / 2 + 2, open)],
    [1458, leafThickness, flapDepth],
    round,
  );
  // Both piano-hinge leaves are let into the vertical end grain.
  // The front strap and all of its screws travel around the same pin.
  for (const moving of [false, true]) {
    const flipped = moving && open;
    const edge = (x: number, offset: number): Point => [
      x,
      ...foldPoint(978.7, foldZ + (moving ? 1 : -1) * offset, flipped),
    ];
    w.box("brass", edge(0, 1.64), [1430, 14.4, 1.71], 0.57);
    for (let x = -690; x <= 690; x += 46) {
      w.rod("gold", edge(x, 1.18), edge(x, 0.48), 2.62, 20);
      w.box("castShade", edge(x, 0.43), [3.1, 0.42, 0.12], 0, [
        0,
        0,
        x * 0.112,
      ]);
    }
  }
  for (let i = 0; i < 78; i++) {
    const x = (i - 39) * 18;
    w.rod(
      i % 2 ? "brass" : "gold",
      [x, foldAxis, foldZ],
      [x + 17.52, foldAxis, foldZ],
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
    w.box("brass", [-705, 964.7, z], [42, 1.46, 65], 0.68);
    for (const dz of [-13, 13]) {
      w.box("brass", [-724.55, 961, z + dz], [3.1, 7, 12.5], 0.55);
      w.place("brass", barrel, [-725, 956, z + dz], [half, 0, 0]);
    }
    for (const dz of [-19, 19]) {
      w.rod("gold", [-698, 965, z + dz], [-698, 963.84, z + dz], 3.2);
      w.box("shadow", [-698, 963.77, z + dz], [4, 0.16, 0.5]);
    }
  }
  // Wooden prop cup and retaining lip. A second, empty cup takes the
  // short prop on instruments fitted with a half stick.
  w.rod("lacquer", [510, 965, 200], socket, 24, 44);
  w.place(
    "lacquer",
    turned(
      [
        [12, 957],
        [14, 950],
        [21, 951],
        [24, 958],
        [12, 957],
      ],
      44,
    ),
    [510, 0, 200],
  );
  w.rod("lacquer", [658, 965, 186], [658, 955, 186], 19, 36);
  w.place(
    "lacquer",
    turned(
      [
        [8, 955],
        [10, 952],
        [16, 952],
        [19, 955],
        [8, 955],
      ],
      32,
    ),
    [658, 0, 186],
  );
  w.rod("gold", socket, [510, 956, 200], 12, 40);
  for (const [x, z] of [
    [-650, -465],
    [0, -637],
    [681, 164],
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
  w.box("brass", [667, 918, 200], [49, 24, 51], 3);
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
    panel(shape, 16, 2.7),
    [0, 949, 461],
    [open ? -0.305 : -half, 0, 0],
    [1, 1.077, 1],
  );
  // Return under the stand. The two folding stays are let into the rear
  // edge. A short bullnose catches the overhead strip in the interior view.
  w.box("lacquer", [0, 935.5, 474], [1352, 14, 127], 2.45);
  w.box("lacquer", [0, 933, 412], [1347, 14, 10.5], 4.8);
  w.box("lacquer", [0, 942, 417], [1347, 3.9, 14], 1.87);
  for (const x of [-593, -201, 201, 593]) {
    w.rod("shadow", [x, 943.8, 417], [x, 944, 417], 3.71, 20);
    w.rod("nickel", [x, 943.91, 417], [x, 944.29, 417], 2.96, 24);
    w.box("shadow", [x, 944.33, 417], [4.3, 0.16, 0.67], 0, [0, x * 0.111, 0]);
  }
  w.box("lacquer", [0, 952, 509], [884, 18, 59], 4);
  w.box("leather", [0, 961, 507], [855, 2, 43], 0.8);
  w.box("lacquer", [0, 959, 534], [878, 7, 10], 2.9);
  for (const x of [-306, 306]) {
    w.rod("brass", [x - 28, 949, 470], [x + 28, 949, 470], 3.5);
    for (const dx of [-17, 17])
      w.rod("gold", [x + dx, 949, 470], [x + dx + 5, 949, 470], 3.86);
    w.box("brass", [x, 945, 464], [52, 2, 18], 0.9);
    if (open) {
      w.box("lacquer", [x, 941, 392], [24, 9, 147], 2);
      w.rod("gold", [x - 12, 948, 374], [x + 12, 948, 374], 5);
      w.box("lacquer", [x, 996, 439], [34, 112, 5], 1.9, [-0.305, 0, 0]);
      w.box("brass", [x, 1037, 423], [26, 18, 4], 1.5, [-0.305, 0, 0]);
      w.rod("brass", [x - 14, 1037, 422], [x + 14, 1037, 422], 4);
      w.rod("brass", [x, 947, 374], [x, 1037, 422], 4);
      for (let i = 0; i < 5; i++) {
        w.box("castShade", [x, 944.9, 309 + i * 16.2], [11, 1.6, 5.2], 0.6);
        w.box("gold", [x, 946, 309 + i * 16.2 - 3.1], [14, 2.3, 1.8], 0.75);
      }
      w.box("brass", [x, 943, 359], [18, 6, 137], 1);
    }
  }
}
