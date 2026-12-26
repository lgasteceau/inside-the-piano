import {
  BufferGeometry,
  CatmullRomCurve3,
  DynamicDrawUsage,
  Float32BufferAttribute,
  InstancedBufferAttribute,
  InstancedMesh,
  type Material,
  Matrix4,
  type Object3D,
  type OrthographicCamera,
  TubeGeometry,
  Vector3,
} from "three";
import { scalePlan, windRadius } from "./layout";
import { collarTurns, copperEnd, copperStart, winding } from "./winding";

// Coarse and fine meshes use the same bearing points, handedness and
// integer number of turns. These dimensions belong to D, not Estonia.
export function stringDetails() {
  const plan = scalePlan();
  const copper = plan
    .filter((c) => c.bass)
    .flatMap((c) => {
      const length =
        (copperEnd - copperStart(c.midi, c.bz)) * Math.hypot(1, c.slope);
      const roll = winding(c.r, c.core, length);
      return c.voices.map(() => ({
        ...roll,
        r: c.r,
        midi: c.midi,
        body: roll.turns - 2 * collarTurns,
      }));
    });
  const pins = plan.flatMap((c) =>
    c.voices.map((v) => ({
      x: (v.windX - v.pinX) / windRadius,
      z: (v.windZ - v.pinZ) / windRadius,
      pinX: v.pinX,
      pinZ: v.pinZ,
    })),
  );
  return { copper, pins };
}

export const blockTurns = 8;
const sides = 24,
  rows = 8;
const capacity = 384;
const tau = Math.PI * 2;

