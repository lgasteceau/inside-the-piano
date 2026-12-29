// Millisecondes de référence. Une section vaut deux secondes.
export const section = 2000,
  course = 60;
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
export const cases = [
  scenario(
    "Accords et forte",
    8000,
    [
      [450, 720, 55, 60, 65, 70],
      [1450, 1250, 58, 66],
      [2000, 420, 61, 64],
      [3100, 380, 55, 60, 65, 70],
      [4000, 950, 58, 66],
      [4008, 942, 61, 64],
      [5600, 900, 60, 63, 66],
      [6800, 650, 55, 60, 65, 70],
    ],
    [
      [900, 2350],
      [3450, 4000],
      [5300, 6150],
    ],
  ),
  scenario(
    "Répétitions",
    6000,
    Array.from({ length: 18 }, (_, i) => [
      400 +
        Math.floor(i / 6) * 2000 +
        (i % 6) * [280, 200, 140][Math.floor(i / 6)],
      70,
      60,
    ]),
    [[2300, 3650]],
  ),
  scenario(
    "88 touches",
    16000,
    Array.from({ length: 88 }, (_, i) => [200 + i * 175, 105, 21 + i]),
  ),
  scenario(
    "Limites des étouffoirs",
    6000,
    [
      [400, 850, 21, 88, 89, 108],
      [1980, 800, 88, 89],
      [3600, 1100, 21, 108],
    ],
    [
      [800, 2200],
      [3100, 3950],
    ],
  ),
];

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
  rate(value, now) {
    if (![0.5, 0.75, 1].includes(value)) throw Error("Vitesse inconnue");
    this.base = this.position(now);
    this.anchor = now;
    this.speed = value;
  }
  passage(first, last, loop) {
    if (
      !(
        first >= 1 &&
        first <= last &&
        last * section <= this.score.length &&
        Number.isInteger(first) &&
        Number.isInteger(last)
      )
    )
      throw Error("Passage invalide");
    this.from = (first - 1) * section;
    this.to = last * section;
    this.loop = loop;
    this.seek(this.from);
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
