import {
  type BufferGeometry,
  type Group,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Ray,
  Triangle,
  Vector3,
} from "three";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { course, tangent } from "../grand-key/motion";
import { Divider, release } from "../grand-key/partition";
import { stringing } from "../grand-d/strings";
import type { Finish } from "../grand-d/surfaces";
import { Workshop } from "../grand-d/workshop";
import { hammerBank } from "./hammer-bank";
import { phases, sample } from "./regulation";
import { seats } from "./seats";
import { mechanism } from "./surfaces";
import { indexStatic } from "./vertices";

const looks = ["A", "B", "C"] as const;
const { level, voices, slope, r, at } = course;
const norm = Math.hypot(1, slope);
const part = (group: Group, name: string) =>
  group.getObjectByName(name) as Mesh<BufferGeometry>;

// Cast in the neutral wire frame at the actual triangles. A zero gap in
// the pose alone would not reveal a wrongly mounted or reshaped cover.
function distanceToWire(
  mesh: Mesh<BufferGeometry>,
  origin: Vector3,
  normal: Vector3,
) {
  const {
    index,
    attributes: { position: p },
  } = mesh.geometry;
  const face = new Triangle(),
    hit = new Vector3();
  const vertex = (i: number) => index?.getX(i) ?? i;
  if (!mesh.parent) throw Error("Garniture sans support");
  const frame = mesh.parent.matrix;
  const ray = new Ray(origin.clone(), normal.normalize()).applyMatrix4(
    frame.clone().invert(),
  );
  let shortest = Infinity;
  for (let i = 0; i < (index?.count ?? p.count); i += 3) {
    face.setFromAttributeAndIndices(p, vertex(i), vertex(i + 1), vertex(i + 2));
    if (ray.intersectTriangle(face.a, face.b, face.c, false, hit))
      shortest = Math.min(shortest, hit.applyMatrix4(frame).distanceTo(origin));
  }
  return shortest - r;
}

function envelope(mesh: Mesh<BufferGeometry>, head: boolean) {
  const { position: p } = mesh.geometry.attributes;
  if (!mesh.parent) throw Error("Duvet sans support");
  // Only height matters for the neutral wire envelope. Project every vertex
  // on the vertical axis of the rigid parent, including the loose fibres.
  const m = mesh.parent.matrix.elements;
  let nearest = Infinity;
  for (let i = 0; i < p.count; i++) {
    if (head && p.getZ(i) > 342) continue;
    const y = m[1] * p.getX(i) + m[5] * p.getY(i) + m[9] * p.getZ(i) + m[13];
    nearest = Math.min(nearest, head ? tangent - y : y - level - r);
  }
  return nearest;
}

describe("Feutres mobiles du Do4", () => {
  // Build once, as in the actual visit. Restore the original pose and
  // finish before each independent measurement. Disposal has its own rig.
  let rig: ReturnType<typeof mechanism>;
  beforeAll(() => {
    rig = mechanism();
    indexStatic(rig.root);
  });
  beforeEach(() => {
    rig.felts("A");
    rig.move(sample(0), 0);
    rig.fibres(0);
  });
  afterAll(() => rig.dispose());

  it("retrouve les trois tangentes de frappe et les douze flancs des deux patins au repos", () => {
    const { hammer, damper } = rig.parts;
    const head = part(hammer, "wool"),
      pads = part(damper, "wool");
    const witness = head.geometry;
    expect(voices).toHaveLength(3);
    for (const look of [...looks, "A"] as const) {
      rig.felts(look);
      expect(head.geometry === witness).toBe(look !== "C");
      for (const phase of [
        phases.rest,
        phases.strike,
        phases.rebound,
        phases.released,
      ]) {
        const pose = sample(phase);
        rig.move(pose, 0);
        hammer.updateMatrix();
        damper.updateMatrix();
        for (const { dx } of voices) {
          const gap = distanceToWire(
            head,
            new Vector3(at(312) + dx, level, 312),
            new Vector3(0, -1, 0),
          );
          if (phase === phases.strike)
            expect(Math.abs(gap)).toBeLessThan(0.0001);
          else expect(gap).toBeGreaterThan(10);
          for (const pad of [-1, 1]) {
            const z = 281 + (pad * 10.4) / norm;
            for (const flank of [-1, 1]) {
              const gap = distanceToWire(
                pads,
                new Vector3(at(z) + dx, level, z),
                new Vector3(flank / norm, 1, (-flank * slope) / norm),
              );
              if (!pose.lifter) expect(Math.abs(gap)).toBeLessThan(0.0001);
              else expect(gap).toBeGreaterThan(1);
            }
          }
        }
      }
    }
  });

  it("dégage le duvet, y compris au sommet et sur les retours du marteau", () => {
    const { hammer, damper } = rig.parts;
    const head = part(hammer, "wool"),
      pile = part(hammer, "pile"),
      ends = part(damper, "pile");
    for (const look of ["A", "C"] as const) {
      rig.felts(look);
      const crossed: number[] = [];
      let gap = Infinity,
        loose = Infinity;
      for (let i = 0; i <= 200; i++) {
        const phase = i / 200;
        rig.move(sample(phase), 0);
        hammer.updateMatrix();
        damper.updateMatrix();
        const clearance = envelope(head, true);
        if (clearance < 0.0001) crossed.push(phase);
        gap = Math.min(gap, envelope(pile, true));
        loose = Math.min(loose, envelope(ends, false));
      }
      expect(crossed).toEqual([phases.strike]);
      expect(gap).toBeGreaterThan(0.05);
      expect(loose).toBeGreaterThan(0.15);
      rig.fibres(0);
      expect(pile.visible || ends.visible).toBe(false);
      rig.fibres(19);
      for (const lock of [pile, ends]) {
        expect(lock.visible).toBe(true);
        expect(lock.castShadow).toBe(false);
        expect(lock.raycast).not.toBe(Mesh.prototype.raycast);
      }
    }
  });
  it("met à jour les ombres quand la répétition fige la phase des cordes ou quand seule la pédale se lève", () => {
    const contact = seats();
    const head = contact.uniforms.headAndLift.value;
    const strike = sample(phases.strike);
    for (const phase of [
      0,
      phases.strike,
      phases.rebound,
      phases.held,
      0.88,
      0,
    ]) {
      const pose = sample(phase);
      contact.update({ ...pose, phase: 0 });
      expect(head.w).toBeCloseTo(pose.gap, 8);
      expect(head.z).toEqual(pose.lifter);
    }
    contact.update({ ...sample(0), lifter: strike.lifter });
    expect(head.z).toEqual(strike.lifter);
    expect(head.w).toBeCloseTo(46);
  });
  it("préserve le rouleau et son duvet dans le lot partagé avec la couronne", () => {
    function roller(look: (typeof looks)[number]) {
      rig.felts(look);
      return ["wool", "pile", "bassCut"].map((kind) => {
        const { position: p, color } = part(rig.parts.hammer, kind).geometry
          .attributes;
        const values: number[] = [];
        for (let i = 0; i < p.count; i++) {
          if (p.getZ(i) <= 370) continue;
          values.push(p.getX(i), p.getY(i), p.getZ(i));
          if (color)
            values.push(
              color.getX(i),
              color.getY(i),
              color.getZ(i),
              color.getW(i),
            );
        }
        expect(values.length).toBeGreaterThan(0);
        return new Float32Array(values);
      });
    }
    const initial = roller("A");
    for (const [i, values] of roller("C").entries())
      expect(
        values.every((v, j) => v === initial[i][j]) &&
          values.length === initial[i].length,
      ).toBe(true);
  });
});

