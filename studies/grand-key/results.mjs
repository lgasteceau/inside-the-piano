import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { stats } from "./browser.mjs";

export const fr = (value, n = 2) => Number(value).toFixed(n).replace(".", ",");
const formats = { desktop: "Bureau", tablet: "Tablette", mobile: "Mobile" };
const subjects = {
  ensemble: "Ensemble",
  clavier: "Clavier",
  cordes: "Cordes",
  action: "Mécanique",
  ghost: "Fantôme",
  escape: "Échappement",
};
const fields = [
  "startDelay",
  "strike",
  "strikeError",
  "strikeToAttack",
  "strikeToBuffer",
  "strikeToDraw",
  "bufferToOnset",
  "drawToPcm",
  "seatToRelease",
  "releaseToStop",
  "cycle",
  "peak",
  "tail",
  "fps",
  "p95",
];
function measures(list) {
  const numbers = Object.fromEntries(
    fields.map((key) => {
      const values = list.map((r) => r[key]);
      assert(values.length && values.every(Number.isFinite), key);
      return [key, stats(values)];
    }),
  );
  return {
    ...numbers,
    n: list.length,
    intervals: list.reduce((n, r) => n + r.interval.n, 0),
    pitch: stats(list.map((r) => r.pitch.hz)),
  };
}
export async function collect(work) {
  const json = async (path) =>
    JSON.parse(await readFile(join(work, path), "utf8"));
  const build = (await readFile(join(work, "demo/index.html"), "utf8")).match(
    /src="\/assets\/([^"]+.js)"/,
  )[1];
  const checks = await json("interactions/results.json");
  assert.deepEqual(checks.errors, []);
  assert.equal(checks.layouts.length, 6);
  const inputs = checks.checks.length;
  const series = (await json("paired/captures.json")).series;
  assert.equal(series.length, 19);
  assert(series.every((s) => s.roundtrip.identical));
  assert.equal(series.filter((s) => s.archive?.identical).length, 4);
  const orbit = [],
    setups = [];
  for (const [layout, format] of Object.entries(formats)) {
    const device = await json(`${layout}/device.json`);
    assert.equal(device.browser, checks.browser);
    const { summary, errors } = await json(`${layout}/summary.json`);
    assert.deepEqual(errors, []);
    setups.push(device);
    for (const [view, { D, K }] of Object.entries(summary)) {
      const runs = (await json(`${layout}/${view}.json`)).series;
      assert.equal(runs.length, 8);
      assert(
        runs.every((r) => !r.invalid && r.ext && r.samples.length === 120),
      );
      for (const m of [D, K]) {
        assert.equal(m.gpu.n, 480);
        assert.equal(m.interval.n, 480);
      }
      const range = (id) =>
        stats(
          runs
            .filter((r) => r.version === id)
            .map((r) => stats(r.samples.map((f) => f.gpu)).median),
        );
      orbit.push({
        layout,
        view,
        name: `${format} · ${subjects[view]}`,
        D,
        K,
        dPass: range("D"),
        kPass: range("K"),
      });
    }
  }
  assert.equal(orbit.length, 12);
  const events = [],
    runs = [];
  for (const slug of ["audio", "touch"]) {
    const { meta, series, errors } = await json(`${slug}/summary.json`);
    assert.deepEqual(errors, []);
    assert.equal(meta.browser, checks.browser);
    assert.equal(meta.files.length, 9);
    assert(
      series.every(
        (s) => s.rateSample === 1 && s.contexts.every((c) => c.ready),
      ),
    );
    events.push(...series.map((s) => ({ ...s, layout: meta.layout })));
    runs.push({
      meta,
      cold: series[0].startDelay,
      warm: measures(series.slice(1)),
    });
  }
  const warm = events.filter((s) => !s.cold);
  const audio = {
    n: events.length,
    fresh: events.filter((s) => s.cold),
    all: measures(events),
    warm: measures(warm),
    byRate: Object.fromEntries(
      ["real", "slow"].map((rate) => [
        rate,
        measures(warm.filter((s) => s.rate === rate)),
      ]),
    ),
    groups: runs.flatMap(({ meta: { layout } }) =>
      ["real", "slow"].map((rate) => ({
        layout,
        rate,
        ...measures(warm.filter((s) => s.rate === rate && s.layout === layout)),
      })),
    ),
    runs,
  };
  const film = await json("film/film.json");
  assert.equal(film.chapters.length, 8);
  const chapters = film.chapters.map(({ index, at, rate }) => ({
    at: index ? at / 1000 : 0,
    title: film.selected[index][1],
    rate,
  }));
  const data = {
    build,
    inputs,
    browser: checks.browser,
    setups,
    series,
    orbit,
    audio,
    chapters,
  };
  return { data, film };
}

export function dashboard({ series, inputs, orbit, audio, chapters }) {
  const rows = orbit.map(({ name, D, K }) => [
    name,
    fr(D.fps),
    fr(K.fps),
    fr(D.gpu.median),
    fr(K.gpu.median),
    fr(K.gpu.p95),
    K.over25,
  ]);
  const {
    all,
    warm,
    byRate: { real, slow },
  } = audio;
  const tokens = [
    [
      `${fr(all.drawToPcm.median)} ms`,
      "Du rendu de la frappe au début du signal, médiane",
    ],
    [`${fr(all.drawToPcm.p95)} ms`, "Même écart au 95ᵉ centile"],
    [
      `${fr(all.seatToRelease.p95, 1)} ms`,
      "Du contact de l’étouffoir à l’ordre de relâchement, p95",
    ],
    [
      `${fr(warm.fps.median)} im/s`,
      "En lecture avec commandes et son, médiane des cycles à chaud",
    ],
  ];
  const description = `Sur ${all.n} cycles instrumentés, chaque frappe a déclenché une seule lecture du Do4 à sa hauteur d’origine. À chaud, la frappe arrive à ${fr(real.strike.median, 1)} ms en temps réel et à ${fr(slow.strike.median / 1000, 3)} s au ralenti, en médiane. Les deux premiers chargements audio ont demandé ${audio.fresh.map((s) => fr(s.startDelay, 0)).join(" et ")} ms. ${inputs} contrôles d’interaction et de rendu ont été validés sur six formats.`;
  return { rows, series, description, tokens, chapters };
}
