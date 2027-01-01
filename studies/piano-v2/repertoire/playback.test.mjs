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
