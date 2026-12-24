import {
  BufferGeometry,
  Float32BufferAttribute,
  Quaternion,
  Shape,
  Vector3,
} from "three";
import type { Finish } from "../grand-d/surfaces";
import { type Point, panel, turned, type Workshop } from "../grand-d/workshop";
import { at, axle } from "../grand-key/keywork";
import { x, type ZY } from "../grand-key/motion";

// All profiles are in millimetres. Cut a small return at the mouth, then
// round the end of the pin. A real fillet, rather than a painted highlight,
// is visible at grazing angles on both sides of each flange.
export function bearing(
  w: Workshop,
  p: ZY,
  width: number,
  xx = x,
  radius = 0.68,
) {
  axle(w, p, width - 0.12, radius, "steel", xx);
  const lip = radius + 0.69;
  const bush = w.shape(`bushing-${radius}`, () =>
    turned(
      [
        [radius - 0.04, -0.58],
        [lip - 0.18, -0.58],
        [lip, -0.19],
        [lip - 0.04, -0.04],
        [lip - 0.14, 0.035],
        [lip - 0.26, 0.055],
        [radius + 0.1, 0.015],
        [radius - 0.04, -0.08],
        [radius - 0.04, -0.58],
      ],
      22,
    ),
  );
  const pin = w.shape(`pin-${radius}`, () =>
    turned(
      [
        [0, -0.17],
        [radius, -0.17],
        [radius, 0.018],
        [radius - 0.06, 0.103],
        [radius - 0.145, 0.139],
        [radius * 0.47, 0.163],
        [0.12, 0.154],
        [0, 0.149],
      ],
      18,
    ),
  );
  for (const sign of [-1, 1]) {
    const center = at(p, xx + (sign * width) / 2);
    const rot: Point = [0, 0, -sign * Math.PI * 0.5];
    w.place("felt", bush, center, rot);
    w.place("steel", pin, center, rot);
  }
}

// Chamfered semicircles enclosing a milled slot. Twelve chords per half
// are sufficient even for the 5.6 mm head at maximum magnification.
function recess(w: Workshop, r: number, deep: number) {
  const cut = r * 0.111,
    curve = r * 0.885;
  return w.shape(`slot-${r}-${deep}`, () => {
    const s = new Shape();
    const a = Math.asin(cut / curve);
    s.moveTo(curve * Math.cos(a), cut);
    const steps = r > 2.3 ? 16 : 12;
    for (let i = 1; i <= steps; i++) {
      const t = a + ((Math.PI - 2 * a) * i) / steps;
      s.lineTo(curve * Math.cos(t), curve * Math.sin(t));
    }
    s.closePath();
    return panel(s, deep, Math.min(0.057, deep * 0.2), 1);
  });
}
// A side screw has its own washer. The cap sits inside the lip of the
// casting, with an inset driver slot cut across its polished shoulder.
export function sideStud(
  w: Workshop,
  point: Point,
  sign: number,
  r: number,
  angle: number,
) {
  const [x, y, z] = point;
  const quarter = sign * Math.PI * 0.5;
  const shoulder = w.shape(`collar-${r}`, () =>
    turned(
      [
        [0, -0.45],
        [0.8 * r, -0.45],
        [r, -0.15],
        [r, -0.09],
        [0.923 * r, 0.012],
        [0.782 * r, 0.061],
        [0, 0.061],
      ],
      22,
    ),
  );
  w.place("nickel", shoulder, [x, y, z], [0, 0, -quarter]);
  const halves = recess(w, r * 0.87, 0.22);
  for (const d of [angle, angle + Math.PI]) {
    const q = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), quarter);
    q.multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), d));
    w.place("nickel", halves, [x + sign * 0.136, y, z], q);
  }
}

// Recessed split head. The slot has a floor and two parallel bevelled walls
// so it remains visible from the side in the high oblique comparison.
export function screw(
  w: Workshop,
  xx: number,
  z: number,
  y: number,
  r: number,
  deep: number,
  spin = 0.35,
  finish: Finish = "nickel",
) {
  const profile = w.shape(`turned-${r}-${deep}`, () =>
    turned(
      [
        [0, -deep],
        [r * 0.44, -deep],
        [r * 0.48, -deep + 0.35],
        [r * 0.48, -r * 0.54],
        [r * 0.86, -0.35],
        [r, -0.15],
        [r, 0.04],
        [r * 0.951, 0.182],
        [0, 0.182],
      ],
      26,
    ),
  );
  w.place(finish, profile, [xx, y, z]);
  const cut = r * 0.111;
  const side = recess(w, r, 0.47);
  w.swivel(xx, z, spin, () => {
    for (const dir of [-1, 1])
      w.place(finish, side, [xx, y + 0.316, z], [(dir * Math.PI) / 2, 0, 0]);
    w.box("shadow", [xx, y + 0.19, z], [r * 1.65, 0.048, cut * 1.67], 0.018);
  });
}

export function thread(
  w: Workshop,
  origin: Point,
  end: Point,
  r: number,
  pitch = 0.59,
  finish: Finish = "thread",
) {
  const [a, b, c] = origin;
  const [m, n, o] = end;
  const axis = [m - a, n - b, o - c];
  const length = Math.hypot(...axis);
  // Two flanks meet along one crest. Their roots terminate within the
  // solid shank. This avoids drawing a second, almost buried round wire.
  const count = Math.ceil((length / pitch) * 13);
  const position: number[] = [],
    indices: number[] = [];
  for (let i = 0; i <= count; i++) {
    const f = i / count,
      theta = (f * length * 2 * Math.PI) / pitch;
    for (const flank of [-1, 0, 1]) {
      const radius = r + pitch * (flank === 0 ? 0.213 : -0.12);
      const u = f + (pitch * 0.371 * flank) / length;
      const run = (radius * Math.sin(theta)) / length;
      position.push(
        a + radius * Math.cos(theta),
        b + u * axis[1] + run * axis[2],
        c + u * axis[2] - run * axis[1],
      );
    }
    if (i === count) continue;
    for (let j = 3 * i; j < 3 * i + 2; j++)
      indices.push(j, j + 3, j + 1, j + 1, j + 3, j + 4);
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(position, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  w.place(finish, geo);
}
