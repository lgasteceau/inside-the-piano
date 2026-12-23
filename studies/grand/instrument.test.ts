import {
  Box3,
  InstancedMesh,
  Line3,
  Mesh,
  MeshBasicMaterial,
  Raycaster,
  Vector3,
} from "three";
import { describe, expect, it, afterAll } from "vitest";
import {
  DIMENSIONS,
  REFERENCE_NOTES,
} from "../../src/components/anatomy/anatomy";
import { noteHasDamper, stringCount } from "../../src/types/piano";
import { aperture, lidPivot, propTip, propBase, storedTip } from "./cabinet";
import { instrument } from "./instrument";
import { keyLayout } from "./keyboard";
import { casterContact, legs } from "./hardware";
import { ribs, ribPath } from "./ribs";
import {
  agraffe,
  bridge,
  bridgeT,
  bridgeFace,
  ports,
  pressureZ,
  scalePlan,
  supports,
  windRadius,
} from "./strings";

const model = instrument();
const { piano, pose } = model;
afterAll(model.dispose);

describe("Grand studio · fabrication", () => {
  it("inscrit le piano fermé dans l’enveloppe du labo, roulettes au sol", () => {
    pose(false);
    const bounds = new Box3();
    for (const g of piano.children)
      if (g.visible) bounds.union(new Box3().setFromObject(g, true));
    const size = bounds.getSize(new Vector3());
    expect(bounds.min.y).toBeCloseTo(0, 3);
    const { width, height, depth } = DIMENSIONS.grand;
    expect(size.x).toBeCloseTo(width, 3);
    expect(size.y).toBeCloseTo(height, 3);
    expect(size.z).toBeCloseTo(depth, 3);
  });
  it("place la béquille sous son logement après rotation de la charnière", () => {
    pose(true);
    const lid = piano.children.find((g) => g.name === "cover" && g.visible);
    if (!lid) throw Error("Couvercle absent");
    expect(lid.rotation.z).toBe(aperture);
    expect(new Box3().setFromObject(lid, true).max.y).toBeCloseTo(1.75, 3);
    const unrotated = lid.worldToLocal(
      new Vector3(...propTip).multiplyScalar(0.001),
    );
    expect(unrotated.distanceTo(new Vector3(586, 958, 165))).toBeLessThan(0.01);
    const pivot = lid
      .localToWorld(new Vector3(...lidPivot))
      .multiplyScalar(1000);
    expect(pivot.distanceTo(new Vector3(...lidPivot))).toBeLessThan(0.001);
    pose(true, true);
    expect(
      piano.children.filter((g) => g.visible).map((g) => g.name),
    ).not.toContain("desk");
    expect(
      piano.children.filter((g) => g.visible).map((g) => g.name),
    ).not.toContain("cover");
  });
  it("fait porter chaque roulette sur sa bande de roulement après pivotement", () => {
    const base = piano.getObjectByName("legs");
    if (!base) throw Error("Pieds absents");
    base.updateWorldMatrix(true, true);
    for (const leg of legs) {
      const [x, , z] = casterContact(leg);
      const ray = new Raycaster(
        new Vector3(x * 0.001, -0.04, z * 0.001),
        new Vector3(0, 1, 0),
      );
      const hit = ray.intersectObject(base, true)[0];
      expect(hit.point.y).toBeCloseTo(0, 5);
    }
  });
  it("appuie chaque corde sur ses deux pointes sans empiéter sur les unissons", () => {
    const voices = scalePlan().flatMap((c) =>
      c.voices.map((v) => ({ ...c, ...v })),
    );
    let gap = Infinity;
    for (const wire of voices) {
      const {
        pins,
        core,
        pinRadius,
        slope,
        at,
        dx,
        bass,
        start,
        saddle,
        tailZ,
      } = wire;
      const gapFromCentre = (z: number) =>
        bridge(bass, bridgeT(bass, at(z) + dx))[1] - z;
      expect(gapFromCentre(start)).toBeCloseTo(16.75, 4);
      expect(gapFromCentre(saddle)).toBeCloseTo(35.2, 4);
      expect(gapFromCentre(tailZ)).toBeGreaterThan(50);
      expect(start).toBeLessThan(pins[0].z);
      expect(pins.map((p) => p.side)).toEqual([-1, 1]);
      for (const pin of pins) {
        const distance =
          ((pin.x - at(pin.z) - dx) * pin.side) / Math.hypot(1, slope);
        expect(Math.abs(distance - pinRadius - core)).toBeLessThan(0.01);
        for (const other of voices) {
          if (other === wire || wire.bass !== other.bass || pin.z < other.tailZ)
            continue;
          const d =
            Math.abs(pin.x - other.at(pin.z) - other.dx) /
            Math.hypot(1, other.slope);
          gap = Math.min(gap, d - other.core - pinRadius);
        }
      }
    }
    expect(gap).toBeGreaterThan(0.09);
  });
  it("perce réellement la fonte au centre de chaque ouïe", () => {
    piano.updateMatrixWorld(true);
    const frame = piano.getObjectByName("plate");
    if (!frame) throw Error("Cadre absent");
    for (const [x, z] of ports) {
      const ray = new Raycaster(
        new Vector3(x / 1000, 0.94, z / 1000),
        new Vector3(0, -1, 0),
      );
      expect(ray.intersectObject(frame, true).length, String([x, z])).toBe(0);
    }
  });
  it("perce une agrafe par groupe et laisse passer chaque fil d’acier", () => {
    const material = new MeshBasicMaterial();
    const profiles = new Map<string, Mesh>();
    for (const { voices, core } of scalePlan()) {
      const offsets = voices.map((v) => v.dx);
      const key = offsets.join(",");
      const mesh = profiles.get(key) ?? new Mesh(agraffe(offsets), material);
      profiles.set(key, mesh);
      const hit = (x: number, y: number) =>
        new Raycaster(
          new Vector3(x, y, 5),
          new Vector3(0, 0, -1),
        ).intersectObject(mesh).length;
      for (const dx of offsets) {
        expect(hit(dx, 1.52)).toBeGreaterThan(0);
        for (let i = 0; i < 8; i++) {
          const a = (Math.PI * i) / 4;
          if (hit(dx + core * Math.cos(a), core * Math.sin(a)))
            throw Error("Agrafe obstruée");
        }
      }
    }
    for (const mesh of profiles.values()) mesh.geometry.dispose();
    material.dispose();
  });
  it("range la béquille entre la nervure et la face inférieure du couvercle", () => {
    const base = new Vector3(...propBase);
    const folded = new Line3(base, new Vector3(...storedTip));
    expect(folded.distance()).toBeCloseTo(
      base.distanceTo(new Vector3(...propTip)),
      6,
    );
    expect(folded.end.y + 9).toBeLessThan(965);
    for (const { width, stations } of ribs)
      for (const p of ribPath(stations).getPoints(256)) {
        const onProp = folded.closestPointToPoint(p, true, new Vector3());
        if (Math.hypot(p.x - onProp.x, p.z - onProp.z) < width / 2 + 13)
          expect(onProp.y - 10).toBeGreaterThan(p.y + 19);
      }
  });
  it("arrive tangentiellement aux chevilles et sépare chaque ancrage", () => {
    const voices = scalePlan().flatMap((c) => c.voices);
    const nearest = new Vector3();
    let clearance = Infinity,
      atBridge = Infinity;
    for (const a of voices) {
      const lead = new Line3(
        new Vector3(a.leadX, 0, pressureZ),
        new Vector3(a.windX, 0, a.windZ),
      );
      const radius = lead.end.clone().sub(new Vector3(a.pinX, 0, a.pinZ));
      expect(radius.length()).toBeCloseTo(windRadius, 6);
      expect(radius.dot(lead.delta(nearest))).toBeCloseTo(0, 6);
      expect(
        Math.min(...supports.map((x) => Math.abs(x - a.pinX))),
      ).toBeGreaterThan(15.4);
      for (const b of voices) {
        if (b === a) continue;
        const axis = new Vector3(b.pinX, 0, b.pinZ);
        clearance = Math.min(
          clearance,
          axis.distanceTo(lead.closestPointToPoint(axis, true, nearest)),
        );
        atBridge = Math.min(
          atBridge,
          Math.hypot(a.tailX - b.tailX, a.tailZ - b.tailZ),
        );
      }
    }
    // The passing steel wire is below the winding. Its neighbour is the shank.
    expect(clearance).toBeGreaterThan(3.45 + 0.49);
    expect(atBridge).toBeGreaterThan(2 * 1.89);
  });
  it("garde un clavier complet, les 212 cordes et les étouffoirs du labo", () => {
    const keys = keyLayout(),
      plan = scalePlan();
    expect(keys.map((k) => k.midi)).toEqual(plan.map((c) => c.midi));
    expect(keys.filter((k) => k.sharp)).toHaveLength(36);
    expect(keys.filter((k) => !k.sharp)).toHaveLength(52);
    expect(plan.flatMap((c) => c.voices)).toHaveLength(212);
    for (const course of plan) {
      expect(course.voices).toHaveLength(stringCount(course.midi));
      expect(course.at(312)).toBeCloseTo(course.x);
      expect(course.at(course.bz)).toBeCloseTo(course.bx);
      expect(bridgeFace(course.bass, course.bx) + course.core).toBeCloseTo(
        course.level,
        6,
      );
    }
    const dampers = piano.getObjectByName("damper");
    expect(dampers).toBeInstanceOf(InstancedMesh);
    expect((dampers as InstancedMesh).count).toBe(
      plan.filter((c) => noteHasDamper(c.midi)).length,
    );
    expect(Object.values(REFERENCE_NOTES).map(noteHasDamper)).toEqual([
      true,
      true,
      false,
    ]);
  });
  it("laisse passer les nappes et contourne les têtes des étouffoirs", () => {
    const plan = scalePlan();
    for (const { width, stations } of ribs) {
      const sweep = ribPath(stations);
      for (const { x, y, z } of sweep.getPoints(256)) {
        for (const c of plan) {
          if (z < c.bz) continue;
          const clearance = Math.abs(c.at(z) - x) - width / 2;
          if (c.level + c.r > y - 0.6 && clearance <= 4)
            throw Error(`Intersection de corde ${c.midi}`);
          if (
            noteHasDamper(c.midi) &&
            z >= 250 &&
            z <= 300 &&
            c.level + 24 > y - 2.1 &&
            clearance <= 5.5
          )
            throw Error(`Intersection d’étouffoir ${c.midi}`);
        }
      }
    }
  });
  it("maintient des sommets et normales finis dans chaque assemblage", () => {
    piano.traverse((g) => {
      if (!(g instanceof Mesh)) return;
      for (const a of ["position", "normal"])
        expect(
          g.geometry.attributes[a].array.every(Number.isFinite),
          g.name,
        ).toBe(true);
    });
  });
});
