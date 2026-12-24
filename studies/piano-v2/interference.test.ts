import { writeFileSync } from "node:fs";
import {
  Box3,
  type BufferGeometry,
  type Group,
  InstancedMesh,
  Line3,
  Matrix4,
  Mesh,
  Vector3,
} from "three";
import { MeshBVH } from "three-mesh-bvh";
import { expect, it } from "vitest";
import { instrument } from "../grand-d/instrument";
import {
  balance,
  centre,
  checkPoint,
  course,
  knuckle,
  restAngle,
  turn,
  wireX,
  type ZY,
} from "../grand-key/motion";
import { nap } from "./nap";
import { button, departure, phases, sample } from "./regulation";
import { action as assembly } from "./rig";

// The action occupies a narrow cutout in D. Pins, bearings, pads, fixed
// joints and original wire bearings must touch. Other penetration is a
// regression. This is a sampled surface screen, not elastic contact FEM.
const joints = [
  /^frame\.walnut D\.key-cabinet\.lacquer$/,
  // Threaded fasteners pass into the fixed rail at their mounting holes.
  /^stand\.cast rails\.(nickel|brass|thread)$/,
  /^key\.(ivorySide|felt) frame\.steel$/,
  /^key\.(maple|felt|leather) frame\.brass$/,
  /^key\.(maple|felt) frame\.wool$/,
  /^lever\.wool key\.gold$/,
  /^jack\.felt lever\.maple$/,
  /^lever\.(felt|brass|steel|leather) rails\.maple$/,
  /^(jack|fork)\.maple lever\.(felt|brass|steel|leather)$/,
  /^hammer\.maple rails\.(brass|felt|steel|leather)$/,
  /^lift\.(felt|brass|steel|leather) frame\.maple$/,
  /^damper\.steel (frame|lift)\.(maple|brass|felt|walnut|steel)$/,
  /^strings\.wire D\.(soundboard\.treble(Cap|Cut)|key-courses\.wire)$/,
  /^lift\.wool key\.felt$/,
  /^jack\.leather rails\.felt$/,
  /^strings\.wire hammer\.wool$/,
];
// Exact planes of stationary butt joints on the removable demonstration
// stand. Assert their contact separately from the permissible fasteners.
// A crossing even 0.001 mm outside these planes must still fail the sweep.
const faces: Partial<Record<string, (p: Vector3) => boolean>> = {
  "stand.maple frame.walnut": (p) =>
    [675, 675.5].some((y) => Math.abs(p.y * 1000 - y) < 0.001),
  "stand.maple frame.maple": (p) => Math.abs(p.x * 1000 - wireX + 8.6) < 0.001,
  "stand.cast rails.maple": (p) =>
    [745.3, 790.9, 779.08].some((y) => Math.abs(p.y * 1000 - y) < 0.001),
};
it("keeps the active Do4 clear of the cabinet, neighbouring notes and moving members", () => {
  const rig = assembly();
  const base = instrument(16);
  base.pose(true);
  const insert = rig.install(base.piano);
  insert.switchModel(false);
  base.piano.updateMatrixWorld();
  const refs = new Map<BufferGeometry, MeshBVH>();
  const pair = new Map<string, { samples: number[]; box: Box3 }>();
  const scope = new Box3(
    new Vector3(-0.26, 0.673, -0.53),
    new Vector3(-0.015, 0.928, 0.743),
  );
  function index(m: Mesh, part: string) {
    const geo = m.geometry as BufferGeometry;
    if (!geo.boundingBox) geo.computeBoundingBox();
    const count = m instanceof InstancedMesh ? m.count : 1;
    return Array.from({ length: count }, (_, i) => {
      const instance = new Matrix4();
      if (m instanceof InstancedMesh) m.getMatrixAt(i, instance);
      const world = new Matrix4().multiplyMatrices(m.matrixWorld, instance);
      if (!geo.boundingBox) throw Error("Missing bounds");
      const box = geo.boundingBox.clone().applyMatrix4(world);
      function bvh() {
        const tree = refs.get(geo) ?? new MeshBVH(geo);
        refs.set(geo, tree);
        return tree;
      }
      return { part, m, bvh, instance, world, box, name: `${part}.${m.name}` };
    });
  }
  const objects = Object.entries(rig.parts).flatMap(([part, g]) =>
    g.children.flatMap((m) => (m instanceof Mesh ? index(m, part) : [])),
  );
  const fixed: typeof objects = [];
  base.piano.traverseVisible((m) => {
    if (m instanceof Mesh)
      fixed.push(
        ...index(m, `D.${m.parent?.name}`).filter((a) =>
          a.box.intersectsBox(scope),
        ),
      );
  });
  const line = new Line3(),
    point = new Vector3(),
    mid = new Vector3(),
    hit = new Vector3();
  const relative = new Matrix4();
  const checkedFaces = new Set<string>();
  let k = 0;
  const size = Number(process.env.PIANO_N ?? 16);
  const tests = [...fixed, ...objects];
  const sweep = [
    ...new Set([
      0,
      ...Array.from({ length: size + 1 }, (_, i) => i / size),
      departure,
      ...Object.values(phases),
    ]),
  ].sort((a, b) => a - b);
  for (const n of sweep) {
    rig.move(sample(n), Math.max(0, (n - phases.strike) * 2.1));
    rig.root.updateMatrixWorld();
    for (const a of objects) {
      if (a.part === "strings" || a.m.userData.flexible) {
        a.m.geometry.computeBoundingBox();
        a.bvh().refit();
      }
      a.world.multiplyMatrices(a.m.matrixWorld, a.instance);
      if (!a.m.geometry.boundingBox) throw Error("Missing bounds");
      a.box.copy(a.m.geometry.boundingBox).applyMatrix4(a.world);
    }
    for (const a of objects)
      for (const b of tests) {
        if (a === b) break;
        if (a.part === "stand" && b.part.startsWith("D.")) continue;
        if (a.part === b.part || !a.box.intersectsBox(b.box)) continue;
        const id = `${a.name} ${b.name}`;
        const seating = faces[id];
        if (seating && n !== 0) continue; // all these members are stationary
        if (pair.get(id)?.samples.includes(n)) continue;
        relative.copy(a.world).invert().multiply(b.world);
        let contact = pair.get(id);

        a.bvh().bvhcast(b.bvh(), relative, {
          intersectsTriangles: (t, u) => {
            // This version of three-mesh-bvh supports suppressLog in JS
            // but its bundled declaration only lists the first two arguments.
            const test = t as typeof t & {
              intersectsTriangle(
                other: typeof u,
                line: Line3,
                suppressLog: boolean,
              ): boolean;
            };
            if (!test.intersectsTriangle(u, line, Boolean(seating)))
              return false;
            line.getCenter(mid);
            if (
              t.closestPointToPoint(mid, hit).distanceTo(mid) > 1e-3 ||
              u.closestPointToPoint(mid, hit).distanceTo(mid) > 1e-3
            )
              return false;
            if (seating) {
              const a1 = point.copy(line.start).applyMatrix4(a.world);
              const a2 = hit.copy(line.end).applyMatrix4(a.world);
              if (!seating(a1) || !seating(a2))
                throw Error(
                  `${id} crossed a seat at ${a1.toArray()} – ${a2.toArray()}`,
                );
              checkedFaces.add(id);
              return false;
            }
            if (!contact) {
              contact = { samples: [], box: new Box3() };
              pair.set(id, contact);
            }
            if (!contact.samples.includes(n)) contact.samples.push(n);
            contact.box.expandByPoint(
              point.copy(line.start).applyMatrix4(a.world),
            );
            contact.box.expandByPoint(
              point.copy(line.end).applyMatrix4(a.world),
            );
            k++;
            return true;
          },
        });
      }
  }
  const fmt = (p: Vector3) =>
    p
      .toArray()
      .map((n) => (n * 1e3).toFixed(2))
      .join(",");
  if (process.env.PIANO_CONTACTS)
    writeFileSync(
      process.env.PIANO_CONTACTS,
      `${Array.from(pair, ([name, { samples, box }]) => [name, samples.length < 9 ? samples.join(",") : samples.length, fmt(box.min), "–", fmt(box.max)].join(" ")).join("\n")}\n${k} hits, ${fixed.length} m\n`,
    );
  expect(fixed.length).toBeGreaterThan(650);
  expect([...checkedFaces].sort()).toEqual(Object.keys(faces).sort());
  expect(
    Array.from(pair.keys()).filter((id) => !joints.some((r) => r.test(id))),
  ).toEqual([]);
  const seated = pair.get("jack.felt lever.maple")?.samples ?? [];
  expect(seated.length).toBeGreaterThan(0);
  for (const t of seated) {
    const pose = sample(t);
    expect(pose.fly).toBeCloseTo(pose.wippen, 5);
  }
  for (const t of pair.get("jack.leather rails.felt")?.samples ?? []) {
    expect(t).toBeGreaterThanOrEqual(phases.escapement);
    expect(sample(t).heel[1]).toBeCloseTo(button[1], 5);
  }
  expect(pair.get("strings.wire hammer.wool")?.samples).toEqual([
    phases.strike,
  ]);
  expect(pair.get("key.felt frame.wool")?.samples).toContain(phases.held);
  expect(pair.get("lift.wool key.felt")?.samples).toContain(
    phases.transmission,
  );
  expect(pair.get("key.maple frame.brass")?.samples.length).toBe(sweep.length);
  insert.switchModel(true);
  expect(
    insert.swaps.every(
      ({ original, context }) => original.visible && !context.visible,
    ),
  ).toBe(true);
  insert.detach();
  base.dispose();
  rig.dispose();
}, 60000);

