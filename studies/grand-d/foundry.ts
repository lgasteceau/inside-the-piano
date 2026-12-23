import {
  BufferGeometry,
  CatmullRomCurve3,
  Float32BufferAttribute,
  Shape,
  TubeGeometry,
  Vector3,
} from "three";
import { ribs as reference } from "../grand/ribs";
import {
  bend,
  hole,
  panel,
  path,
  turned,
  type Workshop,
  type XY,
} from "./workshop";

// Retain the r188 scale breaks. On the observed piano the diagonal runs
// farther up the bass fan before it seats. A second web forks to the rim.
export const ribs: typeof reference = [
  reference[0],
  {
    width: 23,
    stations: [
      [-240, 913, 348],
      [-233, 915, 228],
      [-141, 916, 12],
      [-53, 915, -216],
      [19, 915, -390],
      [36, 913, -455],
      [32, 860, -523],
    ],
  },
  {
    width: 17.2,
    stations: [
      [206, 904, 348],
      [171.35, 904, 231],
      [185, 903, 103],
      [183, 905, -13],
      [183, 896, -96],
      [194, 871, -196],
      [228, 857, -244],
      [267, 853, -263],
    ],
  },
  {
    width: 16,
    stations: [
      [454, 902, 348],
      [434, 899, 250],
      [465, 903, 170],
      [487, 903, 101],
      [473, 898, 52],
      [458, 881, 17],
      [464, 856, -3],
      [471, 853, -25],
    ],
  },
];

// A drafted throat, two tangential shoulders, a bright bead and a broad
// cove fading into the plate. The soundboard is visible through the bore.
export function portsAndFillets(w: Workshop, ports: XY[]) {
  // One continuous section including the throat, with the crown running
  // from outside to inside. Separate cylinders caused fighting on the
  // tapered inner wall and a black seam at grazing camera angles.
  const lip = turned(
    [
      [31.9, 842],
      [33.3, 844.8],
      [34.5, 864],
      [45.7, 865.1],
      [48.2, 867.35],
      [47.1, 867.48],
      [46.37, 867.57],
      [44.25, 867.89],
      [42.08, 868.53],
      [40.6, 869.34],
      [38.8, 870.85],
      [37.22, 872.68],
      [36.21, 874.26],
      [35.81, 874.81],
      [35.2, 875.45],
      [34.6, 875.72],
      [33.05, 875.7],
      [31.85, 875.39],
      [31.1, 874.8],
      [30.6, 873.8],
      [30.09, 871.6],
      [30.06, 867],
      [30.26, 849],
      [30.64, 843],
      [31.28, 842.27],
      [31.9, 842],
    ],
    88,
  );
  for (const [x, z] of ports) w.place("cast", lip, [x, 0, z]);
  // Drawn moulding along the inside edge of the large treble window.
  const ledge = new CatmullRomCurve3(
    [
      [-327, -597],
      [-210, -580],
      [-93, -523],
      [33, -434],
      [122, -362],
      [151, -312],
      [138, -276],
      [94, -255],
      [39, -239],
      [15, -210],
      [92, -151],
      [192, -105],
      [261, -54],
      [421, 44],
      [548, 114],
      [595, 138],
    ].map(([x, z]) => new Vector3(x, 867.18, z)),
  );
  w.place("cast", new TubeGeometry(ledge, 164, 1.63, 9, false));
}

// A slotted bolt with a recessed driver socket, rolled washer and radiused
// cast seat. The slot is cut through the face rather than drawn over it.
export function fasteners(w: Workshop) {
  const plinth = turned(
    [
      [0, -2.4],
      [15.42, -2.4],
      [15.08, -1.23],
      [14.93, -0.33],
      [14.6, 0.33],
      [13.84, 0.85],
      [13, 1.58],
      [12.25, 3.54],
      [11.71, 4.14],
      [10.78, 4.53],
      [0, 4.53],
    ],
    36,
  );
  const washer = turned(
    [
      [7.3, 4.48],
      [10.15, 4.48],
      [10.48, 4.68],
      [10.33, 5.49],
      [9.83, 5.8],
      [7.3, 5.8],
      [7.3, 4.48],
    ],
    32,
  );
  const shoulder = turned(
    [
      [0, 5.69],
      [7.58, 5.69],
      [7.93, 6.12],
      [7.93, 7.23],
      [7.56, 7.52],
      [0, 7.52],
    ],
    32,
  );
  const sides = Array.from(
    { length: 6 },
    (_, i): XY => [
      8.31 * Math.sin((i * Math.PI) / 3),
      8.31 * Math.cos((i * Math.PI) / 3),
    ],
  );
  const hex = path(sides);
  hex.holes.push(
    hole([
      [-5.66, -1.19],
      [5.66, -1.19],
      [5.66, 1.19],
      [-5.66, 1.19],
    ]),
  );
  // Doming the polished face keeps the reflected strip moving even when
  // the top of a bolt is almost parallel to the virtual softbox.
  const nut = bend(panel(hex, 4.68, 0.52, 4), (x, y, z) => [
    x,
    y,
    z - 0.43 * (1 - (Math.hypot(x, y) / 8.31) ** 2) * Math.max(0, -z / 2.34),
  ]);
  return (x: number, y: number, z: number) => {
    const theta = Math.sin(x * 0.49 + z * 0.016) * 6.26;
    w.place("cast", plinth, [x, y, z]);
    w.place("steel", washer, [x, y, z]);
    w.place("castShade", shoulder, [x, y, z]);
    w.place("pinTop", nut, [x, y + 9.28, z], [Math.PI / 2, 0, theta]);
    w.box("shadow", [x, y + 8.07, z], [12, 0.62, 3.17], 0.25, [0, -theta, 0]);
  };
}

