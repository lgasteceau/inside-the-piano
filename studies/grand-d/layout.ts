// Mechanical coordinates shared by the paper diagrams and the 3D workshops.
import { stringCount } from "../../src/types/piano";
import type { XY } from "./workshop";

export const pitch = 23.72;
const sharpOffsets = new Map([
  [1, -1.7],
  [3, 1.7],
  [6, -2.25],
  [8, 0],
  [10, 2.25],
]);
export function keyLayout() {
  let white = 0;
  return Array.from({ length: 88 }, (_, i) => {
    const midi = 21 + i;
    const offset = sharpOffsets.get(midi % 12);
    const x = (white - 26) * pitch;
    if (offset !== undefined) return { midi, x: x + offset, sharp: true };
    white++;
    return { midi, x: x + pitch * 0.5, sharp: false };
  });
}

export const strike = 312;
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
