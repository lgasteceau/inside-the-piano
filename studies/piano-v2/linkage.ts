import { Shape } from "three";
import {
  bend,
  type Point,
  path,
  turned,
  type Workshop,
} from "../grand-d/workshop";
import { at, axle, cheek, makeFrame, spring } from "../grand-key/keywork";
import {
  centre,
  damperFoot,
  dropRadius,
  jack as hinge,
  jackRadius,
  jackTip,
  key,
  knuckle,
  repetition,
  restAngle,
  rollerRadius,
  tangent,
  tender,
  turn,
  underlever,
  wippen,
  wireX,
  x,
  type ZY,
} from "../grand-key/motion";
import { bearing, screw, sideStud, thread } from "./hardware";
import { across } from "./maple";
import { button, damperStop, drop } from "./regulation";

export function lever(w: Workshop) {
  // Rear pivot, quarter-sawn beam and a pared-down heel. The underside of
  // the felt is tangent to the capstan at y=748 in this frame.
  const beam = new Shape();
  beam.moveTo(350, 755.05);
  beam.bezierCurveTo(345.77, 755.16, 345.65, 761.19, 350, 761.18);
  beam.lineTo(393, 761.1);
  beam.bezierCurveTo(399, 761.1, 406.5, 761.24, 412, 759.3);
  beam.lineTo(419.55, 757.5);
  beam.lineTo(419.48, 751.66);
  beam.lineTo(415.14, 752.66);
  beam.bezierCurveTo(405.7, 754.73, 395, 754.41, 387, 754.54);
  beam.closePath();
  cheek(w, "maple", beam, 8.1, 0.39);
  const heel = new Shape();
  heel.moveTo(390, 754.78);
  heel.bezierCurveTo(392.84, 754.26, 392.22, 752.26, 393, 750.62);
  heel.lineTo(409.45, 750.62);
  heel.bezierCurveTo(410.16, 752.21, 409.86, 753.56, 412.85, 754.04);
  heel.lineTo(411.22, 756.87);
  heel.lineTo(391.3, 756.65);
  heel.closePath();
  across(w, "heel", () => cheek(w, "maple", heel, 8.8, 0.22));
  w.box("felt", [x, 750.37, 401.1], [8.84, 0.87, 15.46], 0.21);
  w.box("wool", [x, 749.08, 401.1], [9.05, 2.16, 16.75], 0.447);
  for (const side of [-1, 1]) {
    const toe = new Shape();
    toe.moveTo(412.78, 754);
    toe.lineTo(425.34, 750.36);
    toe.bezierCurveTo(429.22, 749.58, 429.63, 754.85, 426.41, 755.64);
    toe.lineTo(412.39, 759.09);
    toe.closePath();
    cheek(w, "maple", toe, 1.58, 0.338, x + side * 3.59);
    // The centre bush is let into each rounded post. A lower pin anchors
    // the return wire that passes below the repetition arm.
    const post = new Shape();
    post.moveTo(374.5, 758.7);
    post.bezierCurveTo(377.75, 760.1, 377.92, 762.26, 377.94, 765.45);
    post.lineTo(377.96, 769.6);
    post.bezierCurveTo(377.95, 773.61, 384.04, 773.61, 384.04, 769.6);
    post.lineTo(384.07, 763.7);
    post.bezierCurveTo(384.1, 761.19, 385.57, 759.89, 387.02, 759.71);
    post.lineTo(386.33, 757.17);
    post.lineTo(375.2, 757.38);
    post.closePath();
    across(w, "post", () =>
      cheek(w, "maple", post, 1.66, 0.301, x + side * 4.43),
    );
  }
  bearing(w, wippen, 11.28);
  bearing(w, hinge, 8.84);
  bearing(w, repetition, 10.57);
  axle(w, [381, 764.32], 10.68, 0.46, "steel");
  // A butterfly spring coils around the lower pivot, not the fork pin.
  // The sleeve fills the space between the pin and the inside of the
  // spring. The wire is free to turn against the sleeve.
  axle(w, [381, 764.32], 6.92, 0.898, "brass");
  const turns = 6.5;
  const coil: Point[] = Array.from({ length: 79 }, (_, j) => {
    const u = j / 78,
      a = 2 * Math.PI * turns * u;
    return [
      x - 2.72 + 6.04 * u,
      764.32 + 1.16 * Math.cos(a),
      381 - 1.16 * Math.sin(a),
    ];
  });
  spring(w, coil, 0.265);
  // The regulating pad on the *moving* jack rests against this spoon.
  // Its opposite face is at z=411.9 mm, including the bevel.
  const spoon = path([
    [407.32, 759.2],
    [407.37, 765.5],
    [408, 769.6],
    [411.56, 769.6],
    [411.56, 759.2],
  ]);
  cheek(w, "maple", spoon, 5.7, 0.34);
  for (const sign of [-1, 1])
    axle(w, [381, 764.32], 0.23, 0.43, "nickel", x + 5.33 * sign);
}

