import type { Workshop } from "../grand-d/workshop";
import { course } from "./motion";

// Short support sections for the fixed, extracted D hardware. Neither
// section enters the assembled instrument or the original witness.
export function anchors(w: Workshop) {
  const guide = course.at(347);
  const xs = course.voices.map((v) => v.pinX);
  const zs = course.voices.map((v) => v.pinZ);
  const l = Math.min(guide - 7.5, ...xs.map((x) => x - 6)),
    r = Math.max(guide + 7.5, ...xs.map((x) => x + 6));
  const mid = (l + r) / 2,
    front = Math.max(...zs) + 8;
  const depth = front - 343,
    z = (front + 343) / 2;
  w.box("gold", [mid, 879, z], [r - l, 8, depth], 1.62);
  w.box("maple", [mid, 869.2, z], [r - l - 0.86, 10.8, depth - 1.6], 0.74);
  for (const y of [867.1, 870.85])
    w.box("walnut", [mid, y, z], [r - l - 0.74, 0.45, depth - 1.55], 0.17);
  w.box("brass", [mid, 886.42, 363], [r - l - 0.32, 7.23, 9.3], 1.27);
  w.box("felt", [mid, 892.05, 363], [r - l - 1.45, 3.98, 7.94], 0.6);
  for (const { pinX: x, pinZ: z } of course.voices) {
    w.rod("brass", [x, 882.8, z], [x, 883.62, z], 4.64, 32);
    w.rod("walnut", [x, 883.6, z], [x, 883.92, z], 4.18, 32);
  }
  const theta = Math.atan(course.slope),
    path = (v: number) => course.at(v);
  const end = Math.min(...course.voices.map((v) => v.saddle)) - 2;
  const slope = Math.hypot(course.slope, 1);
  const height = course.level - course.r;
  const midZ = course.bz;
  w.box(
    "maple",
    [path(midZ), height - 10.43, midZ],
    [18.6, 20.86, 19.4 * slope],
    0.94,
    [0, theta, 0],
  );
  w.box(
    "walnut",
    [path(midZ), height - 4.9, midZ],
    [18.68, 0.67, 19.5 * slope],
    0.17,
    [0, theta, 0],
  );
  const contact = (midZ - 10 + end) / 2;
  w.box(
    "felt",
    [path(contact), 883.13, contact],
    [17.52, 2.24, (midZ - 10 - end) * slope],
    0.36,
    [0, theta, 0],
  );
  w.box(
    "gold",
    [path(contact), 878.97, contact],
    [19.1, 6.12, (midZ - 10 - end) * slope],
    0.68,
    [0, theta, 0],
  );
}
