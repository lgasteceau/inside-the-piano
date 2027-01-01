export const course = 60;
export function scenario(label, length, groups, forte = []) {
  const events = [];
  for (const [at, duration, ...notes] of groups) {
    if (
      !Number.isFinite(at) ||
      !Number.isFinite(duration) ||
      at < course ||
      duration <= 0 ||
      at + Math.max(duration, 120) > length
    )
      throw Error("Durée hors limites");
    for (const n of notes) {
      if (!Number.isInteger(n) || n < 21 || n > 108)
        throw Error("Touche hors limites");
      const same = events.find((e) => e.n === n && e.at === at);
      if (same) same.end = Math.max(same.end, at + duration);
      else events.push({ n, at, end: at + duration });
    }
  }
  events.sort((a, b) => a.at - b.at);
  const last = new Map();
  for (const e of events) {
    const prev = last.get(e.n);
    if (prev && (e.at - course < prev.end || e.at - prev.at < 120))
      throw Error("Réarmement impossible");
    if (prev) prev.returnMs = Math.min(92, e.at - course - prev.at - 28);
    last.set(e.n, e);
  }
  if (forte.some(([a, b]) => !(0 <= a && a < b && b <= length)))
    throw Error("Forte hors limites");
  return { label, length, events, forte };
}
export class Clock {
  constructor(score) {
    this.score = score;
    this.speed = 1;
    this.from = 0;
    this.to = score.length;
    this.loop = false;
    this.seek(0);
  }
  position(now) {
    if (!this.running) return this.base;
    const t = this.base + (now - this.anchor) * this.speed;
    if (t < this.to) return t;
    if (this.loop) return this.from + ((t - this.from) % (this.to - this.from));
    this.seek(this.to);
    return this.to;
  }
  seek(t) {
    this.running = false;
    this.base = Math.min(this.to, Math.max(this.from, t));
  }
  play(now) {
    if (this.running) return;
    if (this.base === this.to) this.base = this.from;
    this.anchor = now;
    this.running = true;
  }
}
// Projection pure du temps sur les registres visuels de Piano.
// Aucun appel à down(), aucune file de frappes à purger au saut.
export function project(piano, score, t) {
  piano.held.clear();
  piano.hits.clear();
  piano.pedals.clear();
  piano.last = 60;
  if (score.forte.some(([a, b]) => a <= t && t < b)) piano.pedals.add("forte");
  for (const { n, at, end, returnMs = 92 } of score.events) {
    if (at - course > t) break;
    piano.last = n;
    if (t < end) piano.held.set(String(n), n);
    // Contract only the rebound, keeping the contact and next ascent intact.
    if (t < at + 28 + returnMs) {
      const elapsed = Math.max(0, t - at - 28);
      piano.hits.set(n, at - elapsed * (92 / returnMs - 1));
    }
  }
}
