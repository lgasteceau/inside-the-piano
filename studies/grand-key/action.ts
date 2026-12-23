import { Shape } from "three";
import type { Point, Workshop } from "../grand-d/workshop";
import { at, axle, bearing, cheek, screw, spring } from "./keywork";
import {
  button,
  centre,
  drop,
  dropRadius,
  jack,
  jackRadius,
  jackTip,
  knuckle,
  repetition,
  restAngle,
  rollerRadius,
  tangent,
  tender,
  turn,
  wippen,
  x,
  type ZY,
} from "./motion";

// The head is constructed in its striking position. The wool and the
// red underfelt are two bent U sections around a turned wooden moulding.
export function hammer(w: Workshop) {
  const a = tangent;
  function wrap(
    outer: number,
    inner: number,
    thickness: number,
    f: "felt" | "wool",
  ) {
    const s = new Shape();
    const arc = (r: number, mirror: number) => {
      const y = a - 15.35;
      s.bezierCurveTo(
        312 + mirror * r,
        y + 0.79 * r,
        312 + mirror * 0.57 * r,
        y + r,
        312,
        y + r,
      );
      s.bezierCurveTo(
        312 - mirror * 0.57 * r,
        y + r,
        312 - mirror * r,
        y + 0.79 * r,
        312 - mirror * r,
        y,
      );
    };
    s.moveTo(312 + outer * 0.48, 837.6);
    s.bezierCurveTo(
      312 + outer * 0.67,
      845,
      312 + outer,
      862,
      312 + outer,
      a - 15.35,
    );
    arc(outer, 1);
    s.bezierCurveTo(
      312 - outer,
      863,
      312 - outer * 0.62,
      843,
      312 - outer * 0.48,
      837.6,
    );
    s.lineTo(312 - inner * 0.46, 837.6);
    s.bezierCurveTo(
      312 - inner * 0.63,
      846,
      312 - inner,
      864,
      312 - inner,
      a - 15.35,
    );
    arc(inner, -1);
    s.bezierCurveTo(
      312 + inner,
      862,
      312 + inner * 0.63,
      845,
      312 + inner * 0.46,
      837.6,
    );
    s.closePath();
    cheek(w, f, s, thickness, 0.25);
  }
  wrap(15.1, 8.35, 10.36, "wool");
  wrap(8.63, 6.53, 10.14, "felt");
  const s = new Shape();
  s.moveTo(309.43, 810);
  s.quadraticCurveTo(309.2, 832, 305.6, 869.6);
  s.bezierCurveTo(305.2, 881.5, 318.8, 881.5, 318.4, 869.6);
  s.quadraticCurveTo(314.8, 833, 314.57, 810);
  s.bezierCurveTo(314.57, 806.57, 309.43, 806.57, 309.43, 810);
  cheek(w, "maple", s, 9.42, 0.23);
  w.rod("maple", at(centre), at([303, 847.85]), 2.82, 20);
  w.rod("walnut", at([302.8, 847.93]), at([304, 847.56]), 2.72, 24);
  const root = turn([427.4, 802], centre, -restAngle);
  w.rod("maple", at(centre), at(root), 3.51, 20);
  axle(w, centre, 7.8, 3.8, "maple");
  const roll = turn(knuckle, centre, -restAngle);
  const core = [
    [427, 802],
    [433, 802],
    [432.25, 791.6],
    [427.7, 791.6],
  ] as ZY[];
  cheek(
    w,
    "walnut",
    core.map((p) => turn(p, centre, -restAngle)),
    7.8,
    0.26,
  );
  axle(w, roll, 10.4, rollerRadius, "bassCut");
  axle(w, roll, 10.5, 4.79, "wool");
  axle(w, roll, 10.58, 2.77, "walnut");
  axle(w, roll, 10.61, 1.36, "maple");
  for (const [z, y] of [
    [304, 841.5],
    [319.25, 841.5],
  ]) {
    axle(w, [z + (z < 312 ? 1.63 : -1.63), y], 10.49, 0.62, "nickel");
  }
}

