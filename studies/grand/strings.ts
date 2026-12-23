import { casting, ribs } from "./ribs";
import { BufferGeometry, Float32BufferAttribute, Path } from "three";
import { noteHasDamper, stringCount } from "../../src/types/piano";
import { band, contour } from "./cabinet";
import {
  bend,
  hole,
  panel,
  path,
  turned,
  type Point,
  type XY,
  type Workshop,
} from "./workshop";

const flat: Point = [Math.PI / 2, 0, 0];
const soundboard = 829;
const strike = 312;
const cutoff = 47;
export const bridge = (bass: boolean, t: number): XY =>
  bass
    ? [-284 + 393 * t, -530 + 223 * t - 78 * t * (1 - t)]
    : [-535 + 1127 * t, -424 + 653 * t - 135 * t * (1 - t)];

function gauge(bass: boolean, t: number) {
  return bass ? 1.54 - 0.52 * t : 0.66 - 0.19 * t;
}
export function bridgeT(bass: boolean, x: number) {
  return bass ? (x + 284) / 393 : (x + 535) / 1127;
}
const coreRadius = (bass: boolean, t: number) =>
  bass ? 0.709 - 0.12 * t : gauge(false, t);
export function bridgeFace(bass: boolean, x: number) {
  const t = bridgeT(bass, x);
  return (bass ? 909 : 888) - coreRadius(bass, t);
}
export const pressureZ = 363;
export const windRadius = 3.9;
export const supports = [-643, -240, 206, 454, 645];

// The lead reaches the outside of its winding tangentially. It leaves the
// pressure rail on the right of the first row of pins in the remaining gap.
function tuningEnd(bass: boolean, x: number, dx: number, i: number, j: number) {
  const pinX = x + (bass ? [-5.23, -2.14][j] : [-5.26, -4.05, -2.35][j]);
  const pinZ = 379 + j * 27 + (i % 2) * 10;
  const leadX = x + dx * 0.4;
  const ax = pinX - leadX,
    az = pinZ - pressureZ;
  const squared = ax * ax + az * az;
  const r = windRadius;
  const u = Math.sqrt(squared - r * r);
  const windX = pinX + (r * (u * az - r * ax)) / squared;
  const windZ = pinZ - (r * (u * ax + r * az)) / squared;
  return { pinX, pinZ, leadX, windX, windZ };
}

