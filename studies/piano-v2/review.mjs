import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { destination, stats } from "./browser.mjs";

const {
  PIANO_RUNS_DIR: runs,
  KEY_REFERENCE: key,
  ART_REFERENCE: art,
  PIANO_DIST: demo,
  PIANO_MOVIE: movie,
} = process.env;
assert(runs && key && art && demo, "Four private input directories required");
const dir = await destination();
const read = async (...path) =>
  JSON.parse(await readFile(join(...path), "utf8"));
const put = (name, data) =>
  writeFile(join(dir, name), data, { flag: "wx", mode: 0o600 });
const root = fileURLToPath(new URL("review/", import.meta.url));
const labels = { desktop: "PC", tablet: "Tablette", mobile: "Mobile" };
const views = {
  ensemble: "Ensemble",
  clavier: "Clavier",
  cordes: "Cadre et cordes",
  action: "Mécanique",
  ghost: "En place",
  escape: "Échappement",
  coupe: "Coupe",
};
const format = (v, n = 1) =>
  Number.isFinite(v) ? v.toFixed(n).replace(".", ",") : "—";
const time = (v) => `${format(v, 1)} ms`;
const tl = "http://127.0.0.1:5469/";
const web = (url) => `/${new URL(url).search}`;
const href = (a, b, id) => `${tl}?a=${a}&b=${b}&vue=${id}&part=50`;
async function copy(name, from, sha256, size) {
  const bytes = await readFile(from);
  if (sha256)
    assert.equal(
      createHash("sha256").update(bytes).digest("hex"),
      sha256,
      name,
    );
  if (size)
    assert.deepEqual(
      [bytes.readUInt32BE(16), bytes.readUInt32BE(20)],
      size,
      name,
    );
  await put(name, bytes);
  return name;
}
const proofs = await read(runs, "final-pairs", "captures.json");
const ui = await read(runs, "final-screens", "report.json");
const reference = await read(art, "catalog.json");
const hybrid = reference.versions.find((v) => v.id === "hybride");
assert.deepEqual([...ui.errors, ...proofs.errors], []);
assert.equal(proofs.series.length, 19);
assert.equal(Object.keys(ui.report).length, 45);
const pairs = [];
for (const item of proofs.series) {
  const {
    id,
    view,
    label,
    reference: [a, b],
    after: stop,
    travel,
    gap,
    lifter,
    pose,
    phase,
  } = item;
  const whole = id.startsWith("photo");
  const png = (type, location, shot) =>
    copy(
      `${type}-${id}.png`,
      join(location, shot.path),
      shot.sha256,
      [1440, 900],
    );
  assert.equal(phase, b.phase);
  const D = a.version === "D" ? await png("D", key, a) : null;
  const K = await png("K", key, b),
    V = await png("V", join(runs, "final-pairs"), item);
  const shot = whole ? id : `${id}b`;
  const timelineD = whole
    ? href("photod", "pianov20", id)
    : href("grandkey", "pianov20", shot);
  const timelineK = href("grandkey", "pianov20", shot);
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
  const phaseName =
    ui.phases.find((row) => row[2] === phase)?.[0] ?? "etouffement";
  const link = `/?phase=${phaseName}${plan}`;
  pairs.push({
    id,
    label,
    stop,
    travel,
    gap,
    lifter,
    zoom: pose.zoom,
    fragment: !whole,
    K,
    D,
    V,
    link,
    timelineK,
    timelineD,
    calibrated: web(item.url),
  });
}
const screens = {};
for (const [id, item] of Object.entries(ui.report)) {
  const {
    title,
    layout,
    device: { width, height },
    da,
    sha256,
    url,
    path,
  } = item;
  const resolution = `${width} × ${height}`;
  const target = await copy(
    `screen-${id}.png`,
    join(runs, "final-screens", path),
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
  const phase = /^m[1-8]$/.test(id);
  if (phase) {
    assert(item.copy.includes(title));
    screen.text = item.copy.slice(item.copy.indexOf(title) + title.length);
  }
  if (da) {
    const shot = hybrid.captures.find((c) => c.view === da);
    assert.equal(shot.path, `vues/hybride/${da}.png`);
    assert(shot.framing.includes(resolution));
    const src = reference.sources.find((s) => s.id === shot.source);
    screen.da = await copy(`art-${id}.png`, join(art, shot.path), src.sha256, [
      width,
      height,
    ]);
  }
  screens[id] = screen;
}
assert.equal(Object.values(screens).filter((s) => s.da).length, 16);
assert.equal(pairs.filter((p) => p.D).length, 6);

const bench = [],
  travel = [],
  audio = [];
const routes = await read(runs, "final-transitions", "report.json");
assert.deepEqual(routes.errors, []);
for (const [layout, platform] of Object.entries(labels)) {
  const trial = await read(runs, `bench-${layout}`, "summary.json");
  const sound = await read(runs, `sync-${layout}`, "summary.json");
  assert.deepEqual([...trial.errors, ...sound.errors], []);
  const device = routes.results[layout];
  assert.equal(device.idle, 0);
  const rows = device.series;
  travel.push([
    platform,
    rows.length,
    time(stats(rows.map((s) => s.duration)).median),
    time(rows[0].gaps.max),
    time(
      Math.max(
        ...rows.filter((r) => r.to === "observer").map((r) => r.gaps.p95),
      ),
    ),
    device.idle,
  ]);
  for (const [view, { D, K, V }] of Object.entries(trial.summary)) {
    assert.equal(K.interval.n, V.interval.n);
    bench.push([
      `${platform} · ${views[view]}`,
      ...[D, K, V].map((t) => format(t?.gpu?.median, 2)),
      time(V.gpu?.p95),
      format(V.fps),
      V.interval.n,
    ]);
  }
  for (const [id, group] of Object.entries(sound.groups)) {
    const [view, rate] = id.split("-");
    const laps = sound.series.filter(
      (s) => !s.cold && s.view === view && s.rate === rate,
    );
    const d = group.drawToPcm;
    assert.equal(laps.length, d.n);
    audio.push([
      `${platform} · ${views[view]} · ${rate === "real" ? "Réel" : "Ralenti"}`,
      d.n,
      time(d.median),
      time(d.p95),
      time(Math.max(...laps.map((s) => Math.abs(s.drawToPcm)))),
      `${format(group.fps.median)} i/s`,
    ]);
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
const data = {
  pairs,
  screens,
  phases: ui.phases,
  runs: { bench, travel, audio },
  environment,
  movie: Boolean(movie),
};
await put("fonts.css", css);
await put("data.js", `window.pianoReport=${JSON.stringify(data)};\n`);
for (const name of ["review.css", "review.js", "index.html"])
  await copy(name, join(root, name));
console.log(
  "Gallery",
  pairs.length,
  "pairs",
  Object.keys(screens).length,
  "views",
  bench.length,
  "benchmarks",
  audio.length,
  "audio groups",
);
