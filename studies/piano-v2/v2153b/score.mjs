import { Clock as SilentClock, scenario, course } from "../v2152/transport.mjs";

// A quarter note is one beat. Positions are zero-based, measures one-based.
export function compile({ label, measures, beats, ppq, tempo, notes, pedals }) {
  if (
    ![measures, beats, ppq].every((v) => Number.isSafeInteger(v) && v > 0) ||
    measures > 1000
  )
    throw Error("Grille invalide");
  const width = beats * ppq,
    total = measures * width;
  function tick({ measure, position }) {
    if (
      !Number.isInteger(measure) ||
      measure < 1 ||
      measure > measures ||
      !Number.isInteger(position) ||
      position < 0 ||
      position >= width
    )
      throw Error("Position invalide");
    return (measure - 1) * width + position;
  }
  const changes = tempo.map((e) => ({ at: tick(e), bpm: e.bpm }));
  if (
    changes[0]?.at !== 0 ||
    changes.some(
      ({ at, bpm }, i) =>
        !(bpm > 0 && Number.isFinite(bpm)) || (i && at <= changes[i - 1].at),
    )
  )
    throw Error("Tempo invalide");
  function ms(t) {
    let elapsed = 0;
    for (const [i, c] of changes.entries()) {
      if (t <= c.at) break;
      elapsed +=
        ((Math.min(t, changes[i + 1]?.at ?? total) - c.at) * 60000) /
        (ppq * c.bpm);
    }
    return elapsed;
  }
  const ids = new Set();
  function span(e) {
    const t = tick(e);
    if (
      typeof e.id !== "string" ||
      !e.id ||
      ids.has(e.id) ||
      !Number.isInteger(e.duration) ||
      e.duration <= 0 ||
      t + e.duration > total
    )
      throw Error("Identifiant ou durée invalide");
    ids.add(e.id);
    return [ms(t), ms(t + e.duration)];
  }
  const forte = [];
  for (const p of pedals) {
    if (p.type !== "forte") throw Error("Pédale non prise en charge");
    forte.push(span(p));
  }
  forte.sort((a, b) => a[0] - b[0]);
  const groups = notes.map((e) => {
    const [at, end] = span(e);
    return [at, end - at, e.midi];
  });
  const score = scenario(label, ms(total), groups, forte);
  score.bounds = Array.from({ length: measures + 1 }, (_, i) => ms(i * width));
  for (const event of score.events) {
    let release = event.end;
    // An older voice can still ring while its key is pressed again under forte.
    const lifts = [
      ...forte,
      ...score.events
        .filter((e) => e.n === event.n)
        .map((e) => [e.at - course, e.end]),
    ];
    lifts.sort((a, b) => a[0] - b[0]);
    for (const [a, b] of lifts) if (a <= release && release < b) release = b;
    event.release = event.n <= 88 ? release : Infinity;
  }
  return score;
}

export class Clock extends SilentClock {
  passage(first, last, loop) {
    const b = this.score.bounds;
    if (
      !Number.isInteger(first) ||
      !Number.isInteger(last) ||
      first < 1 ||
      first > last ||
      last >= b.length
    )
      throw Error("Mesures invalides");
    this.from = b[first - 1];
    this.to = b[last];
    this.loop = loop;
    this.seek(this.from);
  }
  get first() {
    return this.score.bounds.indexOf(this.from) + 1;
  }
  get last() {
    return this.score.bounds.indexOf(this.to);
  }
  get count() {
    return this.score.bounds.length - 1;
  }
}

function fixture(
  label,
  groups,
  pedals = [],
  tempo = [{ measure: 1, position: 0, bpm: 120 }],
) {
  const notes = groups.flatMap(([measure, position, duration, ...chord], i) =>
    chord.map((midi) => ({
      id: "n" + i + "-" + midi,
      measure,
      position,
      duration,
      midi,
    })),
  );
  return {
    label,
    measures: 3,
    beats: 4,
    ppq: 1000,
    tempo,
    notes,
    pedals: pedals.map(([measure, position, duration], i) => ({
      id: "p" + i,
      measure,
      position,
      duration,
      type: "forte",
    })),
  };
}
export const examples = [
  fixture(
    "Accords et forte",
    [
      [1, 800, 1250, 55, 60, 65, 70],
      [1, 2900, 2700, 55, 65],
      [2, 0, 800, 60, 70],
      [2, 2300, 950, 55, 60, 65, 70],
      [3, 600, 1200, 55, 60],
      [3, 616, 1184, 65, 70],
    ],
    [
      [1, 1600, 3200],
      [2, 3000, 1600],
    ],
  ),
  fixture(
    "Répétitions",
    Array.from({ length: 18 }, (_, i) => [
      1 + Math.floor(i / 6),
      500 + (i % 6) * 320,
      160,
      60,
    ]),
    [[2, 400, 2200]],
  ),
  fixture(
    "Tempo variable",
    [
      [1, 1000, 900, 60, 65],
      [2, 0, 1400, 60, 65],
      [3, 1000, 1200, 60, 65],
    ],
    [],
    [120, 80, 150].map((bpm, i) => ({ measure: i + 1, position: 0, bpm })),
  ),
  fixture(
    "Avec et sans étouffoir",
    [
      [1, 700, 1400, 88, 89],
      [2, 0, 900, 88, 89],
      [3, 400, 800, 88, 89],
    ],
    [[1, 1100, 3400]],
  ),
];
export const cases = examples.map(compile);
