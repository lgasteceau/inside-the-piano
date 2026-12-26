import {
  Box3,
  CatmullRomCurve3,
  InstancedMesh,
  Line3,
  type Material,
  Mesh,
  MeshBasicMaterial,
  Raycaster,
  Triangle,
  Vector3,
} from "three";
import { afterAll, describe, expect, it } from "vitest";
import {
  DIMENSIONS,
  REFERENCE_NOTES,
} from "../../src/components/anatomy/anatomy";
import { noteHasDamper, stringCount } from "../../src/types/piano";
import { casting, ribPath } from "../grand/ribs";
import {
  aperture,
  contour,
  flapDepth,
  foldAxis,
  foldPoint,
  foldZ,
  leafCentre,
  leafThickness,
  lidPivot,
  propBase,
  propTip,
  storedTip,
} from "./cabinet";
import { plateContact } from "./contact";
import { bassWeb, ribs } from "./foundry";
import { casterContact, legs, pedalCase } from "./hardware";
import { instrument } from "./instrument";
import { keyLayout, sharpKey } from "./keyboard";
import { span } from "./span";
import {
  agraffe,
  bridge,
  bridgeCap,
  bridgeFace,
  bridgeT,
  plateBolts,
  plateShape,
  ports,
  pressureZ,
  scalePlan,
  supports,
  windRadius,
} from "./strings";
import { hitches, winding } from "./winding";

const model = instrument();
const { piano, pose } = model;
afterAll(model.dispose);

