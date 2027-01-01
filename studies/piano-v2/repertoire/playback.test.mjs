import { project, course, scenario } from "./transport.mjs";
import { exercise, Clock } from "./score.mjs";
import { Cursor } from "./cursor.mjs";
import { Session } from "./session.mjs";
import { it, expect } from "vitest";
import { Acoustic } from "./acoustic.mjs";
import { onset, placement } from "./onset.mjs";
import { Piano } from "../../jouer/piano";
import { zone } from "../../clavier88/bank";
function impulse(at, second = at, rate = 48000, length = 2400) {
  const data = [new Float32Array(length), new Float32Array(length)];
  for (const [ch, index] of [at, second].entries())
    if (index !== null) data[ch][index] = -0.004;
  return {
    length,
    duration: length / rate,
    sampleRate: rate,
    numberOfChannels: 2,
    getChannelData: (i) => data[i],
  };
}
function fake(buffers) {
  const starts = [];
  const player = Object.assign(Object.create(Acoustic.prototype), {
    fetching: true,
    engine: { ctx: { currentTime: 0, sampleRate: 48000 }, bank: { buffers } },
    live: new Set(),
    lengths: new Map(),
    history: new Map(),
    cycle: 0,
    next: [],
    schedule: (job) => starts.push(job),
  });
  return { player, starts };
}
it("lit les deux canaux sans modifier les échantillons, mesure au taux de la zone", () => {
  const buf = impulse(520, 175);
  const before = buf.getChannelData(1).slice();
  expect(onset(buf, 1)).toBe(175 / 48000);
  expect(onset(buf, 0.5)).toBe(349 / 48000);
  expect(buf.getChannelData(1)).toEqual(before);
  expect(() => onset(impulse(1700), 1)).toThrow();
  expect(() => onset(impulse(null), 1)).toThrow();
});
it("aligne sans tronquer les 88 touches même si la prise est transposée", () => {
  const buf = impulse(427);
  for (let n = 21; n <= 108; n++) {
    const { rate } = zone(n),
      lead = onset(buf, rate);
    const target = 1.234567;
    const hit = placement(target, 0, lead, rate, 48000);
    expect(hit.offset).toBe(0);
    expect(Math.abs(hit.when + lead - target)).toBeLessThanOrEqual(
      0.5 / 48000 + 1e-10,
    );
    const resumed = placement(target + 1, 275, lead, rate, 48000);
    expect(resumed.when).toBe(target + 1);
    expect(resumed.offset / rate).toBeCloseTo(0.275 + lead, 8);
  }
});
it("teste la dispersion de 8,25 ms au point de programmation réel", () => {
  const buffers = new Map([
    [45, impulse(67)],
    [75, impulse(426)],
    [105, impulse(463)],
  ]);
  const { player, starts } = fake(buffers);
  player.next = [45, 75, 105].map((n) => ({ event: { n }, age: 0, when: 0.1 }));
  player.pump({ loop: false });
  expect(starts).toHaveLength(3);
  expect(starts[0].when - starts[2].when).toBeCloseTo(0.00825, 9);
  for (const j of starts) {
    expect(j.offset).toBe(0);
    expect(j.when + j.lead).toBeCloseTo(0.1, 9);
  }
});
it("refuse le groupe complet si le pré-départ est tardif ou une prise muette", () => {
  for (const bad of [impulse(null), impulse(600)]) {
    const { player, starts } = fake(
      new Map([
        [60, impulse(10)],
        [63, bad],
      ]),
    );
    player.next = [60, 63].map((n) => ({ event: { n }, age: 0, when: 0.01 }));
    expect(() => player.pump({ loop: false })).toThrow();
    expect(starts.length).toBe(0);
  }
});
it("refuse une répétition trop tôt pour le réarmement", () => {
  expect(() =>
    scenario("test", 1000, [
      [100, 50, 60],
      [219, 40, 60],
    ]),
  ).toThrow();
  expect(() =>
    scenario("test", 1000, [
      [100, 90, 60],
      [240, 60, 60],
    ]),
  ).toThrow();
});
for (const speed of [1, 0.75, 0.5]) {
  it(speed + "× · 301 contacts et réarmements sur le même marteau", () => {
    const c = new Clock(exercise(true));
    c.speed = speed;
    c.play(100);
    const { player, starts } = fake(new Map([[60, impulse(463)]]));
    player.enqueue(c);
    const piano = new Piano(course);
    for (const e of c.score.events) {
      project(piano, c.score, e.at - course);
      expect(piano.pose(60, e.at - course).hammer).toBe(0);
      project(piano, c.score, e.at);
      expect(piano.pose(60, e.at).hammer).toBe(1);
      player.engine.ctx.currentTime = e.at / speed / 1000;
      player.pump(c);
    }
    expect(starts).toHaveLength(301);
    for (const j of starts)
      expect(j.when + j.lead).toBeCloseTo(0.1 + j.event.at / speed / 1000, 5);
  });
  it(speed + "× · changement de vue au tour 151 et pause sous pédale", () => {
    const audio = new Acoustic({ bank: {} }, () => {});
    const params = new URLSearchParams(
      "vue=analyse&debut=16&fin=16&boucle=1&vitesse=" + speed,
    );
    const cursor = new Cursor(params, audio);
    const session = new Session(params, cursor);
    const c = cursor.clock;
    c.play(100);
    audio.previous = 0;
    audio.now = () => 100 + 300700 / speed;
    cursor.sample();
    session.enter("contemplation");
    expect(cursor.time).toBeCloseTo(c.from + 700);
    expect(cursor.turn).toBe(151);
    expect(cursor.running).toBe(true);
    const p = new Piano(course);
    project(p, c.score, cursor.time);
    expect(p.held.size).toBe(0);
    expect(p.lifted(60)).toBe(true);
    session.enter("programme");
    expect(cursor.running).toBe(false);
    c.play(1000);
    audio.next = [];
    audio.cycle = 0;
    audio.enqueue(c);
    expect(audio.next.filter((j) => j.age > 0)).toHaveLength(5);
    expect(audio.next.filter((j) => j.age === 0)).toHaveLength(5);
    session.enter("analyse");
    expect(cursor.turn).toBe(151);
    expect(c.position(1000 + 1300 / speed)).toBeCloseTo(c.from);
    expect(cursor.turn).toBe(152);
  });
}
it("maintient la résonance sous forte, sa durée réelle et le tour à deux changements de vitesse", () => {
  const ctx = { currentTime: 0.773 };
  const audio = new Acoustic({ bank: {}, ctx }, () => {});
  const cursor = new Cursor(
    new URLSearchParams("debut=16&fin=16&boucle=1"),
    audio,
  );
  const c = cursor.clock;
  c.play(100);
  audio.previous = 0;
  audio.next = [];
  audio.cycle = 0;
  audio.enqueue(c);
  audio.next = audio.next.slice(5);
  const stops = [];
  const voice = {
    target: 0.225,
    damp: 1.6,
    limit: 2.1,
    natural: 10,
    until: 1.69,
    source: { context: ctx, stop: (t) => stops.push(t) },
    gain: {
      gain: {
        cancelScheduledValues() {},
        linearRampToValueAtTime() {},
        setValueAtTime() {},
      },
    },
  };
  audio.live.add(voice);
  cursor.speed(0.5);
  expect(stops[0]).toBeCloseTo(2.48);
  expect(audio.next[0].when).toBeCloseTo(1.39);
  expect(c.position(805)).toBeCloseTo(c.from + 705);
  expect(c.position(910)).toBeCloseTo(c.from + 760);
  ctx.currentTime = 0.873;
  cursor.speed(1);
  expect(audio.next[0].when).toBeCloseTo(1.15);
  expect(stops[1]).toBeCloseTo(1.74);
  audio.now = () => 1060;
  cursor.pause();
  expect(cursor.time).toBeCloseTo(c.from + 910);
  expect(
    audio.history.get(c.score.events.find((e) => e.at > c.from)).age,
  ).toBeCloseTo(835);
  expect(cursor.turn).toBe(1);
  c.play(2000);
  expect(c.position(3090)).toBeCloseTo(c.from, 8);
  expect(cursor.turn).toBe(2);
});
it("une limite de boucle n’accumule pas de retard après reprogrammation", () => {
  const c = new Clock(exercise(true));
  c.passage(1, 1, true);
  c.play(100);
  c.retime(1800, 0.5);
  c.retime(2200, 0.75);
  for (const offset of [0, 1700, 1750, 1900, 2000, 300000]) {
    expect(c.elapsed(c.deadline(offset))).toBeCloseTo(offset, 6);
  }
  expect(c.position(2400)).toBeCloseTo(c.from + 50);
});
it("termine le tour courant et annule seulement les attaques du tour anticipé", () => {
  const c = new Clock(exercise(false));
  c.passage(16, 16, true);
  c.play(100);
  const audio = new Acoustic({ bank: {} }, () => {});
  audio.next = [];
  audio.cycle = 0;
  for (let i = 0; i < 4; i++) audio.enqueue(c);
  const stops = [];
  for (const turn of [1, 2])
    audio.live.add({
      turn,
      source: { stop: () => stops.push(turn), disconnect() {} },
    });
  expect(c.position(2800)).toBeCloseTo(c.from + 700);
  expect(c.turn).toBe(2);
  audio.repeat(c, false);
  expect(stops).toEqual([2]);
  expect(audio.cycle).toBe(2);
  expect(audio.next.every((j) => j.turn <= 1)).toBe(true);
  expect(c.position(2800)).toBeCloseTo(c.from + 700);
  expect(c.running).toBe(true);
  audio.repeat(c, true);
  audio.enqueue(c);
  expect(audio.next.find((j) => j.turn === 2).when).toBeCloseTo(4.225);
  expect(c.position(4110)).toBeCloseTo(c.from + 10);
  expect(c.turn).toBe(2);
  audio.repeat(c, false);
  expect(c.position(6200)).toBeCloseTo(c.to);
  expect(c.running).toBe(false);
});
