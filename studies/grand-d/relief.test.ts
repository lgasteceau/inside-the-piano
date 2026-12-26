import {
  BufferGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  OrthographicCamera,
  Vector3,
} from "three";
import { describe, expect, it } from "vitest";
import { notes } from "../registers/scale";
import { scalePlan, windRadius } from "./layout";
import {
  blockTurns,
  clippedTurns,
  coilPath,
  coverageGain,
  detailScale,
  magnifiedStrings,
  reliefBlock,
  reliefWeight,
  stringDetails,
} from "./relief";
import { collarTurns, copperEnd, copperStart } from "./winding";

describe("Cordage de D · matières et relief", () => {
  const scale = scalePlan();
  const details = stringDetails();

  it("distingue les trois groupes illustrés de l’échelle Estonia-Minion", () => {
    const groups = [1, 2, 3].map(
      (n) => scale.filter((c) => c.voices.length === n).length,
    );
    expect(groups).toEqual([19, 14, 55]);
    expect(details.copper).toHaveLength(33);
    expect(details.pins).toHaveLength(212);
    const chosen = notes.map((n) => scale[n.midi - 21]);
    expect(chosen.map((c) => c.voices.length)).toEqual([1, 2, 3]);
    expect(chosen.map((c) => c.bass)).toEqual([true, false, false]);
    expect(notes.map((n) => n.kind)).toEqual([
      "Double filage",
      "Filage simple",
      "Acier nu",
    ]);
    expect(chosen.map((c) => +(2 * c.r).toFixed(3))).toEqual([
      3.08, 1.314, 1.108,
    ]);
    expect(notes.map((n) => +(n.core + 2 * n.wrap).toFixed(3))).toEqual([
      8.9, 1.375, 0.9,
    ]);
  });

  it("raccorde le filage aux huit tours des colliers et laisse les pointes sur acier nu", () => {
    let turns = 0;
    for (const c of details.copper) {
      const course = scale[c.midi - 21];
      const start = copperStart(c.midi, course.bz);
      expect(
        Math.max(...course.voices.flatMap((v) => v.pins.map((p) => p.z))),
      ).toBeLessThan(start - c.pitch);
      expect(copperEnd + c.pitch).toBeLessThan(347);
      expect((c.body + 2 * collarTurns) * c.pitch).toBeCloseTo(
        (copperEnd - start) * Math.hypot(1, course.slope),
        8,
      );
      expect(c.centre - c.strand).toBeCloseTo(course.core, 8);
      expect(c.centre + c.strand).toBeCloseTo(course.r, 8);
      expect(Math.abs(2 * c.strand - c.pitch)).toBeLessThan(0.0005);
      turns += c.turns;
    }
    expect(turns).toBe(45488);
  });

  it("referme chaque révolution sur la suivante, puis chaque bloc sur le suivant", () => {
    const g = reliefBlock();
    const p = g.getAttribute("position");
    const uv = g.getAttribute("uv");
    const first = new Vector3(),
      last = new Vector3();
    const columns =
      Array.from(uv.array).findIndex((value, i) => i % 2 === 0 && value === 1) /
        2 +
      1;
    const divisions = (p.count / columns - 1) / blockTurns;
    expect(Number.isInteger(divisions)).toBe(true);
    for (let i = 0; i < columns; i++) {
      first.fromBufferAttribute(p, i);
      first.y += blockTurns;
      last.fromBufferAttribute(p, p.count - columns + i);
      expect(last.distanceTo(first)).toBeLessThan(1e-6);
    }
    for (let j = 0; j <= (blockTurns - 1) * divisions; j++) {
      first.fromBufferAttribute(p, (j + divisions) * columns);
      last.fromBufferAttribute(p, (j + 1) * columns - 1);
      expect(last.distanceTo(first)).toBeLessThan(1e-6);
    }
    g.dispose();
  });

  it("fait entrer le fil sur la tangente de chaque cheville et rentrer le bout dans la tige", () => {
    const { points } = coilPath();
    const seat = points[1],
      end = points[points.length - 1];
    expect(seat.toArray()).toEqual([windRadius, 0.55, 0]);
    expect(Math.hypot(end.x, end.z) + 0.49).toBeLessThan(3.47);
    const voices = scale.flatMap((c) => c.voices);
    for (const [i, v] of details.pins.entries()) {
      const transform = new Matrix4()
        .makeRotationY(-Math.atan2(v.z, v.x))
        .setPosition(v.pinX, 896, v.pinZ);
      const entry = seat.clone().applyMatrix4(transform);
      expect(
        entry.distanceTo(new Vector3(voices[i].windX, 896.55, voices[i].windZ)),
      ).toBeLessThan(1e-6);
      const lead = new Vector3(
        entry.x - voices[i].leadX,
        0,
        entry.z - 363,
      ).normalize();
      const direction = new Vector3(0, 0, 1).transformDirection(transform);
      expect(lead.dot(direction)).toBeCloseTo(1, 7);
    }
  });

  it("borne le relief à la fois en pixels et en proportion du cadre", () => {
    expect(detailScale(320, 650)).toBe(1);
    expect(detailScale(960, 720)).toBe(1);
    expect(detailScale(1920, 1440)).toBe(0.5);
    expect(reliefWeight(5.9)).toBe(0);
    expect(reliefWeight(6)).toBe(0);
    expect(reliefWeight(8.4)).toBeCloseTo(0.5, 8);
    expect(reliefWeight(10.8)).toBe(1);
    const steps = Array.from({ length: 131 }, (_, i) => reliefWeight(i * 0.1));
    // Smoothstep has a maximum slope of 1.5 over its normalised span.
    const maxStep = (0.1 * 1.5) / (10.8 - 6);
    expect(
      steps.every(
        (n, i) => !i || (n >= steps[i - 1] && n - steps[i - 1] <= maxStep),
      ),
    ).toBe(true);
  });

  it("atténue le relief avant la limite des blocs sans dépendre de l’ordre des cordes", () => {
    expect(coverageGain(120, 33)).toBe(1);
    expect(coverageGain(260, 33)).toBeGreaterThan(0);
    expect(coverageGain(260, 33)).toBeLessThan(1);
    expect(coverageGain(314, 33)).toBe(0);
    let count = 0,
      demand = 0;
    for (const g of details.copper) {
      const area = clippedTurns(
        new Vector3(-15, 0, 0),
        new Vector3(15, 0, 0),
        0,
        0,
        g.body,
      );
      if (!area) throw Error("Axe absent du champ");
      demand += area.coverage;
      count += area.count;
    }
    expect(count).toBeLessThanOrEqual(demand + 33 * (2 + 1 / blockTurns));
    expect(coverageGain(demand, 33)).toBe(0);
  });

  it("coupe les axes hors champ dans les deux sens sans tronquer une spire", () => {
    const pos = (x: number, y = 0) => new Vector3(x, y, 0);
    expect(
      clippedTurns(pos(-1, 1.3), pos(1, 1.3), 0.2, 0.2, 100),
    ).toBeUndefined();
    expect(clippedTurns(pos(1.1), pos(1.1), 0.2, 0.2, 100)).toBeDefined();
    for (const direction of [1, -1]) {
      const a = pos(direction * -8),
        b = pos(direction * 8);
      const slice = clippedTurns(a, b, 0, 0, 1200);
      if (!slice) throw Error("Bloc central absent");
      expect((slice.start + 1) % blockTurns).toBe(0);
      expect(slice.start).toBeLessThanOrEqual(525);
      expect(slice.start + slice.count * blockTurns).toBeGreaterThanOrEqual(
        675,
      );
    }
  });

  it("alloue le relief une fois, le retire sous masque et le libère sans modifier les lots de base", () => {
    const group = new Group(),
      mat = new MeshBasicMaterial();
    group.scale.setScalar(0.001);
    function mesh(name: string, count: number) {
      const m = new InstancedMesh(new BufferGeometry(), mat, count);
      m.name = name;
      group.add(m);
      return m;
    }
    const copper = mesh("copper", details.copper.length);
    const thread = mesh("thread", details.pins.length);
    mesh("wire", 1);
    for (const [i, g] of details.copper.entries())
      copper.setMatrixAt(
        i,
        new Matrix4()
          .makeScale(g.r, g.body * g.pitch, g.r)
          .setPosition(i * 500, 0, 0),
      );
    const initial = copper.instanceMatrix.array.slice();
    const view = magnifiedStrings(group, details);
    const cam = new OrthographicCamera(-0.04, 0.04, 0.03, -0.03, 0.01, 4);
    cam.position.z = 2;
    cam.updateMatrixWorld();
    const prepare = (strings = true, pins = true) =>
      view.prepare(cam, 960, 720, strings, pins);
    view.prepare(cam, 100, 75, true, true);
    expect(copper.children).toHaveLength(0);
    prepare();
    expect(view.status.strings).toBe(1);
    const child = copper.children[0];
    expect(child.visible).toBe(true);
    prepare(false);
    expect(child.visible).toBe(false);
    prepare();
    expect(copper.children[0]).toBe(child);
    const pin = details.pins[0];
    cam.position.set(pin.pinX * 0.001, 0.897, pin.pinZ * 0.001 + 2);
    cam.updateMatrixWorld();
    prepare();
    expect(view.status.pins).toBeGreaterThan(0);
    prepare(true, false);
    expect(thread.children[0].visible).toBe(false);
    view.reset();
    expect(copper.instanceMatrix.array).toEqual(initial);
    view.dispose();
    expect(copper.children).toHaveLength(0);
    expect(thread.children).toHaveLength(0);
    mat.dispose();
  });
});