describe("GB1K D · fabrication", () => {
  it("réserve les programmes C+ à la fonte, au bois et aux fixations", () => {
    const materials = new Set<Material>();
    piano.traverse((m) => {
      if (m instanceof Mesh && !Array.isArray(m.material))
        materials.add(m.material);
    });
    function snapshot() {
      return Array.from(materials, (m) => ({
        name: m.name,
        key: m.customProgramCacheKey(),
        version: m.version,
      }));
    }
    const names = [
      "cast",
      "castRidge",
      "spruce",
      "pinTop",
      "steel",
      "thread",
      "bassBridge",
      "bassCap",
      "bassCut",
      "bassFelt",
      "trebleFelt",
      "trebleBridge",
      "trebleCap",
      "trebleCut",
    ].sort();
    try {
      model.setLook("C");
      const witness = snapshot();
      // No new light rig. Only the materials listed here may recompile.
      expect(model.setLook("interieur")).toBe(false);
      const interior = snapshot();
      for (const field of ["key", "version"] as const) {
        expect(
          interior
            .filter((m, i) => m[field] !== witness[i][field])
            .map((m) => m.name)
            .sort(),
        ).toEqual(names);
      }
      for (const weight of [0, 0.2, 1]) {
        model.setLook("interieur", [weight, 0, 1]);
        expect(snapshot()).toEqual(interior);
      }
      model.setLook("C");
      expect(snapshot().map((m) => m.key)).toEqual(witness.map((m) => m.key));
    } finally {
      model.setLook("A");
    }
  });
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
    expect(new Box3().setFromObject(lid, true).max.y).toBeCloseTo(1.68, 3);
    const unrotated = lid.worldToLocal(
      new Vector3(...propTip).multiplyScalar(0.001),
    );
    expect(unrotated.distanceTo(new Vector3(510, 958, 200))).toBeLessThan(0.01);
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
  it("replie le volet sur son axe avec du jeu entre les deux faces laquées", () => {
    const fullZ = foldZ + flapDepth / 2 + 2;
    const [y, z] = foldPoint(leafCentre, fullZ, true);
    expect(foldPoint(foldAxis, foldZ, true)).toEqual([foldAxis, foldZ]);
    expect(foldPoint(y, z, true)[1]).toBeCloseTo(fullZ, 7);
    expect(y - leafCentre - leafThickness).toBeCloseTo(0.8, 8);
    for (const open of [false, true]) {
      pose(open);
      piano.updateMatrixWorld(true);
      const lid = piano.children.find((g) => g.visible && g.name === "cover");
      if (!lid) throw Error("Volet absent");
      const [cy, cz] = foldPoint(leafCentre, fullZ, open);
      const point = lid.localToWorld(new Vector3(80, 1090, cz));
      const dir = new Vector3(0, -1, 0).applyQuaternion(lid.quaternion);
      const hits = new Raycaster(point, dir)
        .intersectObject(lid, true)
        .filter((h) => h.object.name === "lid");
      expect(hits.length).toBe(open ? 2 : 1);
      expect(hits[0].distance * 1000).toBeCloseTo(
        1090 - cy - leafThickness / 2,
        4,
      );
      if (open)
        expect(
          (hits[1].distance - hits[0].distance) * 1000 - leafThickness,
        ).toBeCloseTo(0.8, 3);
    }
  });
  it("bombe le nez des dièses et garde des normales unitaires sur le congé", () => {
    const geo = sharpKey(),
      mat = new MeshBasicMaterial();
    try {
      const mesh = new Mesh(geo, mat);
      const normal = geo.attributes.normal;
      let error = 0;
      for (let i = 0; i < normal.count; i++)
        error = Math.max(
          error,
          Math.abs(1 - new Vector3().fromBufferAttribute(normal, i).length()),
        );
      expect(error).toBeLessThan(1e-5);
      const at = (x: number) =>
        new Raycaster(
          new Vector3(x, 745.9, 697),
          new Vector3(0, 0, -1),
        ).intersectObject(mesh)[0].point.z;
      expect(at(0.05) - at(3.9)).toBeGreaterThan(0.18);
      expect(at(-3.9)).toBeCloseTo(at(3.9), 4);
    } finally {
      geo.dispose();
      mat.dispose();
    }
  });
  it("dégage la course des trois bras dans les mortaises de la lyre", () => {
    const material = new MeshBasicMaterial();
    const box = new Mesh(pedalCase(), material);
    const ray = new Raycaster(new Vector3(), new Vector3(0, 0, -1));
    for (const x of [-65, 0, 65]) {
      for (const dx of [-11.6, 0, 11.6])
        for (const y of [-8, -1, 6]) {
          ray.ray.origin.set(x + dx, y, 49);
          expect(ray.intersectObject(box).length).toBe(0);
        }
      for (const dx of [-19, 19]) {
        ray.ray.origin.set(x + dx, -1, 49);
        expect(ray.intersectObject(box)[0].point.z).toBeCloseTo(35, 4);
      }
    }
    box.geometry.dispose();
    material.dispose();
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
  it("porte chaque âme aux deux lignes de pointes et la dégage dans les entailles", () => {
    const material = new MeshBasicMaterial();
    const ray = new Raycaster(undefined, new Vector3(0, -1, 0));
    let contact = 0,
      clearance = Infinity;
    for (const bass of [true, false]) {
      const { cap, cut } = bridgeCap(bass);
      const surfaces = [new Mesh(cap, material), new Mesh(cut, material)];
      for (const c of scalePlan().filter((q) => q.bass === bass))
        for (const v of c.voices) {
          for (const side of [-1, 1])
            for (const offset of [0, 0.5, 2]) {
              const z = c.bz + side * (9 + offset);
              const drop =
                side > 0
                  ? 0
                  : (offset * (c.level - (bass ? 901.75 : 884.25) - c.core)) /
                    (v.pins[0].z - v.saddle);
              ray.ray.origin.set(c.at(z) + v.dx, 942, z);
              const hit = ray.intersectObjects(surfaces, false)[0];
              if (!hit) {
                if (offset === 0) throw Error(`Portée absente ${c.midi}`);
                continue;
              }
              const gap = c.level - c.core - drop - hit.point.y;
              if (offset === 0) contact = Math.max(contact, Math.abs(gap));
              else clearance = Math.min(clearance, gap);
            }
        }
      cap.dispose();
      cut.dispose();
    }
    material.dispose();
    expect(contact).toBeLessThan(0.004);
    expect(clearance).toBeGreaterThan(0.04);
  });
  it("réserve la couronne des ouïes et une assise pleine aux douze boulons du pourtour", () => {
    const inner = plateShape()
      .opening.getPoints(128)
      .map(({ x, y }) => [x, y]);
    const outer = contour(56.4, 445);
    const clearance = (points: number[][], x: number, z: number) => {
      let inside = false;
      let min = Infinity;
      for (let i = 0; i < points.length; i++) {
        const [u, v] = points[i],
          [a, b] = points[(i + 1) % points.length];
        if (v > z !== b > z && x < u + ((z - v) * (a - u)) / (b - v))
          inside = !inside;
        const segment = new Line3(new Vector3(u, 0, v), new Vector3(a, 0, b));
        if (segment.distanceSq() === 0) continue;
        const centre = new Vector3(x, 0, z);
        const edge = segment.closestPointToPoint(centre, true, new Vector3());
        min = Math.min(min, edge.distanceTo(centre));
      }
      return inside ? min : -min;
    };
    for (const [x, z] of ports) {
      expect(clearance(outer, x, z)).toBeGreaterThan(48.2);
      expect(-clearance(inner, x, z)).toBeGreaterThan(48.2);
      for (const [a, b] of plateBolts)
        expect(Math.hypot(x - a, z - b)).toBeGreaterThan(48.2 + 15.42);
    }
    for (const [x, z] of plateBolts) {
      expect(clearance(outer, x, z), String([x, z])).toBeGreaterThan(16);
      expect(-clearance(inner, x, z), String([x, z])).toBeGreaterThan(16);
      for (const { stations } of ribs) {
        const [a, , b] = stations[stations.length - 1];
        expect(Math.hypot(x - a, z - b)).toBeGreaterThan(15.42 + 30.5);
      }
    }
  });
  it("maintient une section commune aux deux côtés de chaque coude sur le chevalet", () => {
    let n = 0,
      precision = 0;
    for (const { bass, at, core, level, voices } of scalePlan())
      for (const { saddle, dx, pins } of voices) {
        const z0 = pins[0].z;
        const start = new Vector3(
          at(saddle) + dx,
          (bass ? 901.75 : 884.25) + core,
          saddle,
        );
        const centre = new Vector3(at(z0) + dx, level, z0);
        const end = new Vector3(at(z0 + 20) + dx, level, z0 + 20);
        const mesh = span(
          start.toArray(),
          centre.toArray(),
          end.toArray(),
          core,
        );
        const p = mesh.getAttribute("position");
        const side = p.count / 3;
        const index = mesh.getIndex();
        if (!index) throw Error("Anneau manquant");
        for (let i = side; i < 2 * side; i++) {
          const v = new Vector3().fromBufferAttribute(p, i);
          for (const a of [start, end]) {
            const axis = new Line3(centre, a);
            const d = axis
              .closestPointToPoint(v, false, new Vector3())
              .distanceTo(v);
            precision = Math.max(precision, Math.abs(core - d));
          }
          // Each vertex on the central ring belongs to six triangles.
          let uses = 0;
          for (let k = 0; k < index.count; k++) if (index.getX(k) === i) uses++;
          if (uses !== 6) throw Error("Sommet non partagé sur le coude");
        }
        mesh.dispose();
        n++;
      }
    expect(n).toBe(212);
    expect(precision).toBeLessThan(0.0001);
  });
  it("inscrit les 123 attaches et les sièges des boulons dans la carte de contact", () => {
    const texture = plateContact();
    const { width, data } = texture.image;
    if (!data) throw Error("Carte absente");
    const visibility = (x: number, z: number) =>
      data[
        Math.floor(((z + 720) * 1280) / 920) * width +
          Math.floor(((x + 690) * width) / 1380)
      ];
    for (const { centre } of hitches(scalePlan()))
      expect(visibility(centre.x, centre.z)).toBeLessThan(118);
    for (const [x, z] of plateBolts) expect(visibility(x, z)).toBeLessThan(118);
    expect(visibility(0, 0)).toBe(255);
    texture.dispose();
  });
  it("perce réellement la fonte au centre de chaque ouïe", () => {
    piano.updateMatrixWorld(true);
    const frame = piano.getObjectByName("plate");
    if (!frame) throw Error("Cadre absent");
    for (const [cx, cz] of ports)
      for (let k = -1; k < 16; k++) {
        const x = cx + (k < 0 ? 0 : 27 * Math.cos((k * Math.PI) / 8));
        const z = cz + (k < 0 ? 0 : 27 * Math.sin((k * Math.PI) / 8));
        const ray = new Raycaster(
          new Vector3(x / 1000, 0.94, z / 1000),
          new Vector3(0, -1, 0),
        );
        expect(ray.intersectObject(frame, true).length, String([x, z])).toBe(0);
      }
  });
  it("donne à chaque lèvre un congé bombé dont la normale de sommet est ascendante", () => {
    piano.updateMatrixWorld(true);
    const frame = piano.getObjectByName("plate");
    if (!frame) throw Error("Cadre absent");
    for (const [x, z] of ports) {
      for (const side of [1, -1]) {
        const sample = (r: number) => {
          const ray = new Raycaster(
            new Vector3((x + side * r) / 1000, 0.94, z / 1000),
            new Vector3(0, -1, 0),
          );
          return ray.intersectObject(frame, true)[0]?.point.y;
        };
        expect(sample(33.9)).toBeCloseTo(0.8757, 4);
        expect(sample(43)).toBeLessThan(0.869);
        expect(sample(43)).toBeGreaterThan(0.8676);
      }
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
            z <= 309 &&
            c.level + 24 > y - 2.1 &&
            clearance <= 5.5
          )
            throw Error(`Intersection d’étouffoir ${c.midi}`);
        }
      }
    }
  });
  it("laisse les 212 cordes et les têtes libres dans le maillage final des nervures", () => {
    // Test the finished, bevelled castings rather than only their centre lines.
    // In the local basis of a string the swept volume is a narrow box. Use a
    // conservative rectangular envelope with 0.30 mm of clearance per side.
    const members = [
      bassWeb()
        .rotateX(Math.PI / 2)
        .translate(0, 924.25, 0),
      ...ribs.filter((r) => r.stations[0][0] > 0).map(casting),
    ];
    const triangle = new Triangle();
    const box = new Box3();
    try {
      for (const { midi, voices, level, r, slope, at, bz } of scalePlan()) {
        const cosine = 1 / Math.hypot(slope, 1);
        const mid = (bz + 343) / 2,
          half = ((343 - bz) / cosine) * 0.5;
        const centre = at(mid),
          padZ = (281 - mid) / cosine;
        const radius = r + 0.3;
        for (const member of members) {
          const coords = member.attributes.position,
            index = member.index;
          function local(v: Vector3, i: number) {
            v.fromBufferAttribute(coords, index ? index.getX(i) : i);
            const x = v.x - centre,
              z = v.z - mid;
            v.set(
              (x - z * slope) * cosine,
              v.y - level,
              (z + x * slope) * cosine,
            );
          }
          for (let i = 0; i < (index?.count ?? coords.count); i += 3) {
            local(triangle.a, i);
            local(triangle.b, i + 1);
            local(triangle.c, i + 2);
            const { a, b, c } = triangle;
            if (Math.min(a.x, b.x, c.x) > 9 || Math.max(a.x, b.x, c.x) < -9)
              continue;
            if (noteHasDamper(midi)) {
              box.min.set(-5.3, -0.25, padZ - 27.25);
              box.max.set(5.3, r + 23.7, padZ + 27.25);
              if (box.intersectsTriangle(triangle))
                throw Error(`Étouffoir ${midi}`);
            }
            if (Math.min(a.y, b.y, c.y) > radius) continue;
            for (const { dx } of voices) {
              const centreX = dx * cosine;
              const offset = dx * slope * cosine;
              box.min.set(centreX - radius, -radius, offset - half);
              box.max.set(centreX + radius, radius, offset + half);
              if (box.intersectsTriangle(triangle))
                throw Error(`Fil ${midi} / ${dx}`);
            }
          }
        }
      }
    } finally {
      for (const g of members) g.dispose();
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

describe("D · pose et ancrages", () => {
  it("ferme le cylindre au-dessus du clavier sans traverser les dièses", () => {
    pose(false, false, true);
    const protectedKeys = piano.getObjectByName("keycover");
    if (!protectedKeys) throw Error("Cylindre");
    expect(protectedKeys.visible).toBe(true);
    expect(piano.getObjectByName("fallboard")?.visible).toBe(false);
    protectedKeys.updateWorldMatrix(true, true);
    for (const k of keyLayout()) {
      for (const depth of k.sharp
        ? [0.587, 0.633, 0.652, 0.676]
        : [0.606, 0.652, 0.688, 0.725]) {
        const at = new Vector3(k.x * 0.001, k.sharp ? 0.7531 : 0.742, depth);
        const ray = new Raycaster(at, new Vector3(0, 1, 0));
        expect(
          ray.intersectObject(protectedKeys, true)[0].distance,
        ).toBeGreaterThan(0.005);
      }
    }
    pose(true, true, true);
    expect(protectedKeys.visible).toBe(false);
    expect(piano.getObjectByName("fallboard")?.visible).toBe(true);
  });
  it("forme un nombre entier de spires autour de chaque âme de basse", () => {
    for (const c of scalePlan().filter((c) => c.bass)) {
      const length =
        (327 - c.bz - 25 - (c.midi % 3) * 1.5) * Math.hypot(1, c.slope);
      const { pitch, turns, strand, centre } = winding(c.r, c.core, length);
      expect(turns).toBeGreaterThan(950);
      expect(pitch * turns).toBeCloseTo(length, 7);
      expect(Math.abs(pitch - 2 * strand)).toBeLessThan(0.0005);
      expect(centre + strand).toBeCloseTo(c.r, 7);
      expect(centre - strand).toBeCloseTo(c.core, 7);
    }
  });
  it("termine les 212 fils sur 123 attaches sans croisement des retours", () => {
    const plan = scalePlan();
    const anchors = hitches(plan);
    expect(anchors.length).toBe(123);
    const voices = anchors
      .flatMap((h) => h.ends.map((e) => e.midi))
      .sort((a, b) => a - b);
    expect(voices).toEqual(plan.flatMap((c) => c.voices.map(() => c.midi)));
    const tracks = anchors.map(({ path, ends, centre, wire, radius }) => {
      const arc = new CatmullRomCurve3(
        ends.length === 1 ? path : path.slice(1, -1),
      );
      const samples = arc.getSpacedPoints(ends.length === 1 ? 256 : 48);
      if (ends.length === 2) {
        for (const [a, b] of [
          [path[0], path[1]],
          [path[path.length - 1], path[path.length - 2]],
        ]) {
          for (let i = 0; i < 100; i++)
            samples.push(a.clone().lerp(b, i / 100));
        }
      }
      return { samples, centre, wire, radius };
    });
    let wireClearance = Infinity,
      pinClearance = Infinity,
      wrap = Infinity;
    for (const [i, a] of tracks.entries()) {
      for (const [j, b] of tracks.entries()) {
        if (a.centre.distanceTo(b.centre) > 68) continue;
        let d2 = Infinity;
        for (const p of a.samples) {
          const distance =
            Math.hypot(p.x - b.centre.x, p.z - b.centre.z) - b.radius - a.wire;
          if (i === j) wrap = Math.min(wrap, distance);
          else pinClearance = Math.min(pinClearance, distance);
          if (i < j)
            for (const q of b.samples)
              d2 = Math.min(d2, p.distanceToSquared(q));
        }
        wireClearance = Math.min(
          wireClearance,
          Math.sqrt(d2) - a.wire - b.wire,
        );
      }
    }
    expect(wrap).toBeGreaterThan(0.019);
    expect(wireClearance).toBeGreaterThan(0.42);
    expect(pinClearance).toBeGreaterThan(1.4);
  });
});
