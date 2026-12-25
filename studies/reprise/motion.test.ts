import { describe, it, expect } from "vitest";
import { dist } from "../grand-key/motion";
import { button, sample } from "../piano-v2/regulation";
import { attempt, contacts, release, Trace, impact } from "./motion";

describe("Reprise de Do4", () => {
  it("conserve l’attaque de référence et ne compte pas le retour", () => {
    const stops = attempt();
    for (const { pose } of stops)
      expect(pose.gap).toBeCloseTo(sample(pose.phase).gap, 7);
    expect(impact(release(0), release(1))).toBe(false);
    expect(contacts(release(0)).caught).toBe(true);
    expect(contacts(release(0.1)).ready).toBe(false);
    expect(contacts(release(0.45)).ready).toBe(true);
  });
  it("balaye les inversions sans traversée et reprend la charge avant le vol", () => {
    let min = 0,
      jump = 0;
    for (let i = 0; i <= 200; i++) {
      const a = i / 200,
        from = release(a),
        stops = attempt(a);
      let prev = from,
        loaded = false,
        hits = 0;
      for (const { pose: p, label } of stops) {
        min = Math.min(
          min,
          p.gap,
          p.clearance,
          p.forkGap,
          p.dropGap,
          button[1] - p.heel[1],
        );
        jump = Math.max(
          jump,
          dist(prev.strike, p.strike),
          dist(prev.tip, p.tip),
          Math.abs(prev.travel - p.travel),
        );
        if (p.clearance < 1e-6 && p.depth > from.depth && p.phase < 0.34)
          loaded = true;
        if (impact(prev, p)) {
          expect(label).toBe("Frappe");
          expect(loaded).toBe(true);
          hits++;
        }
        prev = p;
      }
      expect(hits).toBe(Number(contacts(from).ready));
      expect(prev.gap).toBeCloseTo(15, 6);
    }
    expect(min).toBeGreaterThan(-1e-6);
    expect(jump).toBeLessThan(0.7);
  });
  it.each([8, 16, 33, 90, 3000])(
    "ne perd ni ne double le contact à %i ms",
    (dt) => {
      for (const a of [undefined, 0, 0.1, 0.45, 1]) {
        const trace = new Trace(attempt(a));
        for (let t = 0; !trace.done; t += dt) trace.advance(t);
        trace.advance(Infinity);
        expect(trace.hits).toBe(a === 0 || a === 0.1 ? 0 : 1);
      }
    },
  );
});
it("reprend les poses dans les deux sens et garde le jeu au changement de direction", () => {
  for (const a of [0.1, 0.45, 0.8, 1, 0.65, 0.3, 0, 0.45]) {
    const start = release(a),
      trace = new Trace(attempt(a));
    expect(trace.current.pose).toEqual(start);
    const second = trace.stops[1].pose;
    expect(Math.abs(second.travel - start.travel)).toBeLessThan(0.08);
    expect(dist(start.strike, second.strike)).toBeLessThan(0.5);
    while (!trace.done) trace.advance(0, true);
    expect(trace.hits).toBe(Number(contacts(start).ready));
  }
});
it("n’assimile ni le jeu, ni la levée du feutre, ni le contact maintenu à une attaque", () => {
  const a = release(0.1),
    b = release(0.45),
    zero = sample(0.44);
  for (const p of [a, b]) {
    expect(p.lifter).toBeGreaterThan(0);
    expect(p.clearance).toBeGreaterThan(0);
    expect(contacts(p).supported).toBe(true);
  }
  expect(contacts(a).aligned).toBe(false);
  expect(contacts(b).aligned).toBe(true);
  expect(contacts({ ...b, heel: button }).ready).toBe(false);
  expect(contacts({ ...b, forkGap: 1 }).ready).toBe(false);
  expect(impact(zero, zero)).toBe(false);
  expect(impact(zero, b)).toBe(false);
});
