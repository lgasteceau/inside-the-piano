import { it, expect } from "vitest";
import { compile, short, endurance, cases, pitch, Clock } from "./score.mjs";
import { Acoustic } from "./acoustic.mjs";
import { project, course } from "../v2152/transport.mjs";
import { Piano } from "../../jouer/piano";
const [s, long, dense] = cases;
it("préserve levée, têtes et origine de la liaison", () => {
  expect(s.first).toBe(0);
  expect(s.bounds[0]).toBe(0);
  expect(s.bounds[1]).toBeCloseTo(60 + 2000 / 3);
  const tied = s.events[0];
  expect(tied.ids).toEqual(["a/0/C4", "b/0/C4"]);
  expect(tied.at).toBe(60);
  expect(tied.end).toBeCloseTo(2060);
  expect(tied.release).toBeCloseTo(60 + 8000 / 3);
  expect(s.heads.get("a/0/C4").source).toBe("a");
  expect(
    s.events.filter((e) => e.n === 60 && e.at <= s.bounds[1]),
  ).toHaveLength(1);
});
it("lit deux portées, unisson, silence, triolets et répétitions exactes", () => {
  const same = { ...short.lecture[0], id: "u", portee: "G", notes: "C4" };
  const score = compile({
    ...short,
    lecture: [...short.lecture, same, { ...same, id: "r", notes: "rest" }],
  });
  expect(score.events[0].ids).toEqual(["a/0/C4", "b/0/C4", "u/0/C4"]);
  expect(score.events.length).toBe(s.events.length);
  expect(
    s.events.filter((e) => e.ids.some((id) => id.startsWith("d/"))),
  ).toHaveLength(9);
  expect(pitch("C#4")).toBe(pitch("Db4"));
  expect(pitch("A0")).toBe(21);
  expect(pitch("C8")).toBe(108);
});
it("tempo linéaire en temps musical, unité et suspension globale", () => {
  expect(s.bounds[3] - s.bounds[2]).toBeCloseTo(8000 * Math.log(120 / 90));
  expect(s.bounds[4] - s.bounds[3]).toBeCloseTo(2750);
  const half = compile({
    ...short,
    tempo: [{ ...short.tempo[0], bpm: 45, unite: 2 }],
  });
  expect(half.bounds[1]).toBeCloseTo(s.bounds[1]);
  expect(
    s.events.find((e) => e.ids.includes("e/0/C4")).end -
      s.events.find((e) => e.ids.includes("e/0/C4")).at,
  ).toBeCloseTo(1750);
  expect(s.events[0].gain).toBe(0.35);
  expect(s.events.at(-1).gain).toBe(0.85);
});
it("refuse temps, liaisons, articulation et pédale non résolus", () => {
  for (const bad of [
    { tempo: [] },
    { nuances: [] },
    { levee: "1/0" },
    { attentes: [...short.attentes, ...short.attentes] },
    { liaisons: [{ de: "a/0/C4", vers: "b/0/F4" }] },
    { pedales: short.pedales.slice(0, 1) },
    {
      lecture: short.lecture.map((e) =>
        e.id === "d" ? { ...e, articulation: 1 } : e,
      ),
    },
  ])
    expect(() => compile({ ...short, ...bad })).toThrow();
});
it("charge de travail déterministe", () => {
  expect(long.events).toHaveLength(450);
  expect(new Set(long.events.map((e) => e.n)).size).toBe(30);
  expect(long.length).toBe(300060);
  expect(dense.events).toHaveLength(96);
});
for (const speed of [1, 0.75, 0.5]) {
  it(speed + "× · 20 reprises de la mesure 1 sans réattaque des tenues", () => {
    const c = new Clock(s);
    c.rate(speed, 0);
    c.passage(1, 1, true);
    c.play(1000);
    const p = new Piano(course);
    const player = Object.assign(Object.create(Acoustic.prototype), {
      history: new Map(),
      cycle: 0,
    });
    for (let i = 0; i < 20; i++) {
      player.next = [];
      player.enqueue(c);
      expect(player.next.filter((j) => !j.age).map((j) => j.event.n)).toEqual([
        69,
      ]);
      expect(
        player.next.filter((j) => j.age > 0).map((j) => j.event.n),
      ).toEqual([60, 65]);
      expect(player.next[0].when).toBeCloseTo(
        1 + (i * (c.to - c.from)) / speed / 1000,
        9,
      );
      const t = c.position(1000 + (i * (c.to - c.from) + 0.01) / speed);
      project(p, s, t);
      expect(p.pose(60, t)).toMatchObject({
        down: true,
        lift: true,
        hammer: 0,
      });
      expect(p.pose(65, t)).toMatchObject({
        down: false,
        lift: true,
        hammer: 0,
      });
      expect(p.pose(69, t).hammer).toBe(1);
    }
  });
}
it("annule les données périmées après arrêt", async () => {
  const bank = {
    buffers: new Map(),
    epoch: 0,
    pending: new Map(),
    load: async () => ({ duration: 12 }),
  };
  const player = Object.assign(Object.create(Acoustic.prototype), {
    engine: { bank },
    next: [{ when: 0, age: 0, event: { n: 60 } }],
    token: 1,
    history: new Map(),
    live: new Set(),
    lengths: new Map(),
    wake() {},
  });
  const job = player.prefetch(0, 1);
  player.pause(null, true);
  await job;
  expect(player.lengths.size).toBe(0);
  expect(bank.pinned.size).toBe(0);
});

