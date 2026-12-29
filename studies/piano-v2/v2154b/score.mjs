import { Clock as Base, scenario, course } from "../v2152/transport.mjs";
const check = (ok, message) => {
  if (!ok) throw Error(message);
};
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
function fraction(x) {
  const match = /^(\d+)(?:\/(\d+))?$/.exec(String(x));
  check(match, "Fraction invalide");
  const n = Number(match[1]),
    d = Number(match[2] ?? 1);
  check(
    Number.isSafeInteger(n) && Number.isSafeInteger(d) && d > 0,
    "Fraction invalide",
  );
  return [n, d];
}
export function pitch(name) {
  const m = /^([A-G])([#b]?)([0-8])$/.exec(name);
  check(m, "Hauteur invalide");
  const n =
    12 * (+m[3] + 1) +
    { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] +
    (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0);
  check(n >= 21 && n <= 108, "Hors clavier");
  return n;
}
export function compile(data) {
  const {
    label,
    mesures,
    levee = 0,
    largeur = 4,
    lecture,
    tempo,
    pedales,
    attentes,
    nuances,
    liaisons,
  } = data;
  check(
    [lecture, tempo, pedales, attentes, nuances, liaisons].every(Array.isArray),
    "Pistes à préciser",
  );
  check(
    Number.isInteger(mesures) && mesures > 0 && mesures <= 2000,
    "Mesures invalides",
  );
  let ppq = 1;
  const fields = [levee, largeur];
  for (const row of [...lecture, ...tempo, ...pedales, ...attentes, ...nuances])
    for (const k of ["position", "duree", "articulation", "unite"])
      if (row[k] != null) fields.push(row[k]);
  for (const x of fields) {
    const [, d] = fraction(x);
    ppq = (ppq / gcd(ppq, d)) * d;
    check(Number.isSafeInteger(ppq) && ppq <= 1e9, "Résolution excessive");
  }
  function ticks(x) {
    const [n, d] = fraction(x),
      v = n * (ppq / d);
    check(Number.isSafeInteger(v), "Temps non représentable");
    return v;
  }
  const pickup = ticks(levee),
    width = ticks(largeur),
    total = pickup + mesures * width,
    first = pickup ? 0 : 1;
  check(width > pickup && Number.isSafeInteger(total), "Grille invalide");
  const start = (m) => (m === 0 ? 0 : pickup + (m - 1) * width);
  function pos(e) {
    const m = e.mesure,
      p = ticks(e.position);
    check(
      Number.isInteger(m) &&
        m >= first &&
        m <= mesures &&
        p < start(m + 1) - start(m),
      "Position hors mesure",
    );
    return start(m) + p;
  }
  const map = tempo.map((e) => ({
    at: pos(e),
    q: (e.bpm * ticks(e.unite)) / ppq,
    mode: e.transition,
  }));
  check(
    map[0]?.at === 0 &&
      map.every(
        (e, i) =>
          Number.isFinite(e.q) &&
          e.q > 0 &&
          (!i || map[i - 1].at < e.at) &&
          (e.mode === "palier" ||
            (e.mode === "lineaire" && i + 1 < map.length)),
      ),
    "Tempo explicite requis",
  );
  const waits = new Map();
  for (const w of attentes) {
    const at = pos(w);
    check(!waits.has(at) && ticks(w.duree) > 0, "Attente ambiguë");
    check(
      w.phase === undefined || ["avant", "apres"].includes(w.phase),
      "Phase inconnue",
    );
    waits.set(at, { beats: ticks(w.duree) / ppq, after: w.phase === "apres" });
  }
  function time(t) {
    let ms = course;
    for (let i = 0; i < map.length; i++) {
      const a = map[i],
        b = map[i + 1];
      if (t <= a.at) break;
      const beats = (Math.min(t, b?.at ?? total) - a.at) / ppq;
      const slope =
        a.mode === "lineaire" ? ((b.q - a.q) * ppq) / (b.at - a.at) : 0;
      ms +=
        60000 *
        (slope ? Math.log1p((slope * beats) / a.q) / slope : beats / a.q);
    }
    for (const [at, d] of waits)
      if (at < t || (at === t && !d.after)) {
        const i = map.findLastIndex((e) => e.at <= at),
          a = map[i],
          b = map[i + 1];
        const q =
          a.mode === "lineaire"
            ? a.q + ((b.q - a.q) * (at - a.at)) / (b.at - a.at)
            : a.q;
        ms += (60000 * d.beats) / q;
      }
    return ms;
  }
  const levels = nuances.map((e) => ({ at: pos(e), gain: e.gain }));
  check(
    levels[0]?.at === 0 &&
      levels.every(
        (v, i) =>
          v.gain > 0 &&
          v.gain <= 1 &&
          Number.isFinite(v.gain) &&
          (!i || levels[i - 1].at < v.at),
      ),
    "Nuance explicite requise",
  );
  const heads = new Map(),
    origins = new Set();
  for (const row of lecture) {
    const { id, portee, occurrences, notes } = row;
    const at = pos(row),
      span = ticks(row.duree),
      hold = ticks(row.articulation ?? row.duree);
    check(
      typeof id === "string" &&
        id &&
        !origins.has(id) &&
        ["D", "G"].includes(portee) &&
        Number.isInteger(occurrences) &&
        occurrences > 0 &&
        occurrences <= 10000 &&
        hold > 0 &&
        hold <= span &&
        at + span * occurrences <= total,
      "Ligne invalide",
    );
    if (row.gain !== undefined)
      check(
        Number.isFinite(row.gain) && row.gain > 0 && row.gain <= 1,
        "Gain invalide",
      );
    origins.add(id);
    if (notes === "rest") continue;
    for (let i = 0; i < occurrences; i++)
      for (const name of notes.trim().split(/\s+/)) {
        const n = pitch(name),
          key = id + "/" + i + "/" + name;
        check(!heads.has(key), "Tête dupliquée");
        heads.set(key, {
          key,
          n,
          at: at + i * span,
          end: at + i * span + hold,
          writtenEnd: at + (i + 1) * span,
          portee,
          gain: row.gain,
          source: row.source ?? id,
        });
      }
  }
  for (const { de, vers } of liaisons) {
    const a = heads.get(de),
      b = heads.get(vers);
    check(
      a && b && a.n === b.n && a.writtenEnd === b.at && !a.next && !b.prev,
      "Liaison invalide",
    );
    a.next = b;
    b.prev = a;
  }
  const contacts = new Map();
  for (const h of heads.values()) {
    if (h.prev) continue;
    let end = h;
    const links = [h.key];
    while (end.next) {
      end = end.next;
      links.push(end.key);
    }
    const at = time(h.at),
      key = at + "/" + h.n;
    const v = contacts.get(key) ?? { at, n: h.n, end: 0, ids: [], gain: 0 };
    v.gain = Math.max(
      v.gain,
      h.gain ?? levels.findLast((x) => x.at <= h.at).gain,
    );
    v.end = Math.max(v.end, time(end.end));
    v.ids.push(...links);
    contacts.set(key, v);
  }
  const forte = [];
  let down = null,
    previous = -1,
    priority = -1;
  for (const p of pedales) {
    const t = pos(p);
    check(
      p.pedale === "forte" &&
        p.etat === (down === null ? 1 : 0) &&
        Number.isInteger(p.priorite) &&
        (t > previous || (t === previous && p.priorite > priority)),
      "Pédalisation ambiguë",
    );
    previous = t;
    priority = p.priorite;
    if (p.etat) down = time(t);
    else {
      forte.push([down, time(t)]);
      down = null;
    }
  }
  check(down === null, "Forte non relâchée");
  const groups = [...contacts.values()].map((v) => [v.at, v.end - v.at, v.n]);
  const score = scenario(label, time(total), groups, forte);
  score.first = first;
  score.bounds = Array.from({ length: mesures - first + 2 }, (_, i) =>
    i ? time(start(i + first)) : 0,
  );
  score.heads = heads;
  const byPitch = new Map();
  for (const e of score.events) {
    const v = contacts.get(e.at + "/" + e.n);
    e.ids = v.ids;
    e.gain = v.gain;
    if (!byPitch.has(e.n)) byPitch.set(e.n, []);
    byPitch.get(e.n).push(e);
  }
  for (const [n, list] of byPitch) {
    const spans = [...forte, ...list.map((e) => [e.at - course, e.end])].sort(
      (a, b) => a[0] - b[0],
    );
    const merged = [];
    for (const [a, b] of spans) {
      const last = merged.at(-1);
      if (last && a <= last[1]) last[1] = Math.max(last[1], b);
      else merged.push([a, b]);
    }
    let i = 0;
    for (const e of list) {
      while (merged[i][1] < e.end) i++;
      e.release = n <= 88 ? merged[i][1] : Infinity;
    }
  }
  return score;
}

export class Clock extends Base {
  get count() {
    return this.score.bounds.length - 2 + this.score.first;
  }
  get first() {
    return this.score.bounds.indexOf(this.from) + this.score.first;
  }
  get last() {
    return this.score.bounds.indexOf(this.to) + this.score.first - 1;
  }
  passage(first, last, loop) {
    const s = this.score;
    check(
      Number.isInteger(first) &&
        Number.isInteger(last) &&
        first >= s.first &&
        first <= last &&
        last <= this.count,
      "Passage invalide",
    );
    this.from = s.bounds[first - s.first];
    this.to = s.bounds[last - s.first + 1];
    this.loop = loop;
    this.seek(this.from);
  }
}
const names = "C C# D D# E F F# G G# A A# B".split(" ");
export const note = (n) => names[n % 12] + (Math.floor(n / 12) - 1);
const point = (mesure, position = 0) => ({ mesure, position });
const row = (id, m, p, d, notes, extra = {}) => ({
  id,
  ...point(m, p),
  portee: "D",
  duree: d,
  occurrences: 1,
  notes,
  ...extra,
});
const pace = (m, bpm = 60) => ({
  ...point(m),
  bpm,
  unite: 1,
  transition: "palier",
});
const pedal = (m, p, etat) => ({
  ...point(m, p),
  pedale: "forte",
  etat,
  priorite: 1,
});
const base = {
  mesures: 75,
  tempo: [pace(1)],
  attentes: [],
  nuances: [{ ...point(1), gain: 0.65 }],
  liaisons: [],
  pedales: [],
};
export const endurance = {
  ...base,
  label: "Endurance · 5 min",
  lecture: Array.from({ length: 150 }, (_, i) => {
    const k = Math.floor(i / 5) % 10;
    return row(
      "g" + i,
      1 + Math.floor(i / 2),
      i % 2 ? "5/2" : "1/2",
      "3/4",
      [21, 51, 81].map((n) => note(n + 3 * k)).join(" "),
    );
  }),
  pedales: Array.from({ length: 75 }, (_, i) => [
    pedal(i + 1, 1, 1),
    pedal(i + 1, 2, 0),
  ]).flat(),
};
export const short = {
  ...base,
  label: "Levée et liaisons",
  mesures: 4,
  levee: 1,
  tempo: [
    pace(0, 90),
    { ...pace(2, 90), transition: "lineaire" },
    pace(3, 120),
  ],
  nuances: [
    { ...point(0), gain: 0.35 },
    { ...point(2), gain: 0.85 },
  ],
  attentes: [{ ...point(3, 2), duree: "3/2" }],
  lecture: [
    row("a", 0, 0, 1, "C4 F4"),
    row("b", 1, 0, 2, "C4"),
    row("c", 1, 0, 1, "A4"),
    row("d", 2, "1/3", 1, "C4 F4 A4", { occurrences: 3, articulation: "2/3" }),
    row("e", 3, 1, 2, "C4 F4 A4"),
    row("f", 4, 0, 2, "C4 F4 A4"),
  ],
  liaisons: [{ de: "a/0/C4", vers: "b/0/C4" }],
  pedales: [pedal(0, "1/2", 1), pedal(1, 3, 0)],
};
export const dense = {
  ...base,
  label: "Accords · 12 voix",
  mesures: 2,
  lecture: [
    row("x", 1, 0, 1, "C3 C#3 D3 D#3 E3 F3 F#3 G3 G#3 A3 A#3 B3", {
      occurrences: 8,
      articulation: "1/2",
    }),
  ],
};
export const cases = [short, endurance, dense].map(compile);