export function jack(w: Workshop) {
  const [zt, yt] = jackTip;
  const s = new Shape();
  s.moveTo(423.9, 751.67);
  s.bezierCurveTo(424.7, 749.48, 427.4, 749.7, 428.44, 751.58);
  s.lineTo(429.96, 754.36);
  s.quadraticCurveTo(430.14, 755, 431.71, 755.47);
  s.quadraticCurveTo(433.26, 757.17, 431.28, 758.14);
  s.lineTo(428.21, 757.95);
  s.lineTo(zt + 1.23, yt - 0.35);
  s.lineTo(zt - 1.28, yt - 0.35);
  s.lineTo(424.08, 759.1);
  s.closePath();
  cheek(w, "maple", s, 4.82, 0.285);
  axle(w, jackTip, 4.96, jackRadius, "walnut");
  axle(w, tender, 3.8, 1.65, "maple", x + 3.74);
  axle(w, tender, 2.4, 1.75, "leather", x + 4.73);
  axle(w, [426.45, 760.2], 6.87, 0.74, "brass", x + 0.47);
  // The felt button moves clear of the spoon after escapement. Its
  // adjustment stem threads through the jack and ends in a square tang.
  w.rod("steel", [x, 766.2, 414.12], [x, 766.2, 432.2], 0.54, 16);
  thread(w, [x, 766.2, 417.2], [x, 766.2, 425.74], 0.56, 0.5);
  w.box("nickel", [x, 766.2, 432.66], [1.22, 1.22, 2.4], 0.116, [0.27, 0, 0]);
  w.rod("maple", [x, 766.2, 414.09], [x, 766.2, 417.26], 2.42, 36);
  w.rod("felt", [x, 766.2, 411.9], [x, 766.2, 414.35], 2.47, 36);
}

// The pallet straddles the jack. Its two cheeks and their leather faces
// carry the knuckle on a common tangent 2.25 mm above the pivot.
export function fork(w: Workshop) {
  const [z, y] = repetition;
  const local = (u: number, v: number): ZY => [z + u, y + v];
  const body = new Shape();
  body.moveTo(...local(-18.75, 1.93));
  body.bezierCurveTo(
    ...local(-20, -2.62),
    ...local(-16, -2.23),
    ...local(-12.4, -2.63),
  );
  body.lineTo(...local(-3.52, -3.18));
  body.quadraticCurveTo(...local(0.9, -3.85), ...local(8.7, -2.79));
  body.lineTo(...local(30.2, -2.7));
  body.lineTo(...local(30.2, 1.93));
  body.closePath();
  cheek(w, "maple", body, 6.05, 0.32);
  for (const side of [-1, 1]) {
    const axis = x + side * 3.86;
    cheek(
      w,
      "maple",
      [
        local(28.3, -2.55),
        local(35, -2.85),
        local(42.4, -1.62),
        local(63.91, -1.9),
        local(65.54, 0.85),
        local(38, 0.92),
        local(33, 1.93),
        local(28.3, 1.93),
      ],
      1.89,
      0.23,
      axis,
    );
    w.box("leather", [axis, y + 1.54, z + 52.1], [2.1, 1.42, 26.32], 0.26);
  }
  w.rod("brass", [x, y + 2.18, z - 13], [x, y + 3.12, z - 13], 1.843, 24);
  screw(w, x, z - 13, y + 3.45, 1.64, 8.04, 0.46, "brass");
  w.box("felt", [x, y - 3.23, z - 13], [5.63, 1.82, 5.64], 0.6);
  // Seat for the upper arm of the repetition spring.
  w.rod(
    "brass",
    [x - 1.42, y - 3.68, z + 20.4],
    [x - 1.42, y - 2.63, z + 20.4],
    1.29,
    20,
  );
}