export function scalePlan() {
  return Array.from({ length: 88 }, (_, i) => {
    const midi = i + 21;
    const bass = midi < cutoff;
    const t = bass ? i / (cutoff - 22) : (midi - cutoff) / (108 - cutoff);
    // Leave two breaks in the treble scale for the cast plate struts.
    const x = bass
      ? -604 + 308 * t
      : -195 +
        12.42 * (midi - cutoff) +
        (midi >= 78 ? 25 : 0) +
        (midi >= 96 ? 25 : 0);
    const [bx, bz] = bridge(bass, t);
    const level = bass ? 909 : 888;
    const r = gauge(bass, t);
    const slope = (bx - x) / (bz - strike);
    const at = (z: number) => x + (z - strike) * slope;
    const count = stringCount(midi);
    // Intersect the string with the curved hitch rail behind the bridge.
    // Bisection also works in the short treble, where the obliquity varies fast.
    const crossing = (dx: number, behind: number) => {
      let lo = bz - 118,
        hi = bz;
      for (let k = 0; k < 22; k++) {
        const z = (hi + lo) / 2;
        if (z < bridge(bass, bridgeT(bass, at(z) + dx))[1] - behind) lo = z;
        else hi = z;
      }
      return (hi + lo) / 2;
    };
    const hitch = crossing(0, 57);
    const core = coreRadius(bass, t);
    // Narrower pins on the long bridge fit between the oblique unisons.
    // Distance is measured perpendicular to a wire, not along the X axis.
    const pinRadius = bass ? 1.05 : 0.79;
    const bearing = (pinRadius + core - 0.005) * Math.hypot(1, slope);
    const voices = Array.from({ length: count }, (_, j) => {
      const dx = (j - (count - 1) / 2) * (bass ? 4.1 : 3.3);
      const tailZ = hitch + 5 * (j - (count - 1) / 2) * (bass ? 1 : -1);
      return {
        dx,
        saddle: crossing(dx, 35.2),
        start: crossing(dx, 16.75),
        pins: [-1, 1].map((side) => {
          const z = bz + side * 9;
          return { x: at(z) + dx + side * bearing, z, side };
        }),
        tailX: at(tailZ) + dx,
        tailZ,
        ...tuningEnd(bass, at(347), dx, i, j),
      };
    });
    return {
      midi,
      x,
      bass,
      level,
      r,
      core,
      pinRadius,
      at,
      bx,
      bz,
      voices,
      slope,
    };
  });
}
function ribbon(bass: boolean, width: number, z: number) {
  const points = Array.from({ length: 40 }, (_, i): XY => {
    const [a, b] =
      z < 0 ? (bass ? [-0.03, 1.091] : [-0.043, 1.006]) : [-0.023, 1.023];
    const [x, y] = bridge(bass, a + ((b - a) * i) / 39);
    return [x, z + y];
  });
  return path([
    ...points.map(([x, y]): XY => [x, y - width / 2]),
    ...points.reverse().map(([x, y]): XY => [x, y + width / 2]),
  ]);
}
export function board(w: Workshop) {
  const panelShape = path([...contour(32, 243), [590, 251], [-600, 251]]);
  w.place("spruce", panel(panelShape, 13, 1.3), [0, soundboard - 6.5, 0], flat);
  for (let i = 0; i < 8; i++) {
    const z = 155 - i * 102;
    const x1 = i > 5 ? -528 : -649;
    const x2 = [659, 535, 358, 269, 210, 154, 60, -100][i];
    const length = Math.hypot(x2 - x1, 65);
    w.box("maple", [(x1 + x2) / 2, 806, z], [length, 21, 24], 3, [
      0,
      Math.asin(65 / length),
      0,
    ]);
  }
  for (const [x, z, ex, ez] of [
    [-586, 400, -555, -520],
    [-353, 406, 123, -496],
    [520, 400, -296, -606],
    [648, 328, -152, -539],
  ]) {
    w.box(
      "walnut",
      [(x + ex) / 2, 752, (z + ez) / 2],
      [54, 95, Math.hypot(ex - x, ez - z)],
      4,
      [0, Math.atan2(x - ex, z - ez), 0],
    );
  }
  for (const bass of [true, false]) {
    const y = bass ? 908.35 : 887.4;
    w.place(
      bass ? "bassBridge" : "trebleBridge",
      panel(ribbon(bass, 32, 0), y - 6 - soundboard, 1.2),
      [0, (soundboard + y - 6) * 0.5, 0],
      flat,
    );
    const crown = bend(panel(ribbon(bass, 33, 0), 6, 0.7), (x, z, depth) => [
      x,
      z,
      depth - ((bridgeFace(bass, x) - y) * (3 - depth)) / 6,
    ]);
    w.place(bass ? "bassCap" : "trebleCap", crown, [0, y - 3, 0], flat);
  }
}