import { fromGrid } from "./grid.mjs";
it("grille A synthétique · 960 divisions et origine technique décalée", () => {
  const head = {
    id: "test",
    measure: 1,
    position: 2880,
    writtenTicks: 960,
    midi: 60,
    origine: "témoin 1",
  };
  const input = {
    label: "Test",
    ppq: 960,
    beats: 4,
    measures: 26,
    pickupTicks: 960,
    grille: [head, { ...head, id: "suite", measure: 2, position: 0 }],
    decisions: {
      test: { portee: "D", duration: 960, gain: 0.45 },
      suite: { portee: "D", duration: 960 },
    },
    tempo: [
      { mesure: 0, position: 0, unite: 1, bpm: 120, transition: "palier" },
    ],
    nuances: [{ mesure: 0, position: 0, gain: 0.6 }],
    pedales: [],
    attentes: [],
    liaisons: [{ de: "test", vers: "suite" }],
  };
  const score = fromGrid(input);
  expect(score.events).toHaveLength(1);
  expect(score.events[0]).toMatchObject({ at: 60, end: 1060, gain: 0.45 });
  expect(score.bounds[1]).toBe(560);
  expect(score.length).toBe(50560);
  expect(score.heads.get("test/0/C4").source).toBe("témoin 1");
  expect(() => fromGrid({ ...input, ppq: null })).toThrow();
  expect(() => fromGrid({ ...input, decisions: {} })).toThrow();
  expect(() => fromGrid({ ...input, pedales: undefined })).toThrow();
  expect(() =>
    fromGrid({ ...input, grille: [{ ...head, position: 0 }] }),
  ).toThrow();
});
it("attente après le contact · prolonge la tenue sans retarder la frappe", () => {
  const hold = compile({
    ...short,
    attentes: [{ mesure: 0, position: 0, duree: 1, phase: "apres" }],
  });
  expect(hold.events[0].at).toBe(60);
  expect(hold.events[0].end).toBeCloseTo(s.events[0].end + 2000 / 3);
});
it("n’engage aucune voix du groupe si une prise manque ou si le plafond est dépassé", () => {
  const make = (count, missing) => {
    const calls = [];
    const jobs = Array.from({ length: count }, (_, i) => ({
      event: { n: 21 + 3 * i },
      when: 1,
      age: 0,
    }));
    const buffers = new Map(
      jobs.slice(0, missing ? -1 : count).map((j) => [j.event.n, {}]),
    );
    const player = Object.assign(Object.create(Acoustic.prototype), {
      fetching: true,
      engine: { ctx: { currentTime: 0.9 }, bank: { buffers } },
      live: new Set(),
      lengths: new Map(),
      next: jobs,
      schedule: (j) => calls.push(j),
    });
    return { calls, pump: () => player.pump({ loop: false }) };
  };
  const missing = make(3, true),
    overflow = make(17, false),
    full = make(16, false);
  expect(missing.pump).toThrow("Prise absente");
  expect(overflow.pump).toThrow("Limite de voix");
  expect([...missing.calls, ...overflow.calls]).toHaveLength(0);
  full.pump();
  expect(full.calls).toHaveLength(16);
});

it("reconstruit une grille synthétique de 600 têtes à trois vitesses", () => {
  const technical = {
    measures: 26,
    beats: 4,
    ppq: 960,
    pickupTicks: 960,
    label: "Charge de calcul",
    grille: [],
    decisions: {},
    tempo: [
      { mesure: 0, position: 0, unite: 2, bpm: 45, transition: "palier" },
    ],
    nuances: [{ mesure: 0, position: 0, gain: 0.45 }],
    attentes: [],
    liaisons: [],
    pedales: [],
  };
  for (let i = 0; i < 200; i++) {
    for (let k = 0; k < 3; k++) {
      const id = "g" + i + "-" + k;
      technical.grille.push({
        id,
        measure: 2 + Math.floor(i / 8),
        position: 480 * (i % 8),
        writtenTicks: 480,
        midi: 48 + 6 * k,
        origine: "simulation " + i,
      });
      technical.decisions[id] = { portee: k ? "D" : "G", duration: 300 };
    }
  }
  const score = fromGrid(technical);
  expect(score.events.length).toBe(600);
  for (const speed of [1, 0.75, 0.5]) {
    const c = new Clock(score);
    c.rate(speed, 0);
    for (let m = 1; m <= 25; m++) {
      c.passage(m, m, false);
      c.play(0);
      const p = new Piano(course);
      const t = c.position(1 / speed);
      project(p, score, t);
      expect([...p.held.values()]).toEqual([48, 54, 60]);
      expect(p.pose(60, t).hammer).toBe(1);
      expect(c.position((c.to - c.from) / speed + 1)).toBe(c.to);
    }
  }
});