export function lift(w: Workshop) {
  const a = damperStop;
  cheek(
    w,
    "maple",
    [
      [203, 736],
      [215, 735.6],
      [267, 742.28],
      [305, 742.55],
      [306, 749],
      [267, 749],
      [219, 745.25],
      [203, 747],
    ],
    9.4,
    0.51,
    wireX,
  );
  w.box("wool", [wireX, (a + 742.64) / 2, 300], [9.2, 742.64 - a, 13], 0.235);
  w.box("walnut", [wireX, 751, damperFoot[0]], [10.1, 8.35, 12.7], 0.52);
  bearing(w, underlever, 11.44, wireX);
  axle(w, [damperFoot[0], 751], 10.75, 2.39, "brass", wireX);
  axle(w, [damperFoot[0], 751], 10.65, 1.57, "steel", wireX);
  for (const d of [-1, 1])
    sideStud(w, [wireX + d * 5.49, 751, damperFoot[0]], d, 1.58, -0.38);
}

export function hammer(w: Workshop, alternate?: Workshop) {
  // At impact the crown tangent is shared by the three strings. The lower
  // tail contour is the checked V2.0 bearing surface on the backcheck.
  function wrap(
    outer: number,
    inner: number,
    width: number,
    finish: "wool" | "felt",
    batch = w,
  ) {
    const s = new Shape();
    const base = 837.6,
      y = tangent - 15.35;
    function arch(r: number, sign: number) {
      // Redraw the *outer* profile before triangulating its concave cut.
      // Keep the seat of the underfelt, the fasteners and the tangent.
      if (batch !== w && sign === 1) {
        const shoulder = r * 0.964;
        s.bezierCurveTo(
          312 + r * 0.64,
          846,
          312 + shoulder,
          860,
          312 + shoulder,
          y - 1.6,
        );
        s.bezierCurveTo(
          312 + shoulder,
          y + r * 0.48,
          312 + r * 0.45,
          y + r,
          312,
          y + r,
        );
        s.bezierCurveTo(
          312 - r * 0.45,
          y + r,
          312 - shoulder,
          y + r * 0.48,
          312 - shoulder,
          y - 1.6,
        );
        s.bezierCurveTo(
          312 - shoulder,
          860,
          312 - r * 0.64,
          846,
          312 - r * 0.48,
          base,
        );
        return;
      }
      const offset = sign * r;
      s.bezierCurveTo(
        312 + offset * 0.67,
        845,
        312 + offset,
        861,
        312 + offset,
        y,
      );
      s.bezierCurveTo(
        312 + offset,
        y + r * 0.73,
        312 + offset * 0.53,
        y + r,
        312,
        y + r,
      );
      s.bezierCurveTo(
        312 - offset * 0.53,
        y + r,
        312 - offset,
        y + r * 0.73,
        312 - offset,
        y,
      );
      s.bezierCurveTo(
        312 - offset,
        861,
        312 - offset * 0.67,
        845,
        312 - offset * 0.48,
        base,
      );
    }
    s.moveTo(312 + outer * 0.48, base);
    arch(outer, 1);
    s.lineTo(312 - inner * 0.46, base);
    arch(inner, -1);
    s.closePath();
    cheek(batch, finish, s, width, 0.25);
  }
  wrap(15.1, 8.35, 10.36, "wool");
  if (alternate) wrap(15.1, 8.35, 10.36, "wool", alternate);
  wrap(8.61, 6.53, 10.14, "felt");
  const s = new Shape();
  s.moveTo(309.43, 810);
  s.quadraticCurveTo(309.2, 832, 305.6, 869.6);
  s.bezierCurveTo(305.2, 881.5, 318.8, 881.5, 318.4, 869.6);
  s.quadraticCurveTo(314.8, 833, 314.57, 810);
  s.bezierCurveTo(314.57, 806.57, 309.43, 806.57, 309.43, 810);
  across(w, "head", () => cheek(w, "maple", s, 9.42, 0.23));
  w.rod("maple", at(centre), at([303, 847.85]), 2.82, 32);
  w.rod("walnut", at([302.8, 847.93]), at([304, 847.56]), 2.72, 32);
  const stock = (z: number, y: number): ZY => turn([z, y], centre, -restAngle);
  // Flatten the key-side end of the shank and slot the leather knuckle
  // into it. The plug terminates inside the felt, leaving a visible tongue.
  cheek(
    w,
    "maple",
    [
      stock(447.85, 805.03),
      stock(426, 805.11),
      stock(415, 804.58),
      stock(411, 803.46),
      stock(411, 800.29),
      stock(415, 799.27),
      stock(446.5, 798.87),
      stock(449.4, 799.91),
      stock(450.05, 802.19),
      stock(449.4, 804.04),
    ],
    7.24,
    0.47,
  );
  axle(w, centre, 7.77, 3.54, "maple");
  const roll = turn(knuckle, centre, -restAngle);
  const sleeve = (
    r: number,
    b: number,
    q: number,
    material: "bassCut" | "wool",
  ) => {
    const strip = turned(
      [
        [0, -b],
        [r - q, -b],
        [r - 0.27 * q, -b + 0.25 * q],
        [r, -b + q],
        [r, b - q],
        [r - 0.27 * q, b - 0.25 * q],
        [r - q, b],
        [0, b],
      ],
      48,
    );
    // The compressed crown of the knuckle is laced into the slot. The
    // lower arc retains its full 5.6 mm rolling radius on the jack and fork.
    bend(strip, (a, b, c) => {
      const [z, h] = turn([c, -a], [0, 0], restAngle);
      if (h <= 0) return [a, b, c];
      const rise = h / r;
      const seam = Math.exp(-0.29 * z * z);
      const top =
        h +
        rise * rise * (material === "wool" ? 1.32 : 1.04) +
        seam * rise * (material === "wool" ? 0.79 : 0.65);
      const [u, v] = turn(
        [z * (1 - 0.27 * rise * rise), top],
        [0, 0],
        -restAngle,
      );
      return [-v, b, u];
    });
    w.place(material, strip, at(roll), [0, 0, -Math.PI / 2]);
    if (material === "wool")
      alternate?.place(material, strip, at(roll), [0, 0, -Math.PI / 2]);
  };
  sleeve(rollerRadius, 5.2, 0.26, "bassCut");
  sleeve(4.05, 5.263, 0.207, "wool");
  across(w, "plug", () =>
    cheek(
      w,
      "maple",
      [
        stock(429.22, 791.47),
        stock(430.78, 791.47),
        stock(430.87, 799.99),
        stock(429.11, 799.99),
      ],
      10.6,
      0.128,
    ),
  );
  // A pair of sunk fasteners at the base of the pressed felt.
  for (const z of [305.96, 318.04]) {
    axle(w, [z, 841.5], 10.42, 0.52, "nickel");
    for (const dir of [-1, 1])
      w.rod(
        "nickel",
        [x + dir * 5.2, 841.5, z],
        [x + dir * 5.2, 841.96, z + 0.19],
        0.24,
        10,
      );
  }
}