// One watertight helical strip per block, shared by all gauges.
// The last angular column at turn k coincides with the first at k+1.
// In the vertex shader the profile is scaled and cut at the two collars.
export function reliefBlock() {
  const geometry = new BufferGeometry();
  const p: number[] = [],
    n: number[] = [],
    uv: number[] = [],
    indices: number[] = [];
  for (let j = 0; j <= rows * blockTurns; j++) {
    for (let i = 0; i <= sides; i++) {
      const x = Math.cos((tau * i) / sides),
        z = -Math.sin((tau * i) / sides);
      p.push(x, i / sides + j / rows - 0.5, z);
      n.push(x, 0, z);
      uv.push(i / sides, j / rows);
      const v = j * (sides + 1) + i;
      if (i < sides && j < rows * blockTurns)
        indices.push(
          v,
          v + 1,
          v + sides + 1,
          v + 1,
          v + sides + 2,
          v + sides + 1,
        );
    }
  }
  geometry.setAttribute("position", new Float32BufferAttribute(p, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(n, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  return geometry;
}

// The free end returns into the pin. The bend and turn count are visual
// choices, not a reconstruction of a drilled hole in a particular piano.
export function coilPath() {
  const nodes = Array.from({ length: 65 }, (_, i) => {
    const t = i / 24,
      angle = tau * t;
    return new Vector3(
      windRadius * Math.cos(angle),
      0.55 + 1.14 * t,
      windRadius * Math.sin(angle),
    );
  });
  for (const [t, r, y] of [
    [2.7, 3.83, 3.62],
    [2.726, 3.56, 3.655],
    [2.746, 2.88, 3.67],
  ]) {
    nodes.push(new Vector3(r * Math.cos(t * tau), y, r * Math.sin(t * tau)));
  }
  // Embed the butt joint into the lead, which has an octagonal section.
  // Keep the first full turn tangent at the exact seat.
  nodes.unshift(new Vector3(windRadius, 0.53, -0.4));
  return new CatmullRomCurve3(nodes);
}

function ease(x: number, a: number, b: number) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

// Turn pitch projected onto the sensor, including foreshortening. End-on
// views never receive a dense stack of unresolved circles. Below six
// effective pixels the filtered copper surface carries the detail alone.
const firstPitch = 6;
export const reliefWeight = (pixels: number) => ease(pixels, firstPitch, 10.8);

// An almost edge-on camera can project all 33 wound strings onto one
// narrow strip. Reserve both partially used blocks and a turn of overlap
// per course. Use unrounded coverage so crossing an eight-turn boundary
// never toggles neighbouring strings or drops a random voice.
export function coverageGain(demand: number, count: number) {
  const full = capacity - count * (2 + 1 / blockTurns);
  return 1 - ease(demand, full * 0.6, full);
}

// Require both resolvable pixels and an actual close-up. At fixed framing
// a denser panel alone should not deepen grooves or multiply geometry.
// 720/6 = 120 turns across the short edge when the first relief appears.
export const detailScale = (width: number, height: number) =>
  Math.min(1, 720 / Math.min(width, height));

// Clip the axis to a padded orthographic viewport. The collinear case is
// handled without dividing by zero. The fragment program never cuts a
// string at the screen boundary.
export function clippedTurns(
  a: Vector3,
  b: Vector3,
  px: number,
  py: number,
  turns: number,
) {
  let lo = 0,
    hi = 1;
  for (const dim of ["x", "y"] as const) {
    const limit = 1 + (dim === "x" ? px : py);
    const origin = a[dim],
      delta = b[dim] - origin;
    if (Math.abs(delta) < 1e-8) {
      if (Math.abs(origin) > limit) return;
    } else {
      const first = (-limit - origin) / delta,
        last = (limit - origin) / delta;
      lo = Math.max(lo, Math.min(first, last));
      hi = Math.min(hi, Math.max(first, last));
    }
    if (hi < lo) return;
  }
  // Overhang of a turn is [-.5, 1.5]. Start on a fixed grid to keep
  // identical triangles through a pan, including at a block boundary.
  const first = Math.max(0, Math.floor((lo * turns + 0.5) / blockTurns));
  const last = Math.floor((hi * turns + 1.5) / blockTurns);
  return {
    start: first * blockTurns - 1,
    count: last - first + 1,
    coverage: ((hi - lo) * turns) / blockTurns,
  };
}

function batch(g: BufferGeometry, material: Material, count: number) {
  const result = new InstancedMesh(g, material, count);
  result.instanceMatrix.setUsage(DynamicDrawUsage);
  result.count = 0;
  result.frustumCulled = false;
  result.receiveShadow = true;
  result.raycast = () => {};
  result.visible = false;
  return result;
}
function release(m: InstancedMesh | undefined) {
  if (!m) return;
  m.removeFromParent();
  m.dispose();
  m.geometry.dispose();
}
function update(m: InstancedMesh, count: number) {
  m.count = count;
  m.visible = count > 0;
  if (!count) return;
  m.instanceMatrix.clearUpdateRanges();
  m.instanceMatrix.addUpdateRange(0, count * 16);
  m.instanceMatrix.needsUpdate = true;
}
export function magnifiedStrings(
  group: Object3D,
  plan: ReturnType<typeof stringDetails>,
) {
  const cylinder = group.children.find((o) => o.name === "copper");
  const windings = group.children.find((o) => o.name === "thread");
  const steel = group.children.find(
    (o) => o.name === "wire" && o instanceof InstancedMesh,
  );
  if (
    !(cylinder instanceof InstancedMesh) ||
    !(windings instanceof InstancedMesh) ||
    !(steel instanceof InstancedMesh) ||
    cylinder.count !== plan.copper.length ||
    windings.count !== plan.pins.length
  )
    throw Error("Plan de cordes différent du modèle D");
  const base = new InstancedBufferAttribute(
    new Float32Array(4 * cylinder.count),
    4,
  ).setUsage(DynamicDrawUsage);
  const seats = new InstancedBufferAttribute(
    new Float32Array(3 * windings.count),
    3,
  ).setUsage(DynamicDrawUsage);
  for (const [i, c] of plan.copper.entries())
    base.setXYZW(i, c.body, 0, -2, c.strand / c.r);
  for (const [i, v] of plan.pins.entries()) seats.setXYZ(i, v.x, v.z, 0);
  cylinder.geometry.setAttribute("windingPatch", base);
  windings.geometry.setAttribute("wireSeat", seats);
  let wire: InstancedMesh | undefined,
    patch: InstancedBufferAttribute | undefined,
    coil: InstancedMesh | undefined;
  const clip = new Matrix4(),
    matrix = new Matrix4();
  const a = new Vector3(),
    b = new Vector3();
  const status = {
    blocks: 0,
    pins: 0,
    strings: 0,
    max: 0,
    limited: 0,
    coverage: 1,
    coil: 0,
  };
  const regions = plan.copper.map(() => ({ start: 0, count: 0, gain: 0 }));
  let live = false;
  function reset() {
    if (!live) return;
    status.coil = 0;
    status.coverage = 1;
    for (let i = 0; i < base.count; i++) base.setY(i, 0);
    for (let i = 0; i < seats.count; i++) seats.setZ(i, 0);
    base.needsUpdate = seats.needsUpdate = true;
    if (wire) update(wire, 0);
    if (coil) update(coil, 0);
    status.blocks =
      status.pins =
      status.strings =
      status.limited =
      status.max =
        0;
    live = false;
  }
  const prepare = (
    camera: OrthographicCamera,
    width: number,
    height: number,
    strings: boolean,
    panel: boolean,
  ) => {
    const ppm = width * camera.projectionMatrix.elements[0] * 0.0005;
    const scale = detailScale(width, height);
    const density = scale * ppm;
    if (!group.visible || density < 2.1 || (!strings && !panel)) {
      reset();
      return;
    }
    live = true;
    status.blocks =
      status.pins =
      status.strings =
      status.limited =
      status.max =
        0;
    group.updateWorldMatrix(true, false);
    clip
      .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      .multiply(group.matrixWorld);
    // Normalised-device extent of 3 mm, padded for MSAA and the collar.
    const px = (6 * ppm) / width,
      py = (6 * ppm) / height;
    const source = cylinder.instanceMatrix.array;
    let demand = 0;
    for (let i = 0; i < base.count; i++) {
      const c = plan.copper[i];
      base.setY(i, 0);
      regions[i].gain = 0;
      if (!strings || density * c.pitch < firstPitch - 1) continue;
      const idx = i * 16;
      a.set(source[idx + 12], source[idx + 13], source[idx + 14]);
      b.set(source[idx + 4], source[idx + 5], source[idx + 6]);
      a.addScaledVector(b, -0.5);
      b.add(a).applyMatrix4(clip);
      a.applyMatrix4(clip);
      const part = clippedTurns(a, b, px, py, c.body);
      if (!part) continue;
      const visiblePitch =
        (0.5 * Math.hypot(width * (b.x - a.x), height * (b.y - a.y))) / c.body;
      const pitch = visiblePitch * scale;
      demand += part.coverage * ease(pitch, firstPitch - 1, firstPitch);
      regions[i].gain = reliefWeight(pitch);
      regions[i].start = part.start;
      regions[i].count = part.count;
    }
    status.coverage = coverageGain(demand, base.count);
    for (let i = 0; i < base.count; i++) {
      const c = plan.copper[i],
        part = regions[i];
      const amount = part.gain * status.coverage;
      if (!amount) continue;
      if (status.blocks + part.count > capacity) {
        status.limited++;
        continue;
      }
      if (!patch || !wire) {
        const g = reliefBlock();
        patch = new InstancedBufferAttribute(
          new Float32Array(4 * capacity),
          4,
        ).setUsage(DynamicDrawUsage);
        g.setAttribute("windingPatch", patch);
        wire = batch(g, cylinder.material, capacity);
        cylinder.add(wire);
      }
      status.strings++;
      status.max = Math.max(status.max, amount);
      base.setY(i, amount);
      cylinder.getMatrixAt(i, matrix);
      for (let j = 0; j < part.count; j++) {
        const k = status.blocks++;
        wire.setMatrixAt(k, matrix);
        patch.setXYZW(
          k,
          c.body,
          amount,
          part.start + j * blockTurns,
          c.strand / c.r,
        );
      }
    }
    if (wire && patch) {
      update(wire, status.blocks);
      if (status.blocks) {
        patch.clearUpdateRanges();
        patch.addUpdateRange(0, status.blocks * 4);
        patch.needsUpdate = true;
      }
    }
    base.needsUpdate = true;
    // At the pin the helix is tangent to the final segment from the rail.
    // The three broad rings recede into the shank as the round wire emerges.
    const projection = clip.elements;
    const turnPixels =
      1.14 *
      0.5 *
      scale *
      Math.hypot(width * projection[4], height * projection[5]);
    const amount = panel ? ease(turnPixels, 2.7, 5.9) : 0;
    for (let i = 0; i < seats.count; i++) {
      seats.setZ(i, 0);
      if (!amount) continue;
      const pin = plan.pins[i];
      a.set(pin.pinX, 897.7, pin.pinZ).applyMatrix4(clip);
      if (Math.abs(a.x) > 1 + 2 * px || Math.abs(a.y) > 1 + 2 * py) continue;
      if (!coil) {
        coil = batch(
          new TubeGeometry(coilPath(), 120, 0.49, 12, false),
          steel.material,
          windings.count,
        );
        windings.add(coil);
      }
      seats.setZ(i, amount);
      matrix.makeRotationY(-Math.atan2(pin.z, pin.x));
      const r = 1 - 0.27 * (1 - amount) ** 3;
      matrix.scale(b.set(r, 1, r));
      matrix.setPosition(pin.pinX, 896, pin.pinZ);
      coil.setMatrixAt(status.pins++, matrix);
    }
    status.coil = status.pins ? amount : 0;
    if (coil) update(coil, status.pins);
    seats.needsUpdate = true;
  };
  return {
    status,
    prepare,
    reset,
    dispose() {
      release(wire);
      release(coil);
    },
  };
}