it("réutilise les variantes et libère aussi la géométrie hors champ", () => {
  const rig = mechanism();
  const meshes = [
    part(rig.parts.hammer, "wool"),
    part(rig.parts.hammer, "pile"),
    part(rig.parts.damper, "pile"),
  ];
  const reference = meshes.map((m) => m.geometry);
  rig.felts("C");
  const alt = meshes.map((m) => m.geometry);
  const disposed = new Set<string>();
  for (const g of [...reference, ...alt])
    g.addEventListener("dispose", () => disposed.add(g.uuid));
  try {
    for (let i = 0; i < 30; i++)
      for (const look of looks) {
        rig.felts(look);
        for (const [j, m] of meshes.entries())
          expect(m.geometry).toBe((look === "C" ? alt : reference)[j]);
      }
  } finally {
    rig.dispose();
  }
  expect(disposed.size).toBe(6);
});

it("réserve les profils aux 88 ou 87 têtes de la rangée et garde les patins, pivots et calques de D", () => {
  const palette = new Proxy({} as Record<Finish, MeshStandardMaterial>, {
    get(target, key: Finish) {
      target[key] ??= new MeshStandardMaterial();
      return target[key];
    },
  });
  const groups = [new Workshop(), new Divider("courses")].map((w) => {
    stringing(w);
    return w.group(palette, "courses");
  });
  const wool = groups.map((g) =>
    g.children.filter((m): m is Mesh => m instanceof Mesh && m.name === "wool"),
  );
  const heads = wool
    .flat()
    .filter((m): m is InstancedMesh => m instanceof InstancedMesh);
  const patches = wool.flat().filter((m) => !(m instanceof InstancedMesh));
  expect(heads.map((h) => h.count)).toEqual([88, 87]);
  expect(patches).toHaveLength(2);
  const originals = heads.map((h) => h.geometry);
  const pads = patches.map((h) => h.geometry);
  const axes = heads.map((h) => h.instanceMatrix.clone());
  const before = palette.wool.onBeforeCompile;
  const rack = hammerBank(groups);
  try {
    for (const look of [...looks, "A", "C"] as const) {
      rack.set(look);
      for (const [i, head] of heads.entries()) {
        expect(head.geometry === originals[i]).toBe(look !== "C");
        expect(head.instanceMatrix.array).toEqual(axes[i].array);
        expect(patches[i].geometry).toBe(pads[i]);
        expect(head.name).toBe("wool");
      }
    }
  } finally {
    rack.dispose();
    for (const [i, head] of heads.entries())
      expect(head.geometry).toBe(originals[i]);
    expect(palette.wool.onBeforeCompile).toBe(before);
    for (const group of groups) release(group);
    for (const mat of Object.values(palette)) mat.dispose();
  }
});
