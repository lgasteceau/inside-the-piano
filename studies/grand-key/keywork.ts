import { CatmullRomCurve3, type Shape, TubeGeometry, Vector3 } from "three";
import type { Finish } from "../grand-d/surfaces";
import {
  bend,
  type Point,
  panel,
  path,
  turned,
  type Workshop,
} from "../grand-d/workshop";
import {
  capstan,
  checkPoint,
  damperFoot,
  damperStop,
  key,
  keyTail,
  turn,
  underlever,
  wireX,
  x,
  type ZY,
} from "./motion";

// Workshop coordinates are physical millimetres. Profiles are drawn looking
// in from the treble cheek, with the player on the left.
export const side: Point = [0, -Math.PI / 2, 0];
export const at = ([z, y]: ZY, xx = x): Point => [xx, y, z];
export function cheek(
  w: Workshop,
  f: Finish,
  points: ZY[] | Shape,
  width: number,
  r = 0.3,
  xx = x,
) {
  w.place(
    f,
    panel(Array.isArray(points) ? path(points) : points, width, r, 2),
    [xx, 0, 0],
    side,
  );
}
export function axle(
  w: Workshop,
  p: ZY,
  length: number,
  r: number,
  f: Finish = "steel",
  xx = x,
) {
  w.rod(f, at(p, xx - length / 2), at(p, xx + length / 2), r, 28);
}
export function bearing(w: Workshop, p: ZY, width = 10.6, xx = x) {
  axle(w, p, width, 2.14, "felt", xx);
  axle(w, p, width + 0.26, 1.52, "brass", xx);
  axle(w, p, width + 0.35, 1.12, "leather", xx);
  axle(w, p, width + 0.59, 0.96, "steel", xx);
}
export function spring(
  w: Workshop,
  points: Point[],
  r = 0.36,
  f: Finish = "drawn",
) {
  const spline = new CatmullRomCurve3(points.map((p) => new Vector3(...p)));
  w.place(
    f,
    new TubeGeometry(spline, Math.max(28, points.length * 2), r, 8, false),
  );
}
export function screw(
  w: Workshop,
  xx: number,
  z: number,
  y: number,
  r: number,
  deep: number,
) {
  w.rod("brass", [xx, y - deep, z], [xx, y, z], r * 0.56);
  w.rod("gold", [xx, y - 0.75, z], [xx, y + 0.25, z], r, 28);
  w.box("shadow", [xx, y + 0.258, z], [r * 1.82, 0.05, 0.38], 0, [0, 0.36, 0]);
}
export function makeKey(w: Workshop) {
  // The tail fans out behind the fallboard. Position the action centre
  // directly under D's middle unison, then return to the damper spoon.
  const runs = [
    [305, wireX],
    [321, x],
    [458, x],
    [574, key.x - 2.72],
  ];
  function axis(z: number) {
    for (let i = 1; i < runs.length; i++) {
      const [a, u] = runs[i - 1],
        [b, v] = runs[i];
      if (z <= b) return u + (v - u) * Math.max(0, (z - a) / (b - a));
    }
    return key.x - 2.72;
  }
  // The cheek follows each break in the key plan without a seam.
  const zs = [264, 305, 321, 352, 385, 407, 458, 491, 525, 562, 574, 580];
  const left = zs.map((z) => [axis(z) - 6.1, z] as ZY);
  const right = zs.map((z) => [axis(z) + 6.1, z] as ZY).reverse();
  const shank = bend(
    panel(path([...left, ...right]), 20.5, 0.4, 3),
    (a, z, b) => [a, z, b + (Math.max(0, 297 - z) * 0.16 * (10.25 - b)) / 20.5],
  );
  w.place("maple", shank, [0, 725.75, 0], [Math.PI / 2, 0, 0]);
  // Guidance mortise, balance pin bushing, front lead weights and punchings.
  const pinX = axis(502);
  w.box("maple", [pinX, 738.2, 502], [12, 4.55, 32], 1, [0, -0.218, 0]);
  w.box("felt", [pinX, 740.55, 502], [5, 0.32, 13], 0.13, [0, -0.218, 0]);
  w.box("leather", [pinX, 740.74, 502], [3.6, 0.24, 10.3], 0.1, [0, -0.218, 0]);
  for (const z of [651, 624, 597]) {
    axle(w, [z, 726.1], 12.75, 6.41, "leather", key.x - 2.72);
    axle(w, [z, 726.1], 12.8, 6, "steel", key.x - 2.72);
    axle(w, [z, 726.1], 12.82, 4.77, "nickel", key.x - 2.72);
    axle(w, [z, 726.1], 12.9, 0.62, "steel", key.x - 2.72);
  }
  w.box("felt", [key.x, 716.42, 707.2], [15, 1.35, 14], 0.45);
  w.box("felt", [wireX, keyTail[1] - 0.5, keyTail[0]], [11, 1.12, 12], 0.29);
  // A turned brass capstan with a true 3 mm spherical crown and helical adjustment thread.
  const [c, y] = capstan;
  w.rod("brass", [x, 734.6, c], [x, 743, c], 1.45);
  w.rod("gold", [x, 736.05, c], [x, 740.1, c], 3.05, 28);
  axle(w, [c, 738.1], 6.13, 0.77, "leather");
  const spiral = Array.from({ length: 78 }, (_, i): Point => {
    const a = (10 * Math.PI * i) / 77;
    return [x + 1.53 * Math.cos(a), 740 + i * 0.038, c + 1.53 * Math.sin(a)];
  });
  spring(w, spiral, 0.199, "gold");
  const dome = Array.from({ length: 28 }, (_, i): ZY => {
    const a = (Math.PI * 0.5 * i) / 27;
    return [3 * Math.cos(a), 3 * Math.sin(a)];
  });
  w.place(
    "gold",
    turned(
      [[0, -2.62], [1.84, -2.62], [2.65, -2.51], [2.96, -2.19], ...dome],
      40,
    ),
    at([c, y]),
  );
  // The check is mounted to the key. Its tilted leather face meets
  // the circular heel only on the return, with the key still down.
  const normal = Math.asin(0.2);
  const face = (z: number, h: number): ZY =>
    turn([checkPoint[0] + z, checkPoint[1] + h], checkPoint, normal);
  const peg = face(-7, -8);
  w.rod("steel", [x, 734, 330], [x, 751, 318], 1.43);
  w.rod("steel", [x, 750.1, 318.6], at(peg), 1.43);
  w.rod("brass", [x, 735.6, 329.4], [x, 739, 327.5], 2.42);
  cheek(
    w,
    "walnut",
    [face(-12, -12), face(-6.3, -13.6), face(-6.3, 3.8), face(-10.5, 3.1)],
    9.3,
    0.52,
  );
  cheek(
    w,
    "felt",
    [face(-6.3, -13.5), face(-4.3, -13.1), face(-4.3, 3.9), face(-6.3, 4.1)],
    9.42,
    0.24,
  );
  cheek(
    w,
    "lining",
    [face(-4.5, -12.9), face(-3, -12.8), face(-3, 3.55), face(-4.5, 3.95)],
    9.52,
    0.2,
  );
}
export function makeUnderlever(w: Workshop) {
  const a = damperStop;
  cheek(
    w,
    "maple",
    [
      [203, 736],
      [215, 735.6],
      [267, 741],
      [305, 741.45],
      [306, 749],
      [267, 749],
      [219, 745.25],
      [203, 747],
    ],
    9.4,
    0.51,
    wireX,
  );
  w.box("wool", [wireX, (a + 742) / 2, 300], [9.2, 742 - a, 13], 0.31);
  w.box("walnut", [wireX, 751, damperFoot[0]], [10.1, 8.35, 12.7], 0.52);
  bearing(w, underlever, 11.44, wireX);
  axle(w, [damperFoot[0], 751], 10.75, 2.39, "brass", wireX);
  axle(w, [damperFoot[0], 751], 10.93, 1.57, "steel", wireX);
}
export function makeDamper(w: Workshop) {
  // The dampers in D have a short placeholder wire. The longer rod is
  // mounted on an articulated block, led through a felt-lined guide.
  w.rod("steel", at(damperFoot, wireX), [wireX, 904, 281], 0.8, 14);
  w.rod(
    "brass",
    [wireX + 0.42, 899.5, 281],
    [wireX + 0.42, 907, 281],
    1.22,
    20,
  );
  axle(w, [281, 903], 2.96, 1.04, "steel", wireX + 0.42);
}
export function makeFrame(w: Workshop) {
  const pinX = x + ((key.x - 2.72 - x) * (502 - 458)) / (574 - 458);
  // Three short sections through the rails. The complete keybed top is at 675.
  for (const [xx, z, top, d] of [
    [key.x, 707, 702.2, 51],
    [pinX, 502, 711.1, 41],
    [wireX, 273, 710.3, 25],
  ]) {
    const h = top - 675;
    w.box("walnut", [xx, 675 + h / 2, z], [22, h, d], 0.75);
    w.box("maple", [xx, top - 5.3, z], [22.1, 5.6, d + 0.15], 0.64);
    for (const a of [-1, 1])
      axle(w, [z + a * d * 0.29, 689], 22.32, 2.05, "brass", xx);
  }
  w.rod("brass", [pinX, 694, 502], [pinX, 745, 502], 1.46, 20);
  w.rod("steel", [key.x, 696, 707], [key.x, 720, 707], 1.25, 18);
  for (const [xx, z, y] of [
    [pinX, 502, 711.1],
    [key.x, 707, 702.2],
  ]) {
    w.rod("felt", [xx, y, z], [xx, y + 3.4, z], 7.4, 28);
    w.rod("wool", [xx, y + 3.4, z], [xx, y + 4.4, z], 7.1, 28);
  }
  w.box("felt", [wireX, 712.9, 273], [18, 5.1, 21], 0.7);
  // Underlever flange, guide bushing and the separate damper rail.
  w.box("walnut", [wireX, 727.75, 209], [19, 14.4, 21], 1.2);
  w.box("maple", [wireX, 707, 209], [18, 35.42, 18], 1.1);
  w.box("walnut", [wireX, 683, 234], [20, 15, 67], 0.96);
  for (const off of [-5.8, 5.8])
    w.box("maple", [wireX + off, 739.5, 205], [2, 13, 9], 0.74);
  screw(w, wireX + 6.6, 216, 735.3, 1.65, 11);
  w.box("maple", [wireX - 2, 832, 281], [13.2, 8, 18], 0.65);
  w.rod("felt", [wireX, 827.8, 281], [wireX, 836.25, 281], 2.42);
  w.rod("brass", [wireX, 834, 281], [wireX, 836.35, 281], 1.61);
}
