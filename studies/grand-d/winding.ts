import {
  CatmullRomCurve3,
  CylinderGeometry,
  Matrix4,
  Quaternion,
  TubeGeometry,
  Vector3,
} from "three";
import type { scalePlan } from "./strings";
import { type Point, turned, type Workshop } from "./workshop";

type Scale = ReturnType<typeof scalePlan>;
type Course = Scale[number];
const TAU = Math.PI * 2;
const up = new Vector3(0, 1, 0);

export const collarTurns = 4;
export const copperEnd = 327;
export const copperStart = (midi: number, bz: number) =>
  bz + 25 + (midi % 3) * 1.5;

// Radius of the string increases by one copper diameter on each side.
// Finish on an integer turn so the analytic middle meets both physical ends.
export function winding(radius: number, steel: number, length: number) {
  const turns = Math.round(length / (radius - steel));
  const pitch = length / turns;
  return {
    turns,
    pitch,
    centre: (radius + steel) / 2,
    strand: (radius - steel) / 2,
  };
}
function coilGeometry(
  radius: number,
  step: number,
  strand: number,
  cycles: number,
  radial = 7,
) {
  const samples = cycles * 16;
  const curve = new CatmullRomCurve3(
    Array.from({ length: samples + 1 }, (_, i) => {
      const turns = i / 16,
        angle = TAU * turns;
      return new Vector3(
        radius * Math.cos(angle),
        step * turns,
        -radius * Math.sin(angle),
      );
    }),
  );
  return new TubeGeometry(curve, samples, strand, radial, false);
}
export function woundWire(
  w: Workshop,
  a: Point,
  b: Point,
  r: number,
  core: number,
) {
  const length = new Vector3(...a).distanceTo(new Vector3(...b));
  const { pitch, centre, strand } = winding(r, core, length);
  const along = new Vector3(...b).sub(new Vector3(...a)).normalize();
  const across = new Vector3().crossVectors(up, along);
  const orientation = new Quaternion().setFromRotationMatrix(
    new Matrix4().makeBasis(across, along, new Vector3(0, -1, 0)),
  );
  const n = collarTurns;
  const collar = w.shape(`end${r}`, () =>
    coilGeometry(centre, pitch, strand, n),
  );
  const from = (t: number) =>
    new Vector3(...a).addScaledVector(along, t).toArray();
  for (const start of [0, length - n * pitch]) {
    w.rod("wire", from(start - 0.08), from(start + n * pitch + 0.08), core, 12);
    w.place("drawn", collar, from(start), orientation);
  }
  // The crests of the last and first turns enter this cylinder halfway.
  const cylinder = w.shape(
    "wound",
    () => new CylinderGeometry(1, 1, 1, 24, 1, true),
  );
  w.place("copper", cylinder, from(length / 2), orientation, [
    r,
    length - 2 * n * pitch,
    r,
  ]);
}

type End = {
  midi: number;
  core: number;
  tailZ: number;
  tailX: number;
  contact: Vector3;
  direction: Vector3;
};
export type Hitch = {
  centre: Vector3;
  radius: number;
  wire: number;
  ends: End[];
  path: Vector3[];
};
function endpoint(c: Course, v: Course["voices"][number]): End {
  const { midi, core, bass } = c;
  const { tailZ, tailX } = v;
  const y = (bass ? 901.75 : 884.25) + core;
  return {
    tailX,
    tailZ,
    core,
    midi,
    contact: new Vector3(c.at(v.saddle) + v.dx, y, v.saddle),
    direction: new Vector3(c.slope, 0, 1).normalize(),
  };
}