export const ports: XY[] = [
  [31, -515],
  [119, -443],
  [211, -305],
  [247, -187],
  [312, -77],
];
export function plateShape() {
  const harp = path(contour(72, 463));
  const opening = new Path();
  opening.moveTo(-636, 345);
  opening.lineTo(-636, -322);
  opening.bezierCurveTo(-636, -464, -501, -588, -332, -588);
  opening.bezierCurveTo(-185, -588, -43, -488, 125, -345);
  opening.bezierCurveTo(165, -312, 124, -224, 214, -112);
  opening.lineTo(596, 144);
  opening.quadraticCurveTo(645, 162, 645, 185);
  opening.lineTo(645, 345);
  harp.holes.push(opening);
  return { harp, opening };
}
export function plate(w: Workshop) {
  const { harp } = plateShape();
  for (const [x, z] of ports)
    harp.holes.push(new Path().absarc(x, z, 33, 0, Math.PI * 2));
  w.place("cast", panel(harp, 23, 3), [0, 856, 0], flat);
  // Rolled perimeter flange and its fine highlight.
  w.place("cast", panel(band(67, 82, 445), 16, 2.4, 2), [0, 870, 0], flat);
  w.place("castRidge", panel(band(71, 75, 445), 5, 1.25, 2), [0, 877, 0], flat);
  for (const [x, z] of ports) {
    w.place(
      "castShade",
      turned(
        [
          [32.5, 839],
          [32.5, 866],
          [30.7, 868],
          [30.7, 843],
          [32.5, 839],
        ],
        48,
      ),
      [x, 0, z],
    );
    w.place(
      "cast",
      turned(
        [
          [32, 860],
          [40, 865],
          [41, 869],
          [40, 872],
          [37, 874],
          [34, 874],
          [32, 872],
          [31, 868],
          [32, 860],
        ],
        56,
      ),
      [x, 0, z],
    );
  }
  for (const bass of [true, false]) {
    w.place("cast", panel(ribbon(bass, 43, -55), 34, 2), [0, 846, 0], flat);
    w.place(
      bass ? "bassFelt" : "trebleFelt",
      panel(ribbon(bass, 12, -41), 3.7, 0.65),
      [0, bass ? 899.9 : 882.4, 0],
      flat,
    );
    w.place(
      "cast",
      panel(ribbon(bass, 17, -41), bass ? 37 : 20, 2),
      [0, bass ? 879.7 : 871, 0],
      flat,
    );
  }
  w.box("cast", [0, 863, 404], [1322, 40, 151], 6);
  w.box("cast", [0, 880, 346], [1329, 7, 32], 2.7);
  w.box("cast", [0, 900, 466], [1328, 37, 18], 4.6);
  w.box("castRidge", [0, 916, 465], [1318, 7, 12], 2.7);
  w.box("castShade", [0, 884.5, 454], [1313, 3.8, 4.2], 1.3);
  w.box("felt", [0, 901, 477], [1330, 15, 5], 1);

  w.box("maple", [0, 827, 413], [1349, 36, 143], 2);
  // A raised member over each break between groups, plus the diagonal bass strut.
  for (const rib of ribs) {
    w.place("cast", casting(rib));
    const [x, , z] = rib.stations[rib.stations.length - 1];
    const [a, , b] = rib.stations[rib.stations.length - 2];
    const axis: Point = [0, Math.atan2(a - x, b - z), 0];
    w.box("cast", [x, 866, z], [rib.width * 1.98, 14, 39], 6.9, axis);
    w.box("cast", [x, 873, z], [rib.width * 1.59, 14, 25], 6.4, axis);
  }
  for (const x of supports) {
    w.box("cast", [x, 906, 400], [20, 51, 133], 3);
    w.box("castRidge", [x, 931, 394], [7, 4, 117], 1.98);
    w.box("cast", [x, 927, 410], [24, 12, 24], 4.5);
  }
  w.box("cast", [0, 923, 338], [1300, 18, 13], 3.3);
  w.box("castRidge", [0, 931, 338], [1290, 4, 7], 1.9);
  w.box("felt", [0, 892, 363], [1291, 4, 10], 0.9);
  w.box("cast", [0, 887, 363], [1292, 8, 11], 1.4);
  const bolt = turned(
    [
      [0, 0],
      [12, 0],
      [14, 2],
      [13, 5],
      [9, 6],
      [9, 8],
      [0, 8],
    ],
    24,
  );
  for (const [x, z] of [
    [-646, 154],
    [-646, -174],
    [-567, -442],
    [-318, -642],
    [-36, -583],
    [77, -484],
    [185, -354],
    [227, -249],
    [293, -139],
    [411, -13],
    [585, 89],
    [631, 180],
  ]) {
    w.place("cast", bolt, [x, 866, z]);
    w.rod("steel", [x, 873, z], [x, 882, z], 8.3, 6);
    w.box("shadow", [x, 882.1, z], [11, 0.34, 1.25]);
  }
  for (const x of supports) {
    w.place("cast", bolt, [x, 926, 410]);
    w.rod("steel", [x, 933, 410], [x, 939, 410], 8, 6);
    w.box("shadow", [x, 939.1, 410], [10, 0.32, 1]);
  }
}

