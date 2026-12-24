import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { destination, identical, stats } from "./browser.mjs";
import { licences, points, subjects } from "./documents.mjs";
import { compositions } from "./landmarks.mjs";

const {
  PIANO_RUNS_DIR: runs,
  V21_RUNS: witness,
  PIANO_PHOTOS: references,
  PIANO_DIST: demo,
  PIANO_MOVIE: movie,
  PIANO_ROTATION: rotation,
  PIANO_PREFIX: prefix = "final",
  PIANO_DRAFT: draft,
} = process.env;
assert(
  runs && witness && references && demo,
  "Missing a private input directory",
);
const root = fileURLToPath(new URL("review/", import.meta.url));
const study = resolve(root, "../../..");
const dir = await destination();
for (const path of [dir, runs, witness, references]) {
  assert(
    resolve(path) !== study && !resolve(path).startsWith(study + sep),
    "Store photographic material and proofs outside git",
  );
}
const read = async (...path) =>
  JSON.parse(await readFile(join(...path), "utf8"));
const put = (name, data) =>
  writeFile(join(dir, name), data, { flag: "wx", mode: 0o600 });
const labels = { desktop: "PC", tablet: "Tablette", mobile: "Mobile" };
const views = {
  ensemble: "Ensemble",
  clavier: "Clavier",
  cordes: "Cadre et cordes",
  action: "Mécanique",
  ghost: "En place",
  escape: "Échappement",
  strike: "Marteau",
  mute: "Étouffoir",
  coupe: "Coupe",
};
const format = (v, n = 1) =>
  Number.isFinite(v) ? v.toFixed(n).replace(".", ",") : "—";
const time = (v) => `${format(v, 1)} ms`;
const web = (url) => `/${new URL(url).search}`;
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
async function copy(name, from, sha256, size) {
  assert.match(name, /^[a-zA-Z0-9._-]+$/);
  const bytes = await readFile(from);
  if (sha256) assert.equal(hash(bytes), sha256, name);
  if (size)
    assert.deepEqual(
      [bytes.readUInt32BE(16), bytes.readUInt32BE(20)],
      size,
      name,
    );
  await put(name, bytes);
  return name;
}
const current = (id) => join(runs, `${prefix}-${id}`);
const proofs = await read(current("pairs"), "captures.json");
const saved = await read(witness, "final-pairs", "captures.json");
const ui = await read(current("screens"), "report.json");
const prior = await read(witness, "final-screens", "report.json");
const frames = await read(current("angles"), "angles.json");
const original = await read(witness, "final-angles", "angles.json");
for (const r of [proofs, saved, ui, prior, frames, original])
  assert.deepEqual(r.errors, []);
assert.equal(proofs.series.length, 19);
assert.equal(Object.keys(ui.report).length, 45);
assert.deepEqual(prior.phases, ui.phases);
assert.equal(frames.data.length, compositions.length);
assert.equal(original.data.length, frames.data.length);
assert.deepEqual(original.gpu, frames.gpu);
const sets = [];
const timelinePair = (shot) =>
  `http://127.0.0.1:5469/?a=pianov21&b=pianov211&vue=${shot}&part=50`;