// A bass eye carries the individual steel core right round the pin, then
// makes a short close-laid twist around its own standing part. The paired
// bass unisons use slimmer pins to clear the neighbouring return.
function eye(end: End, spread: number): Hitch {
  const { tailX, tailZ, contact, direction, core } = end;
  const radius = spread ? 1.52 : 1.88;
  const centre = new Vector3(tailX, contact.y, tailZ);
  const cross = new Vector3().crossVectors(up, direction);
  centre.addScaledVector(cross, spread);
  const local = (u: number, z: number, y = 0) =>
    centre
      .clone()
      .addScaledVector(cross, u)
      .addScaledVector(direction, z)
      .addScaledVector(up, y);
  const r = radius + core + 0.062;
  const nodes = [
    contact,
    local(0, 11.67),
    local(0, 8.52),
    local(0, 6),
    local(-0.078 * r, 4.45),
    local(-0.58 * r, 2.63),
    local(-0.91 * r, 1.43),
  ];
  for (let i = 0; i <= 12; i++)
    nodes.push(
      local(
        -r * Math.cos((i * Math.PI) / 12),
        -r * Math.sin((i * Math.PI) / 12),
      ),
    );
  const wrap = core * 2 + 0.051;
  nodes.push(
    local(r * 0.939, 1.55),
    local(wrap * 1.14, 3.18),
    local(wrap, 4.84),
  );
  for (let k = 0; k <= 27; k++) {
    const a = (TAU * k) / 9;
    nodes.push(
      local(
        wrap * Math.cos(a),
        6.27 + (k * (core * 2 + 0.156)) / 9,
        wrap * Math.sin(a),
      ),
    );
  }
  return { centre, radius, wire: core, ends: [end], path: nodes };
}
function tangent(c: Vector3, from: Vector3, r: number, side: number) {
  const v = from.clone().sub(c);
  v.y = 0;
  const d = v.length(),
    a = Math.acos(r / d);
  const dir = v.normalize().applyAxisAngle(up, side * a);
  return dir.multiplyScalar(r).add(c);
}
function bridgePair(a: End, b: End): Hitch {
  const wire = (a.core + b.core) / 2;
  const centre = new Vector3(
    (a.tailX + b.tailX) * 0.5,
    (a.contact.y + b.contact.y) * 0.5,
    (a.tailZ + b.tailZ) * 0.5,
  );
  // Offset the last hitch on each side of the final scale break.
  // The adjacent courses fan out at noticeably different angles.
  if (a.midi === 95 && b.midi === 95) centre.x -= 1.95;
  if (a.midi === 96 && b.midi === 96) centre.x += 1.36;
  const radius = 1.84;
  const r = radius + wire + 0.044;
  const start = tangent(centre, a.contact, r, -1);
  const end = tangent(centre, b.contact, r, 1);
  const az = (v: Vector3) => Math.atan2(v.x - centre.x, v.z - centre.z);
  const span = (az(start) - az(end) + TAU) % TAU;
  const arc = Array.from({ length: 15 }, (_, i) => {
    const theta = az(start) - (span * i) / 14;
    return new Vector3(
      centre.x + r * Math.sin(theta),
      centre.y,
      centre.z + r * Math.cos(theta),
    );
  });
  return {
    centre,
    radius,
    wire,
    ends: [a, b],
    path: [a.contact, ...arc, b.contact],
  };
}
export function hitches(plan: Scale) {
  const result: Hitch[] = [];
  for (const c of plan)
    if (c.bass)
      for (const v of c.voices)
        result.push(eye(endpoint(c, v), Math.sign(v.dx) * 1.28));
  // The plain steel wraps around a common pin in pairs. Never bridge the
  // gap under a plate rib. One terminal eye finishes the last register.
  for (const [low, high] of [
    [47, 78],
    [78, 96],
    [96, 109],
  ]) {
    const ends = plan
      .filter((c) => c.midi >= low && c.midi < high)
      .flatMap((c) => c.voices.map((v) => endpoint(c, v)));
    for (let i = 0; i < ends.length; i += 2) {
      const a = ends[i],
        b = ends[i + 1];
      result.push(b ? bridgePair(a, b) : eye(a, 0));
    }
  }
  return result;
}
export function hitchRail(w: Workshop, plan: Scale) {
  const pin = turned(
    [
      [0, -10],
      [1, -10],
      [1, 4.42],
      [0.94, 4.77],
      [0.81, 4.88],
      [0, 4.88],
    ],
    18,
  );
  const bushing = turned(
    [
      [1, 0],
      [1.41, 0],
      [1.34, 0.4],
      [1, 0.68],
      [1, 0],
    ],
    16,
  );
  for (const { centre, radius, wire, path, ends } of hitches(plan)) {
    w.place("steel", pin, centre.toArray(), [0, 0, 0], [radius, 1, radius]);
    const seat = ends[0].midi < 47 ? 894.5 : 876.5;
    w.place(
      "castShade",
      bushing,
      [centre.x, seat, centre.z],
      [0, 0, 0],
      [radius, 1, radius],
    );
    // Preserve the straight tangents at each end of the paired arc.
    if (ends.length === 2) {
      w.rod("wire", path[0].toArray(), path[1].toArray(), wire, 8);
      w.rod(
        "wire",
        path[path.length - 2].toArray(),
        path[path.length - 1].toArray(),
        wire,
        8,
      );
      w.place(
        "wire",
        new TubeGeometry(
          new CatmullRomCurve3(path.slice(1, -1)),
          16,
          wire,
          8,
          false,
        ),
      );
    } else {
      w.place(
        "wire",
        new TubeGeometry(new CatmullRomCurve3(path), 106, wire, 7, false),
      );
    }
  }
}
