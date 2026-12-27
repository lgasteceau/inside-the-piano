import { describe, it, expect } from "vitest";
import { keys, key, natural, Piano, visible } from "./piano";

describe("Jouer · piano silencieux", () => {
  it("expose toutes les hauteurs même dans les petites fenêtres", () => {
    expect(keys).toHaveLength(88);
    expect(natural).toHaveLength(52);
    expect(keys.filter((k) => k.fitted)).toHaveLength(68);
    expect([21, 60, 88, 89, 108].map((n) => key(n).name)).toEqual([
      "La0",
      "Do4",
      "Mi6",
      "Fa6",
      "Do8",
    ]);
    for (let i = 0; i < 88; i++) {
      expect(keys[i].midi).toBe(21 + i);
      expect(
        Array.from({ length: 47 }, (_, j) => visible(keys[i], j, 6)).some(
          Boolean,
        ),
      ).toBe(true);
      if (i) expect(keys[i].x).toBeGreaterThan(keys[i - 1].x);
    }
  });
  it("distingue dix contacts et une même touche tenue deux fois", () => {
    const p = new Piano(12);
    for (let i = 0; i < 10; i++) p.down(String(i), 60 + i, 0);
    p.down("other", 60, 1);
    p.down("other", 60, 2);
    expect(p.strikes).toBe(10);
    p.up("0", 3);
    p.up("0", 4);
    expect(p.pressed(60)).toBe(true);
    p.up("other", 5);
    expect(p.pressed(60)).toBe(false);
    expect(p.voices[0].end).toBe(102);
    expect(p.pose(60, 12)).toMatchObject({
      hammer: 1,
      lift: true,
      down: false,
    });
    expect(p.pose(60, 40).lift).toBe(false);
    expect(p.pose(61, 135)).toMatchObject({
      down: true,
      lift: true,
      hammer: 0,
    });
  });
  it("agrège la forte sans frapper et laisse les aigus libres", () => {
    const p = new Piano(12);
    p.pedal("left", true, 1);
    p.pedal("button", true, 2);
    expect(keys.filter((k) => p.lifted(k.midi))).toHaveLength(68);
    expect(p.strikes).toBe(0);
    p.down("a", 88, 4);
    p.down("b", 89, 4);
    p.pedal("left", false, 5);
    p.up("a", 10);
    p.up("b", 10);
    expect(p.lifted(88)).toBe(true);
    expect(p.lifted(89)).toBe(false);
    p.down("c", 60, 100);
    p.pedal("button", false, 101);
    p.collect(192);
    expect(p.voices.map((v) => v.n)).toEqual([89, 60]);
    p.collect(7000);
    expect(p.voices).toHaveLength(0);
  });
  it("sépare les réattaques sous pédale et les glissés", () => {
    const p = new Piano(12);
    p.pedal("button", true, 0);
    p.down("p", 60, 0);
    p.up("p", 100);
    p.down("p", 60, 105);
    expect(p.voices.map((v) => v.id)).toEqual([1, 2]);
    p.down("p", 61, 200);
    expect(p.pressed(60)).toBe(false);
    p.pedal("button", false, 210);
    p.collect(301);
    expect(p.voices.map((v) => v.id)).toEqual([3]);
  });
  it("borne les voix sans perdre les propriétaires puis vide la session", () => {
    const p = new Piano(12);
    p.down("x", 20, 0);
    p.down("y", 109, 0);
    p.pedal("button", true, 0);
    for (let i = 0; i < 40; i++) p.down(String(i), i + 21, i);
    expect([p.strikes, p.stolen, p.voices.length, p.held.size]).toEqual([
      40, 8, 32, 40,
    ]);
    p.stop();
    expect([p.held.size, p.voices.length, p.pedals.size, p.hits.size]).toEqual([
      0, 0, 0, 0,
    ]);
  });
  it.each([0, 12, 24])(
    "ancre le contact à %i ms et respecte le mouvement réduit",
    (delay) => {
      const p = new Piano(delay);
      const t = p.down("k", 60, 5) ?? NaN;
      expect(t).toBe(5 + delay);
      expect(p.pose(60, t).hammer).toBe(1);
      expect(p.pose(60, t, true)).toEqual({
        down: true,
        hammer: 0,
        flash: false,
        lift: true,
      });
      expect(p.pose(60, t + 120).hammer).toBe(0);
    },
  );
});
