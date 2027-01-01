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
    this.turn = 1;
    this.from = 0;
    this.to = score.length;
    this.loop = false;
    this.seek(0);
  }
  // Inverse maps between output time and musical time since play().
  // A rate change is scheduled beyond every attack already submitted.
  elapsed(now) {
    const part =
      this.segments.findLast((s) => s.time <= now) ?? this.segments[0];
    return part.offset + (now - part.time) * part.speed;
  }
  deadline(offset) {
    const part =
      this.segments.findLast((s) => s.offset <= offset) ?? this.segments[0];
    return part.time + (offset - part.offset) / part.speed;
  }
  retime(time, speed) {
    const offset = this.elapsed(time);
    if (this.segments.at(-1).time === time) this.segments.pop();
    this.segments.push({ time, offset, speed });
    this.speed = speed;
  }
  position(now) {
    if (!this.running) return this.base;
    const span = this.to - this.from;
    const distance = this.base - this.from + this.elapsed(now);
    // When looping is turned off, finish the current pass before stopping.
    if (this.loop) this.wraps = Math.floor(distance / span);
    this.turn = this.originTurn + this.wraps;
    const within = distance - this.wraps * span;
    if (this.loop || within < span) return this.from + within;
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
    this.wraps = 0;
    this.originTurn = this.turn;
    this.segments = [{ time: now, offset: 0, speed: this.speed }];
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
