import { it, expect } from "vitest";
import { cases, examples, compile, Clock } from "./score.mjs";
import { Acoustic } from "./acoustic.mjs";
import { project, course } from "../v2152/transport.mjs";
import { Piano } from "../../jouer/piano";

it("intègre les changements de tempo, même en cours de tenue", () => {
  expect(cases[2].bounds).toEqual([0, 2000, 5000, 6600]);
  const score = compile({
    ...examples[2],
    notes: [{ id: "a", midi: 60, measure: 1, position: 3000, duration: 2000 }],
  });
  expect(score.events[0]).toMatchObject({ at: 1500, end: 2750 });
  const c = new Clock(score);
  c.passage(2, 2, true);
  c.play(0);
  expect(c.position(3000)).toBe(2000);
});
it("calcule les levées croisées et les aigus sans étouffoir", () => {
  const [a, , , b] = cases;
  expect(a.events.slice(0, 4).map((e) => e.release)).toEqual([
    2800, 2400, 2800, 2400,
  ]);
  expect(b.events[0].release).toBe(2450);
  expect(b.events[1].release).toBe(Infinity);
  const piano = new Piano(course);
  project(piano, a, 2600);
  expect(piano.lifted(55)).toBe(true);
  expect(piano.lifted(60)).toBe(false);
});
it("refuse les doublons, les temps invalides et les pédales inconnues", () => {
  for (const override of [
    { tempo: [] },
    { tempo: [{ measure: 1, position: 0, bpm: -3 }] },
    { notes: [examples[0].notes[0], examples[0].notes[0]] },
    { notes: [{ ...examples[0].notes[0], position: 4000 }] },
    { pedals: [{ ...examples[0].pedals[0], type: "douce" }] },
  ])
    expect(() => compile({ ...examples[0], ...override })).toThrow();
});
for (const speed of [1, 0.75, 0.5]) {
  it(
    speed +
      "× · 20 tours en temps audio, deux attaques et six tenues à la jonction",
    () => {
      const c = new Clock(cases[0]);
      c.passage(2, 2, true);
      c.rate(speed, 0);
      c.play(1000);
      const audio = Object.assign(Object.create(Acoustic.prototype), {
        history: new Map(),
        cycle: 0,
      });
      for (let i = 0; i < 20; i++) {
        audio.next = [];
        audio.enqueue(c);
        const boundary = audio.next.filter((j) => j.event.at <= 2000);
        expect(
          boundary.filter((j) => j.age === 0).map((j) => j.event.n),
        ).toEqual([60, 70]);
        expect(boundary.filter((j) => j.age > 0)).toHaveLength(6);
        for (const j of boundary)
          expect(j.when).toBeCloseTo(1 + (2 * i) / speed, 9);
      }
    },
  );
}
it("conserve l’âge des prises à la reprise et pendant l’amortissement", () => {
  const c = new Clock(cases[0]);
  c.play(0);
  const audio = Object.assign(Object.create(Acoustic.prototype), {
    token: 0,
    previous: 0,
    live: new Set(),
    history: new Map(),
    wake() {},
    now: () => 1300,
  });
  audio.pause(c);
  c.rate(0.5, 0);
  c.play(2000);
  audio.now = () => 4260;
  audio.pause(c);
  expect(c.base).toBe(2430);
  const event = cases[0].events[1];
  expect(audio.history.get(event)).toEqual({
    age: 3160,
    position: 2430,
    released: 60,
  });
});