function compareMacro(n) {
  const key = `v211p${String(n).padStart(2, "0")}`;
  return `http://127.0.0.1:5469/?a=pianov211&b=pianov211&vue=${key}a&vueB=${key}b&mode=duo`;
}
let studyFrame = 0;
for (const [id, subject] of Object.entries(subjects)) {
  const meta = await read(references, `${id}.json`);
  assert.equal(meta.name, id);
  assert.equal(
    meta.source,
    `https://commons.wikimedia.org/wiki/File:${meta.title}`,
  );
  const [licence, terms] = licences[meta.licence];
  const credit =
    id === "berlin"
      ? "© Jorge Royan / http://www.royan.com.ar / CC BY-SA 3.0"
      : terms
        ? `© ${meta.author} · ${licence}`
        : `${meta.author} · ${licence}`;
  const title = decodeURIComponent(meta.title).replaceAll("_", " ");
  const photo = await copy(
    `ref-${id}.jpg`,
    join(references, `${id}.jpg`),
    meta.sha256,
  );
  const levels = [];
  for (const n of compositions.filter((n) => n.photo === id)) {
    const a = original.data.find((s) => s.id === n.id),
      b = frames.data.find((s) => s.id === n.id);
    identical(a.pose, b.pose, n.id);
    for (const entry of [a, b]) {
      assert.equal(entry.query, n.query);
      assert.deepEqual(entry.deltas, n.deltas);
      assert.deepEqual(entry.crop, n.crop);
      assert.equal(entry.w, n.w);
      assert.equal(entry.pose.buffer[0], 1600);
    }
    const image = async (code, folder, proof) =>
      copy(
        `${code}-${n.id}.png`,
        join(folder, `${n.id}.png`),
        proof.sha256,
        [1600, 1200],
      );
    const A = await image("A", join(witness, "final-angles"), a);
    const B = await image("B", current("angles"), b);
    assert(n.deltas.length);
    levels.push({
      ...n,
      A,
      B,
      timeline: compareMacro(++studyFrame),
      linkA: a.url,
      linkB: web(b.url),
      label: subject.labels[levels.length],
    });
  }
  assert.equal(levels.length, 3);
  sets.push({
    id,
    ...subject,
    credit,
    title,
    photo,
    licence,
    terms,
    source: meta.source,
    levels,
  });
}
const contactProof = await read(current("contacts"), "report.json");
assert.deepEqual(contactProof.errors, []);
assert.equal(contactProof.pairs.length, 5);
const instants = [];
for (const { id, title, ms, elapsed, pose, A, B } of contactProof.pairs) {
  identical(contactProof.pairs[0].pose, pose, "instant");
  assert.equal(A.gap, B.gap);
  assert.equal(A.travel, B.travel);
  assert.equal(A.lifter, B.lifter);
  assert.equal(A.phase, B.phase);
  assert.equal(A.seconds, B.seconds);
  assert.equal(Math.round(elapsed), ms);
  for (const image of [A, B])
    await copy(
      image.path,
      join(current("contacts"), image.path),
      image.sha256,
      [1440, 900],
    );
  instants.push({ id, title, ms, A, B: { ...B, url: web(B.url) } });
}
// The approved captures were recorded on a temporary test server. Keep
// their original query and serve it on the current witness origin.
const witnessOrigin = `http://127.0.0.1:${Number(process.env.WITNESS_PORT || 5660)}/`;
const pairs = [];
for (const {
  id,
  view,
  label,
  reference,
  after: stop,
  travel,
  gap,
  lifter,
  pose,
  phase,
  path,
  sha256,
  url,
  identicalPixels,
} of proofs.series) {
  const entry = saved.series.find((s) => s.id === id);
  identical(entry.pose, pose, id);
  assert.equal(entry.phase, phase);
  assert.equal(entry.gap, gap);
  assert.equal(entry.lifter, lifter);
  assert.equal(entry.travel, travel);
  assert.equal(entry.sha256, reference.sha256);
  assert.equal(new URL(entry.url).search, new URL(url).search);
  const A = await copy(
    `A-${id}.png`,
    join(witness, "final-pairs", entry.path),
    entry.sha256,
    [1440, 900],
  );
  const B = await copy(
    `B-${id}.png`,
    join(current("pairs"), path),
    sha256,
    [1440, 900],
  );
  const shot = id.startsWith("photo") ? id : `${id}b`;
  const timeline = timelinePair(shot);
  const focus =
    view === "action"
      ? ""
      : view === "ghost"
        ? "&plan=ghost"
        : `&plan=detail&detail=${view}`;
  const plan =
    view === "ensemble"
      ? ""
      : view === "clavier"
        ? "&piece=keys&macro=1"
        : view === "cordes"
          ? "&piece=strings&macro=1"
          : view === "lane"
            ? "&piece=pins&macro=1"
            : `&mode=comprendre${focus}`;
  const at = ui.phases.find((row) => row[2] === phase)?.[0] ?? String(phase);
  pairs.push({
    id,
    label,
    stop,
    travel,
    gap,
    lifter,
    reference: {
      ...reference,
      url: witnessOrigin + new URL(entry.url).search,
    },
    zoom: pose.zoom,
    A,
    B,
    link: `/?phase=${at}${plan}`,
    timeline,
    calibrated: web(url),
    identicalPixels,
  });
}
const screens = {};
for (const [id, item] of Object.entries(ui.report)) {
  const {
    title,
    layout,
    device: { width, height },
    sha256,
    url,
    path,
  } = item;
  const resolution = `${width} × ${height}`;
  const target = await copy(
    `screen-${id}.png`,
    join(current("screens"), path),
    sha256,
    [width, height],
  );
  const screen = {
    title,
    resolution,
    phone: layout === "mobile",
    layout: labels[layout],
    path: target,
    gap: item.gap,
    link: web(url),
  };
  if (/^m[1-8]$/.test(id)) {
    assert(item.copy.includes(title));
    screen.text = item.copy.slice(item.copy.indexOf(title) + title.length);
  }
  const past = prior.report[id];
  assert.deepEqual(item.device, past.device);
  assert.equal(item.phase, past.phase);
  screen.before = await copy(
    `before-${id}.png`,
    join(witness, "final-screens", past.path),
    past.sha256,
    [width, height],
  );
  screens[id] = screen;
}

