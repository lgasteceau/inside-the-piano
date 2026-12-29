import { noteName, noteHasDamper } from "../../src/types/piano";
let whites = 0;
export const keys = Array.from({ length: 88 }, (_, i) => {
  const midi = i + 21,
    name = noteName(midi),
    black = name.includes("♯");
  const x = black ? whites : whites++ + 0.5;
  return { midi, name, black, x, fitted: noteHasDamper(midi) };
});
export const natural = keys.filter((k) => !k.black);
export type Key = (typeof keys)[number];
export const key = (n: number) => keys[n - 21];
export const visible = (k: Key, start: number, count: number) =>
  k.x > start && k.x < start + count;

type Voice = { id: number; n: number; impact: number; end: number };
export class Piano {
  held = new Map<string, number>();
  pedals = new Set<string>();
  voices: Voice[] = [];
  strikes = 0;
  stolen = 0;
  last = 60;
  hits = new Map<number, number>();
  constructor(public delay = 0) {}
  down(owner: string, n: number, t: number) {
    if (!key(n) || this.held.get(owner) === n) return;
    this.up(owner, t);
    const first = !this.pressed(n);
    this.held.set(owner, n);
    if (!first) return;
    this.collect(t);
    if (this.voices.length >= 32) {
      const fading = this.voices.find((v) => v.end <= t + 90);
      const victim =
        fading ?? this.voices.find((v) => !this.pressed(v.n)) ?? this.voices[0];
      this.voices.splice(this.voices.indexOf(victim), 1);
      this.stolen++;
    }
    const impact = t + this.delay;
    this.last = n;
    this.hits.set(n, impact);
    this.voices.push({ id: ++this.strikes, n, impact, end: impact + 6000 });
    return impact;
  }
  pressed(n: number) {
    for (const note of this.held.values()) if (note === n) return true;
    return false;
  }
  lifted(n: number) {
    return key(n).fitted && (this.pedals.size > 0 || this.pressed(n));
  }
  up(owner: string, t: number) {
    const n = this.held.get(owner);
    if (n === undefined) return;
    this.held.delete(owner);
    this.damp(n, t);
  }
  damp(n: number, t: number) {
    if (key(n).fitted && !this.lifted(n))
      for (const v of this.voices)
        if (v.n === n) v.end = Math.min(v.end, Math.max(t, v.impact) + 90);
  }
  pedal(owner: string, on: boolean, t: number) {
    if (on) this.pedals.add(owner);
    else if (this.pedals.delete(owner) && !this.pedals.size)
      for (const k of keys) this.damp(k.midi, t);
  }
  collect(t: number) {
    this.voices = this.voices.filter((v) => v.end > t);
  }
  pose(n: number, t: number, reduced = false) {
    const age = t - (this.hits.get(n) ?? -Infinity);
    const down = this.pressed(n);
    const hammer = reduced
      ? 0
      : age < 0
        ? Math.max(0, 1 + age / this.delay)
        : age < 28
          ? 1
          : Math.max(0, 1 - (age - 28) / 92) ** 2;
    // A very short tap may finish before the scheduled contact. Hold the felt
    // clear through the same contact window as the animated hammer.
    const transient = !reduced && !down && age < 28 && key(n).fitted;
    return {
      down,
      lift: this.lifted(n) || transient,
      hammer,
      flash: !reduced && age >= 0 && age < 120,
    };
  }
  stop() {
    this.held.clear();
    this.pedals.clear();
    this.hits.clear();
    this.voices = [];
  }
}
