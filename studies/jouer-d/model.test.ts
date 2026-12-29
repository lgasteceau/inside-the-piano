import { it, expect } from "vitest";
import { instrument } from "../grand-d/instrument";
import { rig } from "./rig";
import { Piano, keys } from "../jouer/piano";
import { InstancedMesh, Matrix4 } from "three";
it("relie les 88 touches, manches, têtes et 68 ensembles de feutres du D", () => {
  const d = instrument(16);
  try {
    const r = rig(d.piano);
    for (const [i, p] of r.parts.entries())
      expect(p, String(i + 21)).toEqual({
        keys: 1,
        hammers: 1,
        shanks: 1,
        dampers: i < 68 ? 4 : 0,
        pads: i < 68 ? 1 : 0,
      });
    const piano = new Piano();
    const heads = d.piano
      .getObjectByName("courses")
      ?.children.find(
        (m) => m.name === "wool" && m instanceof InstancedMesh,
      ) as InstancedMesh;
    const y = (i: number) => {
      const m = new Matrix4();
      heads.getMatrixAt(i, m);
      return m.elements[13];
    };
    const rest = keys.map((_, i) => y(i));
    for (const [i, k] of keys.entries()) {
      piano.stop();
      piano.down("x", k.midi, 0);
      r.apply(
        keys.map((n) => piano.pose(n.midi, 0)),
        false,
      );
      expect(y(i)).toBeGreaterThan(rest[i] + 30);
      if (i) expect(y(i - 1)).toBe(rest[i - 1]);
    }
  } finally {
    d.dispose();
  }
});
it("soulève les 68 têtes ensemble, rétablit chaque pièce et garde le Do4 indépendant", () => {
  const d = instrument(16);
  try {
    const r = rig(d.piano);
    const p = new Piano();
    const heads = d.piano
      .getObjectByName("courses")
      ?.getObjectByName("damper") as InstancedMesh;
    const read = () =>
      Array.from({ length: heads.count }, (_, i) => {
        const m = new Matrix4();
        heads.getMatrixAt(i, m);
        return m.elements[13];
      });
    const rest = read();
    const apply = () =>
      r.apply(
        keys.map((k) => p.pose(k.midi, 300)),
        p.pedals.size > 0,
      );
    p.down("x", 60, 0);
    p.down("treble", 96, 0);
    p.pedal("button", true, 1);
    apply();
    expect(read()).toEqual(rest.map((y) => y + 10));
    p.pedal("button", false, 2);
    apply();
    expect(read()).toEqual(rest.map((y, i) => (i === 39 ? y + 10 : y)));
    p.stop();
    apply();
    expect(read()).toEqual(rest);
  } finally {
    d.dispose();
  }
});