const bench = [],
  repeat = [],
  burst = [],
  travel = [],
  audio = [],
  sampling = [],
  config = [];
if (!draft) {
  function rotationRows(rows, trial, platform) {
    for (const [view, { A, B }] of Object.entries(trial.summary)) {
      assert.equal(A.interval.n, B.interval.n);
      rows.push([
        `${platform} · ${views[view]}`,
        format(A.gpu?.median, 2),
        format(B.gpu?.median, 2),
        time(B.gpu?.p95),
        format(A.fps),
        format(B.fps),
        `${A.over25} / ${B.over25}`,
        B.interval.n,
      ]);
    }
  }
  const repeated = await read(runs, "bench-repeat", "summary.json");
  const order = await read(runs, "bench-repeat", "device.json");
  assert.deepEqual(order.orders, ["BA", "AB", "AB", "BA"]);
  assert.equal(order.frames, 120);
  assert.equal(order.warm, 36);
  assert.equal(order.browser, proofs.browser);
  assert.equal(order.gpu.renderer, proofs.gpu.renderer);
  assert.equal(repeated.phase, 0);
  assert.equal(repeated.burst, false);
  assert.deepEqual(repeated.errors, []);
  rotationRows(repeat, repeated, "PC");
  const routes = await read(current("transitions"), "report.json");
  const previous = await read(runs, "witness-transitions", "report.json");
  assert.deepEqual(previous.errors, []);
  assert.equal(previous.browser, routes.browser);
  const moves = await read(current("config"), "report.json");
  const shimmer = await read(current("shimmer"), "summary.json");
  for (const nameGroup of ["bench-burst", "bench-extra", "bench-trip"]) {
    const stress = await read(runs, nameGroup, "summary.json");
    assert.equal(stress.phase, nameGroup === "bench-trip" ? 0.34 : 0);
    assert.equal(stress.burst, true);
    assert.deepEqual(stress.errors, []);
    for (const [name, { A, B }] of Object.entries(stress.summary)) {
      assert.equal(A.interval.n, B.interval.n);
      burst.push([
        views[name] +
          (nameGroup === "bench-trip"
            ? " · déclenchement"
            : nameGroup === "bench-extra" && name === "ensemble"
              ? " · répétition"
              : ""),
        format(A.gpu?.median, 2),
        format(B.gpu?.median, 2),
        format(A.gpu?.p95, 2),
        format(B.gpu?.p95, 2),
        format(A.fps),
        format(B.fps),
        `${A.draws.median} / ${B.draws.median}`,
        A.interval.n,
      ]);
    }
  }
  assert.deepEqual([...routes.errors, ...moves.errors, ...shimmer.errors], []);
  for (const [suffix, phase, end, title] of [
    ["", 0, 0, "repos"],
    ["-trip", 0.34, 0.34, "échappement"],
    ["-hit", 0.44, 0.44, "frappe"],
    ["-return", 0.79, 0.79, "retour partiel"],
    ["-sweep", 0.292, 0.442, "geste · vue fixe"],
  ]) {
    const part = suffix
      ? await read(current(`shimmer${suffix}`), "summary.json")
      : shimmer;
    assert.deepEqual(part.errors, []);
    assert.equal(part.phase, phase);
    assert.equal(part.end, end);
    for (const { name, v, metrics: A } of part.series) {
      if (v !== "A") continue;
      const B = part.series.find(
        (row) => row.v === "B" && row.name === name,
      ).metrics;
      sampling.push([
        `${views[name]} · ${title}`,
        format(A.rms, 3),
        format(B.rms, 3),
        ...[A, B].map((m) => `${format(m.pct12, 3)} %`),
        A.p99,
        B.p99,
        `${format(A.horizontalContrast, 2)} / ${format(B.horizontalContrast, 2)}`,
        `${format(A.spatial, 2)} / ${format(B.spatial, 2)}`,
      ]);
    }
  }
  for (const [layout, platform] of Object.entries(labels)) {
    const trial = await read(runs, `bench-${layout}`, "summary.json");
    const sound = await read(runs, `sync-${layout}`, "summary.json");
    const reference = await read(
      runs,
      `witness-sync-${layout}`,
      "summary.json",
    );
    assert.deepEqual(reference.errors, []);
    assert.equal(trial.burst, false);
    assert.deepEqual(reference.meta.device, sound.meta.device);
    assert.deepEqual(reference.meta.config, sound.meta.config);
    assert.equal(reference.meta.browser, sound.meta.browser);
    assert.equal(reference.meta.gpu.renderer, sound.meta.gpu.renderer);
    assert(
      reference.series.every((s) => Math.round(s.seatPhase * 1e5) === 86077),
    );
    assert(sound.series.every((s) => Math.round(s.seatPhase * 1e5) === 86077));
    assert.deepEqual([...trial.errors, ...sound.errors], []);
    const device = routes.results[layout];
    assert.equal(device.idle, 0);
    const rows = device.series;
    const past = previous.results[layout];
    assert.deepEqual(past.device, device.device);
    assert.equal(past.renderer.renderer, device.renderer.renderer);
    assert.deepEqual(
      past.series.map((s) => s.to),
      rows.map((s) => s.to),
    );
    assert.equal(past.idle, 0);
    const duration = (r) => time(stats(r.map((s) => s.duration)).median);
    const late = (r) => r.reduce((n, s) => n + s.late, 0);
    travel.push([
      platform,
      rows.length,
      duration(past.series),
      duration(rows),
      time(past.series[0].gaps.max),
      time(rows[0].gaps.max),
      `${late(past.series)} / ${late(rows)}`,
      `${past.idle} / ${device.idle}`,
    ]);
    const { paths, notes } = moves.results[layout];
    assert.equal(paths.length, 6);
    assert.equal(notes.length, 6);
    for (const axis of ["opening", "spread"]) {
      const lines = paths.filter((s) => s.axis === axis);
      config.push([
        `${platform} · ${axis === "opening" ? "Couvercle" : "Éclaté"}`,
        lines.length,
        time(Math.max(...lines.map((r) => r.dt.p95))),
        time(Math.max(...lines.map((r) => r.dt.max))),
        lines.reduce((n, r) => n + r.late, 0),
        lines.reduce((n, r) => n + r.dt.n, 0),
      ]);
    }
    rotationRows(bench, trial, platform);
    for (const [id, group] of Object.entries(sound.groups)) {
      const [view, rate] = id.split("-");
      const laps = sound.series.filter(
        (s) => !s.cold && s.view === view && s.rate === rate,
      );
      const baseline = reference.groups[id],
        d = group.drawToPcm;
      assert.equal(d.n, baseline.drawToPcm.n);
      assert.equal(laps.length, d.n);
      audio.push([
        `${platform} · ${views[view]} · ${rate === "real" ? "Réel" : "Ralenti"}`,
        d.n,
        time(baseline.drawToPcm.median),
        time(d.median),
        time(d.p95),
        time(Math.max(...laps.map((s) => Math.abs(s.drawToPcm)))),
        `${format(baseline.fps.median)} / ${format(group.fps.median)}`,
      ]);
    }
  }
}
const environment = `Chrome ${proofs.browser} · ${proofs.gpu.renderer}. Profils isolés. PC 1 440 × 900. Tablette 1 024 × 768 et mobile 390 × 844 simulés sur le même GPU, densité du rendu limitée à 1,5. Le 95ᵉ percentile, noté p95, indique le délai respecté par 95 % des observations.`;
const files = await readdir(join(demo, "assets"));
const css = ["sans", "source-serif-4", "mono"]
  .map((stem, i) => {
    const file = files.find(
      (f) =>
        f.startsWith(`${stem}-`) &&
        !f.includes("-italic-") &&
        f.endsWith(".woff2"),
    );
    assert(file, stem);
    return `@font-face{font-family:${["Geist", "Source", "Mono"][i]};font-weight:100 900;font-display:swap;src:url("/assets/${file}")}`;
  })
  .join("\n");
if (movie) await copy("geste.webm", movie);
if (rotation) {
  const motion = await read(dirname(rotation), "report.json");
  assert.deepEqual(motion.errors, []);
  assert(motion.trace.length >= 15);
  await copy("rotation.webm", rotation);
}
const data = {
  sets,
  instants,
  points,
  pairs,
  screens,
  phases: ui.phases,
  runs: { bench, repeat, burst, travel, audio, sampling, config },
  environment,
  rotation: Boolean(rotation),
  movie: Boolean(movie),
  movieDelay: movie
    ? (await read(dirname(movie), "report.json")).delayMs || 0
    : 0,
};
await put("fonts.css", css);
await put("data.js", `window.pianoReport=${JSON.stringify(data)};\n`);
for (const name of ["review.css", "review.js", "index.html"])
  await copy(name, join(root, name));
console.log(
  "Gallery",
  sets.length,
  "trios × 3",
  pairs.length,
  "pairs",
  Object.keys(screens).length,
  "screens",
  bench.length,
  "benchmarks",
  audio.length,
  "audio groups",
);