// A spreading foot blends the rib's inclined web into the lower moulding.
export function rootFillet(
  w: Workshop,
  x: number,
  z: number,
  yaw: number,
  width: number,
) {
  const foot = w.shape("web-foot", () =>
    turned(
      [
        [0, -4],
        [1.2, -4],
        [1.22, -0.28],
        [1.16, 0.41],
        [1.01, 1.02],
        [0.89, 2.52],
        [0.79, 4.81],
        [0.699, 9.21],
        [0.64, 13.4],
        [0.59, 14.01],
        [0.55, 14.43],
        [0, 14.52],
      ],
      42,
    ),
  );
  w.place("cast", foot, [x, 867.35, z], [0, yaw, 0], [width, 1, 25]);
}

// A triangulator can span most of a long web with a single triangle. Split
// faces at each height station before bending the tails. Otherwise the web
// sags through the bass strings even if all its outline vertices clear them.
function stations(face: BufferGeometry) {
  const coords = face.attributes.position;
  const triangles = face.index;
  if (!triangles) throw Error("Expected an indexed casting");
  const vertices: number[] = [];
  function append(loop: Vector3[]) {
    for (let i = 1; i < loop.length - 1; i++) {
      for (const point of [loop[0], loop[i], loop[i + 1]])
        vertices.push(point.x, point.y, point.z);
    }
  }
  for (let i = 0; i < triangles.count; i += 3) {
    let high = [0, 1, 2].map((j) =>
      new Vector3().fromBufferAttribute(coords, triangles.getX(i + j)),
    );
    const lo = Math.min(...high.map((v) => v.y));
    const hi = Math.max(...high.map((v) => v.y));
    for (let y = -620; y <= -440 && y < hi; y += 10) {
      if (y <= lo) continue;
      const low: Vector3[] = [],
        next: Vector3[] = [];
      for (let j = 0; j < high.length; j++) {
        const a = high[j],
          b = high[(j + 1) % high.length];
        if (a.y <= y) low.push(a);
        if (a.y >= y) next.push(a);
        if ((a.y - y) * (b.y - y) < 0) {
          const q = a.clone().lerp(b, (y - a.y) / (b.y - a.y));
          q.y = y;
          low.push(q);
          next.push(q);
        }
      }
      append(low);
      high = next;
    }
    append(high);
  }
  face.dispose();
  const result = new BufferGeometry();
  result.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  return result;
}

// Two load-bearing webs and the oblique crosspiece share one casting.
// The two crotches have tangent arcs. Continuity of the upper face is
// important in a moving reflection. Only the tails descend onto their seats.
export function bassWeb() {
  const s = new Shape();
  s.moveTo(-655, 348);
  s.bezierCurveTo(-651, 250, -665, 184, -548, -124);
  s.bezierCurveTo(-524, -188, -355, -571, -327, -618);
  s.quadraticCurveTo(-317, -634, -301, -617);
  s.bezierCurveTo(-323, -564, -377, -471, -410, -382);
  s.bezierCurveTo(-426, -339, -383, -201, -354, -114);
  s.bezierCurveTo(-331, -44, -268, 146, -238, 162);
  s.bezierCurveTo(-221, 170, -216, 157, -208, 142);
  s.bezierCurveTo(-170, 57, -116, -104, -64, -219);
  s.bezierCurveTo(-15, -329, 31, -422, 22, -522);
  s.quadraticCurveTo(32, -537, 43, -522);
  s.bezierCurveTo(58, -411, -10, -283, -49, -213);
  s.bezierCurveTo(-103, -101, -146, 47, -214, 201);
  s.bezierCurveTo(-237, 252, -227, 305, -227, 348);
  s.lineTo(-253, 348);
  s.bezierCurveTo(-250, 239, -246, 206, -267, 166);
  s.bezierCurveTo(-291, 118, -346, -32, -368, -108);
  s.bezierCurveTo(-383, -161, -414, -284, -435, -290);
  s.bezierCurveTo(-451, -296, -497, -179, -532, -118);
  s.bezierCurveTo(-641, 159, -621, 246, -631, 348);
  s.closePath();
  const ease = (t: number) => {
    const u = Math.min(1, Math.max(0, t));
    return u * u * (3 - 2 * u);
  };
  return bend(stations(panel(s, 19.5, 2.96, 5)), (x, z, depth) => {
    const drop = x < -240 ? ease((-z - 502) / 118) : ease((-z - 454) / 70);
    const rise = 2.14 * ease((330 - z) / 245);
    return [x, z, depth + 56 * drop - rise];
  });
}
export function gussets(w: Workshop) {
  w.place("cast", bassWeb(), [0, 924.25, 0], [Math.PI / 2, 0, 0]);
  const shoulder = new Shape();
  shoulder.moveTo(-45, 0);
  shoulder.quadraticCurveTo(-11, -1, -10, -34);
  shoulder.lineTo(9, -34);
  shoulder.quadraticCurveTo(13, -1, 42, 0);
  shoulder.lineTo(37, 6);
  shoulder.lineTo(-39, 6);
  const shoe = panel(shoulder, 15, 2.7);
  for (const x of [206, 454])
    w.place("cast", shoe, [x, 924.5, 338], [Math.PI / 2, 0, 0]);
}