export function rails(w: Workshop) {
  for (const side of [-1, 1]) {
    const atx = x + side * 4.86;
    const flange = new Shape();
    flange.moveTo(343, 747);
    flange.lineTo(351.56, 755.95);
    flange.bezierCurveTo(355.85, 760, 348.6, 763, 347.22, 759);
    flange.lineTo(338.8, 750.05);
    flange.quadraticCurveTo(336.47, 746.9, 343, 747);
    cheek(w, "maple", flange, 1.54, 0.27, atx);
    const base = new Shape();
    base.moveTo(447.7, 805.22);
    base.bezierCurveTo(443.36, 805.06, 443.58, 799.39, 447.4, 798.61);
    base.lineTo(462.46, 793.4);
    base.lineTo(466.86, 802.4);
    base.lineTo(455, 805.04);
    base.closePath();
    cheek(w, "maple", base, 1.44, 0.317, atx);
  }
  w.box("maple", [x, 749.1, 341.75], [10.73, 7.6, 7.6], 0.63);
  w.box("maple", [x, 797.55, 460.7], [10.6, 13.3, 15.92], 0.74);
  screw(w, x, 462.5, 804.27, 2.81, 16.4);
  screw(w, x, 342, 753.01, 2.38, 8.6);
  bearing(w, centre, 11.31);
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
  thread(w, [fixed, dy + 0.81, dz], [fixed, 799.65, dz], 0.744, 0.475);
  screw(w, fixed, dz, 805.99, 1.21, 4.14, 0.42, "brass");
  w.rod("brass", [fixed, dy + 0.63, dz], [fixed, dy + 1.07, dz], 1.27, 22);
  axle(w, drop, 1.92, dropRadius, "felt", fixed);
  const [z, h] = button;
  w.box("maple", [x, 783.48, 449], [11, 8.8, 7.56], 0.68);
  const foot: Point = [x + 5, h + 4.5, z + 0.4],
    top: Point = [x + 5, 780.52, 446.2];
  // Run the helix and both shoulders on the very same axis as the
  // regulating screw, including when a different let-off moves the heel.
  const along = (t: number): Point => [
    foot[0],
    foot[1] + t * (top[1] - foot[1]),
    foot[2] + t * (top[2] - foot[2]),
  ];
  w.rod("brass", foot, top, 0.702, 22);
  thread(w, along(0.119), along(0.952), 0.708, 0.627);
  w.rod(
    "maple",
    [x + 4.95, h + 3.25, z],
    [x + 4.95, h + 6.5, z + 0.87],
    1.93,
    32,
  );
  w.rod("felt", [x + 4.95, h + 1.75, z], [x + 4.95, h + 3.6, z], 2.02, 32);
  // The regulating screw enters a ferrule on the leading corner of the
  // rail. A shallow recess leaves a visible annulus around the hinge.
  const ferrule = along(0.888);
  w.rod("brass", ferrule, top, 1.3, 24);
  w.rod("nickel", along(0.911), along(0.939), 1.41, 24);
  axle(w, [448.1, 784.4], 11.02, 1.24, "castShade");
  axle(w, [448.1, 784.4], 11.29, 0.95, "steel");
  for (const s of [-1, 1]) {
    const cap = w.shape("rail-end", () =>
      turned(
        [
          [0, -0.04],
          [0.95, -0.041],
          [0.953, 0.014],
          [0.879, 0.097],
          [0.55, 0.14],
          [0.16, 0.128],
          [0, 0.1],
        ],
        24,
      ),
    );
    w.place(
      "nickel",
      cap,
      [x + s * 5.648, 784.4, 448.1],
      [0, 0, -s * Math.PI * 0.5],
    );
  }
  screw(w, x + 2.7, 448.96, 788.03, 1.75, 8.07);
}

