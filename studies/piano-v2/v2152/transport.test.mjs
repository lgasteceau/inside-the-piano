import { it, expect } from "vitest";
import { Piano, keys } from "../../jouer/piano";
import { cases, Clock, course, project, scenario } from "./transport.mjs";

function frame(p, score, t) {
  project(p, score, t);
  return keys.map((k) => p.pose(k.midi, t));
}

it("88 contacts uniques, 68 étouffoirs, 20 cordes libres", () => {
  const p = new Piano(course);
  const score = cases[2];
  expect(score.events.map((e) => e.n)).toEqual(keys.map((k) => k.midi));
  for (const { n, at } of score.events) {
    const poses = frame(p, score, at);
    expect(poses.filter((v) => v.hammer === 1)).toEqual([
      { down: true, hammer: 1, lift: n <= 88, flash: true },
    ]);
    expect(poses[n - 21].down).toBe(true);
    expect(poses.filter((v) => v.lift)).toHaveLength(Number(n <= 88));
  }
});
it("course, accord, rebond, forte croisée et décalage de 8 ms", () => {
  const p = new Piano(course);
  const sample = (t) => frame(p, cases[0], t);
  expect(sample(420)[39]).toMatchObject({
    down: true,
    lift: true,
    hammer: 0.5,
  });
  expect(sample(450).filter((v) => v.hammer === 1)).toHaveLength(4);
  expect(sample(524)[39].hammer).toBe(0.25);
  expect(sample(570)[39]).toMatchObject({ down: true, hammer: 0 });
  expect(sample(1300).filter((v) => v.lift)).toHaveLength(68);
  expect(p.held.size).toBe(0);
  expect(sample(2350).filter((v) => v.lift)).toHaveLength(4);
  expect(sample(4000).filter((v) => v.hammer === 1)).toHaveLength(2);
  expect(sample(4008).filter((v) => v.hammer === 1)).toHaveLength(4);
});
it("réarme les 18 frappes sans recoller deux contacts", () => {
  const p = new Piano(course);
  let count = 0,
    contact = false;
  for (let t = 0; t < 6000; t++) {
    project(p, cases[1], t);
    const h = p.pose(60, t).hammer;
    if (h === 1 && !contact) count++;
    contact = h === 1;
  }
  expect(count).toBe(18);
  expect(frame(p, cases[1], 4480)[39].hammer).toBe(0);
  expect(frame(p, cases[1], 4479)[39].hammer).toBeLessThan(0.001);
});
it("unisson, bornes et réarmement", () => {
  expect(
    scenario("", 2000, [
      [100, 50, 60],
      [100, 100, 60],
    ]).events,
  ).toEqual([{ at: 100, n: 60, end: 200 }]);
  for (const g of [
    [[100, 50, 20]],
    [[100, 50, 109]],
    [[100, 0, 60]],
    [
      [100, 90, 60],
      [200, 90, 60],
    ],
  ])
    expect(() => scenario("", 2000, g)).toThrow();
});
for (const rate of [0.5, 0.75, 1]) {
  it(
    rate + "× · 20 tours avec tenue et forte à l'entrée, sans double impact",
    () => {
      const c = new Clock(cases[0]),
        p = new Piano(course);
      c.rate(rate, 0);
      c.passage(2, 2, true);
      c.play(100);
      let count = 0,
        contact = false;
      for (let i = 0; i < 40000; i += 5) {
        const t = c.position(100 + i / rate);
        project(p, c.score, t);
        const h = p.pose(61, t).hammer;
        if (h === 1 && !contact) count++;
        contact = h === 1;
        if (i % 2000 === 0) {
          expect(t).toBe(2000);
          expect([...p.held.values()]).toEqual([58, 66, 61, 64]);
          expect(p.pedals.size).toBe(1);
          expect(p.pose(58, t).hammer).toBe(0);
        }
      }
      expect(count).toBe(20);
      expect(p.strikes).toBe(0);
      expect(p.voices).toEqual([]);
    },
  );
  it(
    rate + "× · reconstruction de chaque section et pause à trois phases",
    () => {
      for (const score of cases) {
        const c = new Clock(score),
          p = new Piano(course);
        c.rate(rate, 0);
        c.play(0);
        for (let i = 0; i < score.length; i += 2000) {
          const continuous = frame(p, score, c.position(i / rate));
          const other = new Clock(score);
          other.passage(1 + i / 2000, score.length / 2000, false);
          expect(frame(new Piano(course), score, other.position(0))).toEqual(
            continuous,
          );
        }
        expect(c.position(20000 / rate)).toBe(score.length);
        expect(c.running).toBe(false);
      }
      for (const t of [415, 478, 1300]) {
        const c = new Clock(cases[0]);
        c.rate(rate, 0);
        c.play(0);
        c.seek(c.position(t / rate));
        expect(c.position(5000)).toBeCloseTo(t);
        c.play(5000);
        c.rate(0.75, 5100);
        expect(c.position(5200)).toBeCloseTo(t + 100 * rate + 75);
      }
    },
  );
}

import { instrument } from "../../grand-d/instrument";
import { rig } from "../../jouer-d/rig";
it("actionne la pédale droite seule puis rend la géométrie au repos", () => {
  const d = instrument(16);
  try {
    const p = new Piano(course);
    const action = rig(d.piano);
    const pos = d.piano
      .getObjectByName("lyre")
      .getObjectByName("pedal")
      .geometry.getAttribute("position");
    const rest = pos.clone();
    const apply = (t) => action.apply(frame(p, cases[0], t), p.pedals.size > 0);
    apply(1300);
    const moved = new Set();
    for (let i = 0; i < pos.count; i++) {
      if (pos.getY(i) !== rest.getY(i)) moved.add(Math.sign(pos.getX(i) - 32));
    }
    expect([...moved]).toEqual([1]);
    apply(2350);
    expect(pos.array).toEqual(rest.array);
  } finally {
    d.dispose();
  }
});
