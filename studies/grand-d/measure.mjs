import assert from "node:assert/strict";
import {
  camera,
  desktop,
  destination,
  identical,
  launch,
  mobile,
  open,
  renderer,
  save,
  settle,
  tablet,
} from "./browser.mjs";

// A render query starts after resetting Three's counters, before shadow and
// reflection passes. It ends immediately after drawing the visible scene.
// The display interval is measured separately with requestAnimationFrame.
const devices = { desktop, tablet, mobile };
const layout = process.env.GRAND_LAYOUT || "desktop";
const view = process.env.GRAND_VIEW || "ensemble";
assert(Object.hasOwn(devices, layout), "Unknown viewport");
assert(
  [
    "ensemble",
    "gb300",
    "spires",
    "fonte",
    "clavier",
    "cordes",
    "chevilles",
    "cuivre",
    "roue",
    "lyre",
    "charniere",
    "dessus",
    "profil",
  ].includes(view),
  "Unknown camera",
);
const device = devices[layout];
const dir = await destination();
const browser = await launch();
const errors = [],
  series = [],
  summary = {};
const warm = 36,
  frames = 120;
function stats(values) {
  const data = values.slice().sort((a, b) => a - b);
  const quantile = (q) => data[Math.max(0, Math.ceil(q * data.length) - 1)];
  return {
    count: data.length,
    median: quantile(0.5),
    p95: quantile(0.95),
    mean: data.reduce((a, b) => a + b, 0) / data.length,
  };
}
try {
  const page = await open(browser, device, errors, `capture&v=C&vue=${view}`);
  const gpu = await renderer(page);
  console.log(gpu.renderer);
  const scale = Math.min(1.5, device.dpr);
  assert.deepEqual(gpu.canvas, [device.width * scale, device.height * scale]);
  await save(dir, "device.json", {
    gpu,
    browser: browser.version(),
    warm,
    frames,
    layout,
    view,
    device,
  });
  let pose;
  const setView = async (v) => {
    await page.evaluate(
      ([v, view]) => window.study.select(view, true, v),
      [v, view],
    );
    await settle(page);
    await page.evaluate(() => window.study.orbit(0));
    await settle(page);
    const actual = await camera(page);
    if (pose) identical(pose, actual, "Different benchmark cameras");
    else pose = actual;
  };
  for (const v of "CD") await setView(v);
  await save(dir, "camera.json", pose);
  for (const order of ["CD", "DC", "DC", "CD"])
    for (const version of order) {
      await setView(version);
      const result = await page.evaluate(
        async ({ warm, frames }) => {
          const probe = window.study;
          const raf = () => new Promise(requestAnimationFrame);
          const gl = document.querySelector("canvas").getContext("webgl2");
          const ext = gl.getExtension("EXT_disjoint_timer_query_webgl2");
          const orbit = (i) =>
            probe.orbit(0.11 * Math.sin((i * Math.PI * 2) / 120));
          for (let i = -warm; i < 0; i++) {
            orbit(i);
            await raf();
          }
          const data = [],
            queries = [];
          const disjoint = () =>
            Boolean(ext && gl.getParameter(ext.GPU_DISJOINT_EXT));
          const initialDisjoint = disjoint();
          let start = 0,
            previous = performance.now();
          probe.before = () => {
            if (ext) {
              const q = gl.createQuery();
              queries.push(q);
              gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
            }
            start = performance.now();
          };
          probe.after = () => {
            const end = performance.now();
            if (ext) gl.endQuery(ext.TIME_ELAPSED_EXT);
            const { draws, triangles } = probe.read();
            data.push({
              draws,
              triangles,
              cpu: end - start,
              interval: end - previous,
            });
            previous = end;
          };
          for (let i = 0; i < frames; i++) {
            orbit(i);
            await raf();
          }
          delete probe.before;
          delete probe.after;
          const timerReady = () =>
            queries.every((q) =>
              gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE),
            );
          for (let i = 0; i < 90 && !timerReady(); i++) await raf();
          const invalid = initialDisjoint || disjoint() || !timerReady();
          for (const [i, q] of queries.entries()) {
            if (!invalid)
              data[i].gpu = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6;
            gl.deleteQuery(q);
          }
          return {
            samples: data,
            ext: Boolean(ext),
            invalid,
            memory: probe.read().memory,
          };
        },
        { warm, frames },
      );
      series.push({ version, order, ...result });
      await save(
        dir,
        `${series.length}-${order}-${version}.json`,
        series.at(-1),
      );
      assert.equal(
        result.samples.length,
        frames,
        "An orbit step did not draw exactly once",
      );
      assert(!result.invalid, "Disjoint timer query");
      console.log(
        version,
        order,
        stats(result.samples.map((r) => r.interval)).median,
      );
    }
  for (const v of "CD") {
    const runs = series.filter((s) => s.version === v);
    const samples = runs.flatMap((r) => r.samples);
    const property = (name) => stats(samples.map((s) => s[name]));
    const interval = property("interval");
    const row = {
      fps: 1000 / interval.mean,
      interval,
      cpu: property("cpu"),
      gpu: runs.every((r) => r.ext) ? property("gpu") : null,
      over25: samples.filter((s) => s.interval > 25).length,
      draws: property("draws"),
      triangles: property("triangles"),
      memory: runs.map((r) => r.memory),
    };
    summary[v] = row;
    console.log(
      v,
      row.fps.toFixed(2),
      row.interval.p95.toFixed(2),
      row.gpu?.median.toFixed(2),
      row.gpu?.p95.toFixed(2),
      row.triangles.median,
      row.draws.median,
    );
  }
  assert.deepEqual(errors, []);
} finally {
  await save(dir, "summary.json", { summary, errors });
  await browser.close();
}