// Short section of an action bracket. The bridge sits one rank behind the
// exposed key. Both bosses, the arch and the removable feet are solid.
export function stand(w: Workshop) {
  const xx = x - 10.63;
  // A cut of the keybed appears with the isolated bracket. The rails sit
  // on the same y=675 reference as the full cabinet. Its lower ply projects
  // slightly at the ends. Nothing is added to the assembled D case.
  w.box("maple", [-48, 669.1, 468], [54.62, 11.8, 553.5], 1.35);
  w.box("walnut", [-48, 663.45, 468], [53.59, 1.47, 552.63], 0.635);
  w.box("maple", [-48, 662.52, 468], [53.71, 1.03, 552.66], 0.48);
  for (const z of [204, 311, 457, 557, 724]) {
    const xx = -27.4;
    w.rod("castShade", [xx, 674.52, z], [xx, 674.99, z], 3.05, 24);
    screw(w, xx, z, 675.18, 2.4, 8, z * 0.031);
  }
  for (const z of [228, 452, 720]) {
    axle(w, [z, 668.98], 54.65, 2.475, "walnut", -48);
    axle(w, [z, 668.98], 54.69, 2.35, "maple", -48);
  }
  const back = new Shape();
  back.moveTo(328.6, 692.6);
  back.lineTo(328.6, 704.9);
  back.lineTo(339.4, 706.1);
  back.lineTo(339.5, 713.18);
  back.quadraticCurveTo(339.75, 718.7, 347.88, 719.97);
  back.bezierCurveTo(391.67, 723.31, 420, 743, 433.31, 775.34);
  back.lineTo(444.4, 788.37);
  back.quadraticCurveTo(450.4, 792.51, 465.8, 792);
  back.quadraticCurveTo(472.18, 790.4, 468.61, 783.68);
  back.lineTo(432.83, 721.44);
  back.quadraticCurveTo(426.6, 710.48, 437.77, 706.53);
  back.lineTo(449.02, 705.74);
  back.lineTo(449.02, 692.6);
  back.lineTo(430.03, 692.6);
  back.quadraticCurveTo(427.32, 702.88, 421.08, 703.25);
  back.lineTo(356, 703.24);
  back.quadraticCurveTo(349.27, 702.92, 347, 692.6);
  back.closePath();
  const opening = new Shape();
  opening.moveTo(368.67, 712);
  opening.lineTo(415.33, 712);
  opening.bezierCurveTo(420.69, 712, 422.7, 716.14, 428.53, 727.32);
  opening.lineTo(456.6, 777.53);
  opening.quadraticCurveTo(458.51, 781.47, 453.25, 781.44);
  opening.quadraticCurveTo(446.5, 781.12, 443.09, 774.92);
  opening.bezierCurveTo(426.11, 741.17, 401, 723.37, 368.33, 716.46);
  opening.quadraticCurveTo(362.7, 713.92, 368.67, 712);
  back.holes.push(opening);
  const eyes: ZY[] = [
    [461.2, 786.46],
    [434.4, 744],
    [337.1, 699.48],
    [439.65, 699.48],
    [408, 707.65],
  ];
  for (const [z, y] of eyes) {
    const cut = new Shape();
    cut.absarc(z, y, 2.38, 0, Math.PI * 2, false);
    back.holes.push(cut);
  }
  cheek(w, "cast", back, 4.24, 0.63, xx);
  // The two lower bolts clamp the feet. The arch and web are drilled
  // through, with real light showing through both 3.5 mm openings.
  for (const [z, y] of eyes.slice(2, 4)) {
    axle(w, [z, y], 3.05, 1.82, "castShade", xx);
    for (const d of [-1, 1])
      sideStud(w, [xx + d * 1.63, y, z], d, 1.38, z * 0.29);
  }
  for (const zz of [336, 440]) {
    w.box("maple", [xx, 683.18, zz], [13.88, 16.4, 25.8], 1.05);
    w.box("cast", [xx, 692.1, zz], [12.72, 2.25, 23.21], 0.68);
    screw(w, xx + 4.53, zz - 6.75, 693.39, 1.62, 8.52, -0.65);
  }
  // Two complete studs and washers instead of a floating lower flange.
  w.box("cast", [xx, 717.3, 338], [7.06, 4.9, 22.94], 0.68);
  w.box("maple", [xx, 731.92, 338.72], [7.03, 24.14, 15.1], 0.79);
  for (const [z, y, d, h] of [
    [341, 744.63, 13, 1.34],
    [460.7, 786.725, 15.32, 8.35],
    [448.9, 774.905, 9.24, 8.35],
  ]) {
    w.box("cast", [x - 3.45, y, z], [16.8, h, d], Math.min(h * 0.4, 0.78));
    if (h < 3) continue;
    for (const side of [-1, 1]) {
      const head = x - 3.45 + 8.38 * side;
      axle(w, [z, y], 0.44, 1.71, "castShade", head);
      sideStud(w, [head + 0.234 * side, y, z], side, 1.34, 0.04 * z);
    }
  }
  w.box("cast", [xx, 773.21, 448.66], [4.33, 10.76, 9.18], 0.65);
  displayMounts(w, xx);
}

