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
import { assembly } from "./assembly";
import {
  balance,
  button,
  centre,
  checkPoint,
  course,
  phases,
  sample,
  turn,
  type ZY,
} from "./motion";

// The action occupies a narrow cutout in D. Pins, bearings, pads, fixed
// joints and original wire bearings must touch. Other penetration is a
// regression. This is a sampled surface screen, not elastic contact FEM.
const joints = [
  /^frame\.walnut D\.key-cabinet\.lacquer$/,
  /^stand\.(castShade|nickel) rails\.(maple|walnut|brass|gold)$/,
  /^key\.(ivorySide|felt) frame\.steel$/,
  /^key\.(maple|felt|leather) frame\.brass$/,
  /^key\.(maple|felt) frame\.wool$/,
  /^lever\.wool key\.gold$/,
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
  let k = 0;
  const size = Number(process.env.KEY_N ?? 16);
  const tests = [...fixed, ...objects];
  const sweep = [
    ...new Set([
      0,
      ...Array.from({ length: size + 1 }, (_, i) => i / size),
      ...Object.values(phases),
    ]),
  ].sort((a, b) => a - b);
  for (const n of sweep) {
    rig.move(sample(n), Math.max(0, (n - phases.strike) * 2.1));
    rig.root.updateMatrixWorld();
    for (const a of objects) {
      if (a.part === "strings") {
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
        if (pair.get(id)?.samples.includes(n)) continue;
        relative.copy(a.world).invert().multiply(b.world);
        let contact = pair.get(id);

        a.bvh().bvhcast(b.bvh(), relative, {
          intersectsTriangles: (t, u) => {
            if (!t.intersectsTriangle(u, line)) return false;
            line.getCenter(mid);
            if (
              t.closestPointToPoint(mid, hit).distanceTo(mid) > 1e-3 ||
              u.closestPointToPoint(mid, hit).distanceTo(mid) > 1e-3
            )
              return false;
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
  if (process.env.KEY_OUT)
    writeFileSync(
      process.env.KEY_OUT,
      `${Array.from(pair, ([name, { samples, box }]) => [name, samples.length < 9 ? samples.join(",") : samples.length, fmt(box.min), "–", fmt(box.max)].join(" ")).join("\n")}\n${k} hits, ${fixed.length} m\n`,
    );
  expect(fixed.length).toBeGreaterThan(650);
  expect(
    Array.from(pair.keys()).filter((id) => !joints.some((r) => r.test(id))),
  ).toEqual([]);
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
  const mesh = group.children.find((m) => m.name === name);
  if (!(mesh instanceof Mesh)) throw Error(`Missing ${name}`);
  const tree = new MeshBVH(mesh.geometry);
  return (x: number, y: number, z: number) => {
    const p = mesh.worldToLocal(new Vector3(x, y, z).multiplyScalar(0.001));
    const hit = tree.closestPointToPoint(p);
    if (!hit) throw Error("No triangles");
    return hit.distance;
  };
}
it("checks actual mesh distances to each of the three steel centre lines", () => {
  const rig = assembly();
  const head = distanceTo(rig.parts.hammer, "wool"),
    pad = distanceTo(rig.parts.damper, "wool");
  for (const t of [0, 0.34, 0.44, 0.54, 0.93]) {
    const pose = sample(t);
    rig.move(pose, 0);
    rig.root.updateMatrixWorld();
    const places = course.voices.map(({ dx }) => {
      const h = head(course.at(312) + dx, course.level, 312) - course.r;
      const d = pad(course.at(291) + dx, course.level, 291) - course.r;
      return [h, d];
    });
    if (process.env.KEY_N) console.log("joints", t, JSON.stringify(places));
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
  if (process.env.KEY_N) console.log({ nearest, where, atCheck, rest, early });
  expect(samples.size).toBeGreaterThan(24);
  expect(rest).toBeGreaterThan(0);
  expect(early).toBeGreaterThan(0);
  expect(nearest).toBeGreaterThan(-0.001);
  expect(where).toBe(phases.rebound);
  expect(Math.abs(atCheck)).toBeLessThan(0.005);
  rig.dispose();
});