function distanceTo(group: Group, name: string) {
  // The bearing faces are in the merged solid, separate from instanced fasteners.
  const mesh = group.children.find(
    (m) => m.name === name && !(m instanceof InstancedMesh),
  );
  if (!(mesh instanceof Mesh)) throw Error(`Missing ${name}`);
  const tree = new MeshBVH(mesh.geometry);
  return (x: number, y: number, z: number) => {
    const p = mesh.worldToLocal(new Vector3(x, y, z).multiplyScalar(0.001));
    const hit = tree.closestPointToPoint(p);
    if (!hit) throw Error("No triangles");
    return hit.distance;
  };
}
it("seats the pinblock, guide rail and three action rails on the removable mounts", () => {
  const rig = assembly();
  rig.root.updateMatrixWorld(true);
  rig.anchorsOnly.updateMatrixWorld(true);
  const wood = distanceTo(rig.parts.stand, "maple"),
    cast = distanceTo(rig.parts.stand, "cast");
  const frame = distanceTo(rig.parts.frame, "walnut"),
    guide = distanceTo(rig.parts.frame, "maple");
  const rails = distanceTo(rig.parts.rails, "maple"),
    block = distanceTo(rig.anchorsOnly, "maple");
  function meet(
    a: typeof wood,
    b: typeof wood,
    x: number,
    y: number,
    z: number,
  ) {
    expect(a(x, y, z), `stand ${x} ${y} ${z}`).toBeLessThan(0.001);
    expect(b(x, y, z), `seat ${x} ${y} ${z}`).toBeLessThan(0.001);
  }
  meet(wood, block, -23, 863.8, 437);
  meet(wood, guide, wireX - 8.6, 832, 280);
  for (const [x, z] of [
    [-59.3, 707],
    [-44.34, 502],
    [wireX, 273],
  ])
    meet(wood, frame, x, 675, z);
  meet(wood, frame, wireX, 675.5, 234);
  meet(cast, rails, -33.54, 745.3, 341);
  meet(cast, rails, -33.54, 790.9, 460.7);
  meet(cast, rails, -33.54, 779.08, 449);
  rig.dispose();
});
it("checks actual mesh distances to each of the three steel centre lines", () => {
  const rig = assembly();
  const head = distanceTo(rig.parts.hammer, "wool"),
    pad = distanceTo(rig.parts.damper, "wool");
  for (const t of [
    0,
    departure,
    departure + 0.002,
    0.21,
    0.34,
    0.44,
    0.54,
    0.79,
    phases.damped - 0.002,
    phases.damped,
    1,
  ]) {
    const pose = sample(t);
    rig.move(pose, 0);
    rig.root.updateMatrixWorld();
    const places = course.voices.map(({ dx }) => {
      const h = head(course.at(312) + dx, course.level, 312) - course.r;
      const d = pad(course.at(291) + dx, course.level, 291) - course.r;
      return [h, d];
    });
    if (process.env.PIANO_N) console.log("joints", t, JSON.stringify(places));
    for (const [h, d] of places) {
      expect(h).toBeGreaterThan(-0.001);
      if (t === phases.strike) expect(h).toBeLessThan(0.001);
      else expect(h).toBeGreaterThan(1.3);
      // The V grooves in D rise at 45°. Their clearance starts at
      // lift / √2 and tends to the vertical travel beyond the chamfer.
      expect(d).toBeGreaterThan(pose.lifter * Math.SQRT1_2 - 0.001);
      expect(d).toBeLessThan(pose.lifter + 0.001);
      if (!pose.lifter) expect(Math.abs(d)).toBeLessThan(0.001);
    }
  }
  rig.dispose();
});
it("checks the backcheck leather against the curved wooden tail along the complete travel", () => {
  const rig = assembly();
  const wood = rig.parts.hammer.children.find(
    (m) => m.name === "maple",
  ) as Mesh;
  const a = wood.geometry.getAttribute("position");
  const samples = new Map<string, ZY>();
  for (let i = 0; i < a.count; i++) {
    const z = a.getZ(i),
      y = a.getY(i);
    if (z < 330 && y < 837) samples.set(`${z} ${y}`, [z, y]);
  }
  let nearest = Infinity,
    rest = Infinity,
    atCheck = Infinity,
    early = Infinity,
    where = 0;
  for (let i = 0; i <= 1000; i++) {
    const p = sample(i / 1000);
    for (const v of samples.values()) {
      const u = turn(
        turn(turn(v, centre, p.hammer), balance, -p.key),
        checkPoint,
        -Math.asin(0.2),
      );
      if (u[1] > checkPoint[1] + 3.55 || u[1] < checkPoint[1] - 12.8) continue;
      const gap = u[0] - (checkPoint[0] - 2.8);
      if (gap < nearest) {
        nearest = gap;
        where = i / 1000;
      }
      if (i === 540) atCheck = Math.min(gap, atCheck);
      if (i === 0) rest = Math.min(gap, rest);
      if (i <= 440) early = Math.min(gap, early);
    }
  }
  if (process.env.PIANO_N)
    console.log({ nearest, where, atCheck, rest, early });
  expect(samples.size).toBeGreaterThan(24);
  expect(rest).toBeGreaterThan(0);
  expect(early).toBeGreaterThan(0);
  expect(nearest).toBeGreaterThan(-0.001);
  expect(where).toBe(phases.rebound);
  expect(Math.abs(atCheck)).toBeLessThan(0.005);
  rig.dispose();
});

it("keeps the knuckle pile off the exposed maple tongue", () => {
  const rig = assembly();
  const pile = nap([rig.parts.hammer]);
  const mesh = rig.parts.hammer.getObjectByName("pile") as Mesh;
  const vertices = mesh.geometry.getAttribute("position");
  let crossings = 0,
    leather = 0;
  for (let i = 2; i < vertices.count; i += 3) {
    if (vertices.getZ(i) < 380) continue;
    const [z, y] = turn(
      [vertices.getZ(i), vertices.getY(i)],
      centre,
      restAngle,
    );
    if (Math.abs(z - knuckle[0]) > 6) continue;
    if (
      Math.abs(z - knuckle[0]) < 0.76 &&
      y > knuckle[1] &&
      y < knuckle[1] + 8.25
    )
      crossings++;
    if (Math.abs(z - knuckle[0]) > 3.5 && y > knuckle[1]) leather++;
  }
  pile.dispose();
  rig.dispose();
  expect(leather).toBeGreaterThan(32);
  expect(crossings).toBe(0);
});