// The piano uses shared guide rails and a full pinblock. In the single-key
// display, support these cuts with two slim uprights on the back of the
// stand. These are removable display parts, absent from the complete case.
function displayMounts(w: Workshop, xx: number) {
  const post = wireX - 15.53;
  // The tail foot of the support beneath the damper rail.
  w.box("maple", [wireX, 675.25, 230.35], [19.6, 0.5, 58.9], 0.22);
  w.box("maple", [post, 754.4, 212], [8.46, 159.1, 12.34], 0.84);
  w.box("cast", [post, 677.34, 212], [10.68, 4.78, 22.17], 0.7);
  for (const z of [203.86, 220.14])
    screw(w, post, z, 679.84, 1.59, 10.75, z * 0.35);
  const brace = new Shape();
  brace.moveTo(212.1, 833.86);
  brace.lineTo(284.13, 833.86);
  brace.lineTo(284.13, 828.81);
  brace.lineTo(246.13, 828.81);
  brace.bezierCurveTo(224, 828.81, 217.2, 821.29, 217.2, 797.7);
  brace.lineTo(212.1, 797.7);
  brace.closePath();
  cheek(w, "maple", brace, 6.53, 0.61, post);
  w.box("maple", [post + 4.42, 832, 280.65], [5.02, 7.63, 12.55], 0.45);
  axle(w, [212, 830.8], 8.62, 1.79, "brass", post);
  axle(w, [212, 830.8], 8.88, 0.97, "maple", post);
  // A shaped block under the pinblock cutaway. Leave the shank visible.
  const spur = new Shape();
  spur.moveTo(456.6, 793);
  spur.lineTo(456.4, 838);
  spur.quadraticCurveTo(456.2, 850.8, 439.85, 853.24);
  spur.lineTo(431.31, 854.71);
  spur.lineTo(431.31, 862.84);
  spur.lineTo(468.3, 862.84);
  spur.lineTo(468.3, 793);
  spur.closePath();
  cheek(w, "maple", spur, 6.91, 0.73, xx);
  w.box("cast", [xx, 792.34, 462.14], [8.12, 4.57, 14.53], 0.65);
  w.box("maple", [-32.15, 859.375, 437.22], [25.98, 8.85, 13.43], 0.64);
  axle(w, [437.22, 859.21], 27.39, 1.79, "brass", -33.64);
  axle(w, [437.22, 859.21], 27.68, 0.97, "maple", -33.64);
}

// Keep the actual bearings, widths and guide rails of the key frame.
// The exposed ends are now turned. Each transverse fastening receives
// two flush, slotted heads on the demonstration cut.
export function frame(w: Workshop) {
  makeFrame(w);
  const pinX = x + ((key.x - 2.72 - x) * (502 - 458)) / (574 - 458);
  w.place(
    "brass",
    turned(
      [
        [0, -0.52],
        [1.468, -0.44],
        [1.468, 0],
        [1.395, 0.28],
        [1.23, 0.42],
        [0.81, 0.478],
        [0, 0.49],
      ],
      22,
    ),
    [pinX, 745, 502],
  );
  for (const [xx, z, d] of [
    [key.x, 707, 51],
    [pinX, 502, 41],
    [wireX, 273, 25],
  ]) {
    for (const delta of [-1, 1]) {
      const at = z + delta * d * 0.29;
      for (const sign of [-1, 1]) {
        sideStud(
          w,
          [xx + sign * 11.165, 689, at],
          sign,
          1.923,
          at * 0.449 + sign,
        );
      }
    }
  }
}
