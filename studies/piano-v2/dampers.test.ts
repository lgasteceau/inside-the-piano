import { InstancedMesh, Matrix4, Mesh, Vector3 } from "three";
import { expect, it } from "vitest";
import { noteHasDamper, noteName } from "../../src/types/piano";
import { instrument } from "../grand-d/instrument";
import { scalePlan } from "../grand-d/strings";
import { action } from "./rig";
import { note, phases, sample } from "./regulation";

it("soulève les 67 voisins équipés, laisse le Do4 à sa mécanique et les 20 aigus libres", () => {
  const d = instrument(16);
  const rig = action();
  const binding = rig.install(d.piano);
  const lift = sample(phases.held).lifter;
  try {
    binding.switchModel(false);
    const courses = binding.swaps.find((x) => x.original.name === "courses");
    if (!courses) throw Error("Cordage absent");
    const parts = courses.context.children;
    const atRest = parts.map((part) => part.position.clone());
    const plan = scalePlan();
    const fitted = plan.filter(({ midi }) => noteHasDamper(midi));
    expect(fitted).toHaveLength(68);
    const treble = plan.filter(({ midi }) => !noteHasDamper(midi));
    expect(treble).toHaveLength(20);
    expect([treble[0], treble[19]].map(({ midi }) => noteName(midi))).toEqual([
      "Fa6",
      "Do8",
    ]);
    const row = fitted.filter(({ midi }) => midi !== note);
    const heads = parts.find((part) => part.name === "damper");
    if (!(heads instanceof InstancedMesh)) throw Error("Têtes absentes");
    expect(heads.count).toBe(row.length);
    const m = new Matrix4();
    for (const [i, wire] of row.entries()) {
      heads.getMatrixAt(i, m);
      const origin = new Vector3().setFromMatrixPosition(m);
      expect(origin.x).toBeCloseTo(wire.at(281), 3);
      expect(origin.z).toBe(281);
    }
    rig.move(sample(phases.held), 0);
    expect(rig.parts.damper.position.y).toBe(lift);
    expect(binding.collectiveLift).toBe(0);
    expect(binding.liftOthers(lift)).toBe(true);
    expect(binding.liftOthers(lift)).toBe(false);
    expect(rig.parts.damper.position.y).toBe(lift);
    const moving = parts.filter((part) => part.position.y === lift);
    // Merged pads and bent C♯4 wire, straight wires, heads, caps and felt.
    expect(
      moving
        .map((part) => [
          part.name,
          part instanceof InstancedMesh ? part.count : 0,
        ])
        .sort(),
    ).toEqual(
      [
        ["wool", 0],
        ["steel", 0],
        ["steel", 66],
        ["damper", 67],
        ["damperCap", 67],
        ["felt", 67],
      ].sort(),
    );
    for (const part of moving) {
      expect(part instanceof Mesh).toBe(true);
      expect(part.getWorldPosition(new Vector3()).y).toBeCloseTo(
        lift * 0.001,
        8,
      );
    }
    expect(
      courses.original.children.every((part) => part.position.y === 0),
    ).toBe(true);
    expect(binding.liftOthers(0)).toBe(true);
    expect(parts.map((part) => part.position)).toEqual(atRest);
  } finally {
    binding.detach();
    rig.dispose();
    d.dispose();
  }
});