// Smooth shoulder transitioning to a tapered, four-sided wrench head.
// A ring alternates the corners with the short chamfers on either side.
function tuningPin() {
  const positions: number[] = [],
    indices: number[] = [];
  const rings = [
    [0, 3.47, 0],
    [22.7, 3.47, 0],
    [24.6, 2.91, 0.54],
    [26.4, 2.74, 1],
    [35, 2.46, 1],
    [35.45, 2.14, 1],
    [35.45, 0, 1],
  ];
  for (const [i, [height, size, square]] of rings.entries())
    for (let j = 0; j < 12; j++) {
      const a = (Math.PI * j) / 6;
      const b =
        (Math.floor(j / 3) * Math.PI) / 2 + Math.PI / 4 + ((j % 3) - 1) * 0.067;
      const k =
        (size * square) /
        Math.max(Math.abs(Math.cos(b)), Math.abs(Math.sin(b)));
      positions.push(
        (1 - square) * size * Math.cos(a) + k * Math.cos(b),
        height,
        (1 - square) * size * Math.sin(a) + k * Math.sin(b),
      );
      if (!i) continue;
      const u = (i - 1) * 12 + j,
        v = (i - 1) * 12 + ((j + 1) % 12);
      indices.push(u, u + 12, v, v, u + 12, v + 12);
    }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(positions, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

// A brass agraffe has one real bore per wire. An unstretched straight land
// through the guide separates the speaking length from the short lead.
const guideZ = 347,
  guideDepth = 3.7;
export function agraffe(offsets: number[]) {
  const shape = path([
    [-5, -1.7],
    [5, -1.7],
    [5, 0.84],
    [4.48, 1.88],
    [3.1, 2.24],
    [-3.1, 2.24],
    [-4.48, 1.88],
    [-5, 0.84],
  ]);
  for (const x of offsets)
    shape.holes.push(
      hole(
        Array.from({ length: 12 }, (_, i): XY => {
          const a = (2 * Math.PI * i) / 12;
          return [x + 1.15 * Math.sin(a), 1.15 * Math.cos(a)];
        }),
      ),
    );
  return panel(shape, guideDepth, 0.24, 1);
}

// Felt is split ahead of and behind the damper wire. A 90° notch meets
// the surface of each string along both flanks, allowing for the fillet.
function damperPad(offsets: number[], slope: number, r: number) {
  const fillet = 0.22;
  const centres = offsets.map((x) => x / Math.hypot(1, slope));
  const half =
    centres.length === 1
      ? 2.95
      : Math.min(
          (centres[1] - centres[0]) * 0.41,
          4.32 - centres[centres.length - 1],
        );
  const tip = (r + fillet) * Math.SQRT2;
  const profile: XY[] = [[-4.53, tip - half]];
  for (const x of centres)
    profile.push([x - half, tip - half], [x, tip], [x + half, tip - half]);
  profile.push([4.53, tip - half], [4.53, r + 9.85], [-4.53, r + 9.85]);
  return panel(path(profile), 17.8, fillet, 1);
}
export function stringing(w: Workshop) {
  w.box("walnut", [0, 780, 444], [1300, 30, 61], 3);
  w.box("maple", [0, 794, 458], [1300, 16, 19], 2);
  w.box("felt", [0, 785, 316], [1264, 12, 43], 1);
  w.box("walnut", [0, 775, 316], [1266, 20, 45], 1);
  const coil = turned(
    [
      [3.52, 0],
      [4.38, 0.29],
      [4.38, 0.8],
      [3.6, 1.14],
      [4.38, 1.43],
      [4.38, 1.94],
      [3.6, 2.28],
      [4.38, 2.57],
      [4.38, 3.08],
      [3.52, 3.42],
    ],
    12,
  );
  const pin = tuningPin();
  const bushing = turned(
    [
      [3.5, 0],
      [5.16, 0],
      [5.16, 1.17],
      [4.64, 1.6],
      [3.5, 1.6],
    ],
    12,
  );
  const hammer = w.shape("hammer", () =>
    panel(
      path([
        [-9, -15],
        [8, -13],
        [9, 6],
        [5, 15],
        [-4, 15],
        [-9, 9],
      ]),
      10,
      1.8,
      2,
    ),
  );
  const eye = turned(
    [
      [1.67, -0.59],
      [2.51, -0.47],
      [2.76, 0],
      [2.51, 0.49],
      [1.67, 0.59],
    ],
    16,
  );
  const bridgePin = turned(
    [
      [0, -8],
      [1.05, -8],
      [1.05, 2.77],
      [0.98, 2.93],
      [0.84, 3],
      [0, 3],
    ],
    12,
  );
  const hitchPin = turned(
    [
      [0, -5],
      [1.89, -5],
      [1.89, 4.62],
      [1.76, 4.9],
      [1.58, 5],
      [0, 5],
    ],
    16,
  );
  for (const {
    midi,
    x,
    level: y,
    bass,
    r,
    core,
    pinRadius,
    bz,
    voices,
    at,
    slope,
  } of scalePlan()) {
    const dy = (bass ? 901.75 : 884.25) + core;
    for (const {
      dx,
      pins,
      saddle,
      start,
      pinX: px,
      pinZ: pz,
      leadX,
      windX,
      windZ,
      tailX: tx,
      tailZ: tail,
    } of voices) {
      w.rod("steel", [tx, 854, tail], [tx, dy - 4, tail], 1.89, 12);
      w.place("steel", hitchPin, [tx, dy, tail]);
      if (bass) w.place("wire", eye, [tx, dy, tail]);
      // Seat the afterlength on the red bearing felt before it slopes upward.
      const contact: Point = [at(saddle) + dx, dy, saddle];
      w.rod("wire", [tx, dy, tail], contact, core, 8);
      w.rod("wire", contact, [at(start) + dx, y, start], core, 8);
      if (bass) {
        // Leave the steel core bare on the bridge cap and under the agraffe.
        const wound = bz + 25 + (midi % 3) * 1.5;
        w.rod(
          "wire",
          [at(start) + dx, y, start],
          [at(wound) + dx, y, wound],
          core,
          8,
        );
        w.rod(
          "copper",
          [at(wound) + dx, y, wound],
          [at(327) + dx, y, 327],
          r,
          12,
        );
        w.rod(
          "wire",
          [at(327) + dx, y, 327],
          [at(guideZ) + dx, y, guideZ],
          core,
          8,
        );
      } else
        w.rod(
          "wire",
          [at(start) + dx, y, start],
          [at(guideZ) + dx, y, guideZ],
          r,
          10,
        );
      w.rod(
        "wire",
        [at(guideZ) + dx, y, guideZ],
        [at(guideZ) + dx, y, guideZ + guideDepth],
        core,
        8,
      );
      w.rod(
        "wire",
        [at(guideZ) + dx, y, guideZ + guideDepth],
        [leadX, 894.5, pressureZ],
        0.49,
        8,
      );
      w.rod("wire", [leadX, 894.5, pressureZ], [windX, 896.55, windZ], 0.49, 8);
      for (const { x: axis, z, side } of pins) {
        const k = pinRadius / 1.05;
        w.place(
          "steel",
          bridgePin,
          [axis, y, z],
          [0, 0, -0.074 * side],
          [k, 1, k],
        );
      }
      w.place("walnut", bushing, [px, 882.8, pz]);
      w.place("steel", pin, [px, 883, pz], [0, midi * 1.14 + dx * 0.83, 0]);
      w.place("thread", coil, [px, 896, pz]);
      w.box("pinTop", [px, 918.46, pz], [3.91, 0.05, 3.91], 0, [
        0,
        midi * 1.14 + dx * 0.83,
        0,
      ]);
    }
    const offsets = voices.map((v) => v.dx);
    const guide = w.shape(`guide${offsets.join(",")}`, () => agraffe(offsets));
    w.rod(
      "brass",
      [at(guideZ), 882, guideZ + guideDepth / 2],
      [at(guideZ), y - 1.6, guideZ + guideDepth / 2],
      3.65,
      16,
    );
    w.place("gold", guide, [at(guideZ), y, guideZ + guideDepth / 2]);
    if (noteHasDamper(midi)) {
      const z = 275;
      const rot: Point = [0, Math.atan(slope), 0];
      const pad = damperPad(offsets, slope, r);
      for (const sign of [-1, 1]) {
        const centre = z + (sign * 10.4) / Math.hypot(1, slope);
        w.place("wool", pad, [at(centre), y, centre], rot);
      }
      w.box("felt", [at(z), y + r + 11, z], [9.9, 2, 43], 0.55, rot);
      w.box("damper", [at(z), y + r + 17, z], [10, 10, 48], 1.48, rot);
      w.box("resin", [at(z), y + r + 21.4, z], [9.5, 2, 47], 0.9, rot);
      w.rod("steel", [at(z) - 5, y + 16, z], [at(z) - 5, 794, z], 0.8, 8);
    }
    w.box("maple", [x, 784, 412], [8, 12, 97], 0, [-0.063, 0, 0]);
    w.rod("steel", [x - 5, 798, 448], [x + 5, 798, 448], 1.3, 8);
    w.rod("maple", [x, 798, 448], [x, y - 61, strike], 2.6, 10);
    const k = 1 - (midi - 21) / 188;
    w.place(
      "wool",
      hammer,
      [x, y - 60, strike],
      [0, Math.PI / 2, 0],
      [k, k, 1],
    );
  }
}
