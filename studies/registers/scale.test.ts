import { describe, it, expect } from "vitest";
import { notes, hz, wave, ideal, pair, cycles, profile } from "./scale";
describe("Estonia-Minion · Stulov p. 981", () => {
  it.each([
    [0, 1, 1, 1239.2, 1.5, 3.7, 290.6, 1350],
    [1, 28, 2, 1007.4, 0.975, 0.2, 10.8, 747],
    [2, 61, 3, 208.3, 0.9, 0, 5, 672],
  ])(
    "ligne de registre %i",
    (i, key, count, length, core, wrap, mass, tension) => {
      const n = notes[i];
      expect(n).toMatchObject({
        midi: key + 20,
        count,
        length,
        core,
        wrap,
        mass,
        tension,
      });
      expect(
        Math.sqrt(tension / (mass / 1000)) / ((2 * length) / 1000) / hz(n.midi),
      ).toBeCloseTo(1, 2);
    },
  );
  it("conserve l’unisson et le rapport de cinq octaves", () => {
    expect(hz(81) / hz(21)).toBe(32);
    expect(hz(48)).toBeCloseTo(130.81, 2);
  });
  it.each(notes)(
    "immobilise les deux appuis et revient au repos ($id)",
    (n) => {
      for (const t of [0.1, 0.5, 3.12, 7]) {
        expect(wave(n.midi, 0, t)).toBe(0);
        expect(wave(n.midi, 1, t)).toBe(0);
        expect(Math.abs(wave(n.midi, 0.5, t))).toBeLessThanOrEqual(1);
      }
      expect(wave(n.midi, 0.5, 8)).toBe(0);
      expect(wave(n.midi, 0.5, 0)).toBe(0);
    },
  );
  it("ralentit les trois fréquences par le même facteur", () => {
    for (const n of notes)
      expect(wave(n.midi, 0.5, 1)).toBeCloseTo(
        Math.sin((2 * Math.PI * hz(n.midi)) / 220),
        6,
      );
  });
  it("isole la masse", () => {
    expect([5, 10, 20].map((m) => Math.round(ideal(m)))).toEqual([
      880, 622, 440,
    ]);
    expect(ideal(20)).toBe(ideal(5) / 2);
  });
  it("compare les six paires ordonnées sans doublon", () => {
    for (const a of notes)
      for (const b of notes) {
        expect(pair(a, b, true)).toEqual(a === b ? [a] : [b, a]);
        expect(pair(a, b, false)).toEqual(a === b ? [a] : [a, b]);
        expect(pair(null, b, false)).toEqual([b]);
      }
  });
});
it("compte les cycles sur une horloge unique", () => {
  expect(notes.map((n) => cycles(hz(n.midi), 8).toFixed(2))).toEqual([
    "1.00",
    "4.76",
    "32.00",
  ]);
});
it("relie le profil au calcul et fixe les deux appuis", () => {
  const a = profile(ideal(5), 0.05);
  expect(a).toBe(profile(ideal(20), 0.1));
  expect(a).not.toBe(profile(ideal(20), 0.05));
  expect(a).toMatch(/^M10 32.00.*L410 32.00$/);
});