export function lever(w: Workshop) {
  cheek(
    w,
    "maple",
    [
      [346.8, 754.4],
      [358, 754],
      [373, 756.8],
      [384, 755.35],
      [392, 750.45],
      [409.7, 750.45],
      [413, 754.4],
      [419.85, 750.66],
      [419.81, 757.96],
      [409, 761.8],
      [392.1, 761.9],
      [385, 761.52],
      [379, 760.1],
      [369, 759.37],
      [356, 760.82],
      [346.8, 761.6],
    ],
    8.1,
    0.53,
  );
  // Forked bearings leave a clear mortise for the two moving members.
  for (const side of [-1, 1]) {
    cheek(
      w,
      "maple",
      [
        [412, 754.3],
        [422, 749.8],
        [427.88, 750.16],
        [428.18, 754.7],
        [426.7, 756.53],
        [411, 761.21],
      ],
      1.73,
      0.46,
      x + side * 3.59,
    );
    cheek(
      w,
      "maple",
      [
        [373, 758.1],
        [387, 756.43],
        [384.5, 768.97],
        [382.3, 772.48],
        [379.5, 772.37],
        [377, 765.61],
      ],
      1.56,
      0.36,
      x + side * 4.43,
    );
  }
  w.box("wool", [x, 749.3, 400.8], [9.1, 2.6, 17.8], 0.52);
  w.box("walnut", [x, 751, 400.8], [8.95, 1.53, 18.3], 0.29);
  bearing(w, wippen);
  bearing(w, jack);
  bearing(w, repetition, 10.81);
  // Jack stop and adjustable rest button.
  w.box("maple", [x, 765.74, 402], [5.5, 9.78, 5.25], 0.57, [0.082, 0, 0]);
  w.rod("steel", [x, 768.9, 401.3], [x, 769.4, 423], 0.71);
  w.rod("bassCut", [x, 769.29, 421.45], [x, 769.4, 423.3], 3.24, 24);
  w.rod("wool", [x, 769.32, 423], [x, 769.37, 424.9], 3.04, 24);
  axle(w, [401.5, 769.3], 5.78, 1.13, "gold");
}

export function fly(w: Workshop) {
  const [zt, yt] = jackTip;
  cheek(
    w,
    "maple",
    [
      [423.9, 751],
      [428.1, 750.9],
      [430.2, 754.25],
      [431.6, 755.4],
      [432.55, 757.1],
      [430.2, 758.22],
      [428.28, 758.12],
      [zt + 1.23, yt - 0.35],
      [zt - 1.28, yt - 0.35],
      [424, 759.3],
    ],
    4.82,
    0.29,
  );
  axle(w, jackTip, 4.96, jackRadius, "walnut");
  // The toe and button sit laterally outside the narrow shank.
  axle(w, tender, 3.8, 1.65, "maple", x + 3.74);
  axle(w, tender, 2.4, 1.75, "leather", x + 4.73);
  axle(w, [426.45, 760.2], 5.46, 0.74, "brass");
}

export function fork(w: Workshop) {
  const [z, y] = repetition;
  // The upper face is 2.25 mm above the pivot. A through-slot lets
  // the jack clear the roller between the unsupported fork tips.
  const pr = (a: number, b: number): ZY => [z + a, y + b];
  cheek(
    w,
    "maple",
    [
      pr(-19.1, 1.93),
      pr(-17.7, -2.01),
      pr(-6.1, -3.35),
      pr(5.3, -4.17),
      pr(18, -2.36),
      pr(30.2, -2.7),
      pr(30.2, 1.93),
    ],
    5.77,
    0.32,
  );
  for (const side of [-1, 1]) {
    const axis = x + side * 3.86;
    cheek(
      w,
      "maple",
      [
        pr(29, -2.55),
        pr(35, -2.85),
        pr(42.4, -1.62),
        pr(63.91, -1.9),
        pr(65.54, 0.85),
        pr(38, 0.92),
        pr(33, 1.93),
        pr(29, 1.93),
      ],
      1.89,
      0.23,
      axis,
    );
    w.box("leather", [axis, y + 1.54, z + 52.1], [2.1, 1.42, 26.32], 0.26);
  }
  // Adjustment and hand-formed repetition spring.
  w.rod("steel", [x, y - 4.58, z - 13], [x, y + 3.8, z - 13], 0.69);
  w.rod("gold", [x, y + 2.18, z - 13], [x, y + 3.66, z - 13], 1.87);
  w.box("felt", [x, y - 3.23, z - 13], [5.63, 1.82, 5.64], 0.6);
  const coil: Point[] = [
    [x - 3.12, y - 0.25, z - 15],
    [x - 3.21, y - 3.47, z - 5],
  ];
  for (let j = 0; j <= 40; j++) {
    const a = (j * Math.PI) / 5;
    coil.push([
      x + (j - 20) * 0.158,
      y - 3.58 * Math.cos(a),
      z + 3.58 * Math.sin(a),
    ]);
  }
  coil.push(
    [x + 3.22, y - 4.4, z + 5.64],
    [x + 3.12, y - 3.6, z + 16],
    [x + 2.35, y - 2.34, z + 19],
  );
  spring(w, coil, 0.31);
}

export function rails(w: Workshop) {
  // Exposed sample flanges carry both pin centres and the regulating rail.
  for (const side of [-1, 1]) {
    const atx = x + side * 4.86;
    cheek(
      w,
      "maple",
      [
        [347, 758],
        [341, 751.3],
        [338.4, 748],
        [341, 745.5],
        [350, 748],
        [353.3, 756.5],
        [351.5, 760.2],
      ],
      1.54,
      0.31,
      atx,
    );
    cheek(
      w,
      "maple",
      [
        [443.55, 805.35],
        [446.35, 799.1],
        [463.4, 793.4],
        [466.8, 802.5],
        [452, 805.6],
      ],
      1.44,
      0.32,
      atx,
    );
  }
  w.box("walnut", [x, 749.1, 341.75], [10.73, 7.6, 7.6], 1.08);
  w.box("walnut", [x, 797.55, 460.7], [10.6, 13.3, 15.92], 0.88);
  screw(w, x, 462.5, 804.73, 2.86, 9.8);
  screw(w, x, 342, 753.17, 2.65, 7.7);
  bearing(w, centre, 11.12);
  // The felted drop screw arrests the repetition lever at let-off.
  const fixed = x - 4.93;
  const [dz, dy] = drop;
  cheek(
    w,
    "maple",
    [
      [dz - 2.11, 800.46],
      [dz + 0.4, 798.63],
      [445, 799.1],
      [451, 802.2],
      [447.7, 805.23],
      [dz - 1.42, 805.62],
    ],
    1.64,
    0.35,
    x - 4.92,
  );
  w.rod("brass", [fixed, dy, dz], [fixed, 802.36, dz], 0.73, 20);
  w.rod("brass", [fixed, 802, dz], [fixed, 806, dz], 1.06, 20);
  w.rod("gold", [fixed, 805.95, dz], [fixed, 806.78, dz], 1.25, 28);
  w.box("shadow", [fixed, 806.78, dz], [2.3, 0.1, 0.25], 0, [0, -0.4, 0]);
  axle(w, drop, 1.92, dropRadius, "felt", fixed);
  const [z, h] = button;
  w.box("walnut", [x, 783.48, 449], [11, 8.8, 7.56], 0.73);
  w.rod("brass", [x + 5, h + 4.5, z + 0.4], [x + 5, 780.52, 446.2], 0.78, 18);
  w.rod(
    "maple",
    [x + 4.95, h + 3.25, z],
    [x + 4.95, h + 6.5, z + 0.87],
    1.93,
    28,
  );
  w.rod("felt", [x + 4.95, h + 1.75, z], [x + 4.95, h + 3.6, z], 2.02, 28);
  axle(w, [448.1, 784.4], 11.46, 1.42, "gold");
  screw(w, x + 2.7, 448.96, 789, 1.75, 7.84);
  // The central joints stay in the context. The trestle is a
  // removable demonstration fixture, omitted inside the D cabinet.
}
export function trestle(w: Workshop) {
  // Small rail sections on a removable frame; leave a clear slot over
  // the tail of the key. The farther cheek carries the bridges between them.
  for (const [z, y, depth] of [
    [341, 748.62, 14],
    [460.7, 787.32, 17.5],
    [448.9, 776, 9.24],
  ]) {
    w.box("castShade", [x - 3.45, y, z], [16.8, 8.35, depth], 0.71);
    axle(w, [z, y], 17.51, 1.61, "nickel", x - 3.45);
  }
  cheek(
    w,
    "cast",
    [
      [331.4, 692.5],
      [333, 741],
      [344.6, 747],
      [367.3, 731],
      [402, 732.9],
      [435, 763.7],
      [445.2, 779],
      [459, 791],
      [469, 786.8],
      [444, 734],
      [447, 692.5],
      [436, 692.5],
      [430.8, 719],
      [348, 717.2],
      [342.1, 692.5],
    ],
    3.4,
    0.93,
    x - 10.4,
  );
  for (const [zz, hh] of [
    [337, 703],
    [439, 702],
    [356, 725],
    [434.4, 738],
  ])
    axle(w, [zz, hh], 3.88, 2.07, "brass", x - 10.4);
  for (const zc of [336, 440])
    w.box("walnut", [x - 10.7, 683.15, zc], [14, 16.3, 25.8], 0.92);
}
