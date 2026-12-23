import assert from "node:assert/strict";
import * as key from "../grand-key/browser.mjs";
import {
  calibrate,
  camera,
  destination,
  devices,
  identical,
  launch,
  navigate,
  pageFor,
  renderer,
  save,
  settle,
  stats,
} from "./browser.mjs";

const dir = await destination();
const layout = process.env.PIANO_LAYOUT || "desktop";
assert(Object.hasOwn(devices, layout));
const device = devices[layout];
const shots = (
  process.env.PIANO_VIEWS || "ensemble,clavier,cordes,action,ghost,escape"
).split(",");
const browser = await launch();
const errors = [],
  summary = {};
const frames = Number(process.env.PIANO_FRAMES || 120),
  warm = Number(process.env.PIANO_WARM || 32);
const orders = (process.env.PIANO_ORDERS || "DKV,VKD,VKD,DKV").split(",");
try {
  const candidate = await pageFor(browser, device, errors);
  const witness = await key.pageFor(browser, device, errors);
  await key.navigate(witness, "capture&vue=ensemble&v=K");
  await navigate(candidate, "capture&temoin=ensemble");
  const page = candidate;
  const gpu = await renderer(page);
  assert.deepEqual(gpu, await renderer(witness), "Same browser and GPU");
  assert.deepEqual(gpu.canvas, [
    device.width * Math.min(1.5, device.dpr),
    device.height * Math.min(1.5, device.dpr),
  ]);
  await save(dir, "device.json", {
    gpu,
    browser: browser.version(),
    layout,
    device,
    frames,
    warm,
    orders,
  });
  console.log(layout, gpu.renderer);
  for (const view of shots) {
    const series = [];
    const d = await key.switchTo(witness, view, "K");
    const subjects = ["ensemble", "clavier", "cordes"].includes(view)
      ? "DKV"
      : "KV";
    identical(d, await calibrate(candidate, view, 0), `Calibration ${view}`);
    for (const order of orders)
      for (const version of order) {
        if (!subjects.includes(version)) continue;
        const isV = version === "V";
        const page = isV ? candidate : witness;
        await page.bringToFront();
        const pose = isV
          ? await calibrate(page, view, 0)
          : await key.switchTo(page, view, version);
        identical(d, pose, `Camera ${version} ${view}`);
        const result = await page.evaluate(
          async ({ frames, warm }) => {
            const a = window.pianoVisit?.api ?? window.keyStudy,
              gl = document.querySelector("canvas").getContext("webgl2");
            const raf = () => new Promise(requestAnimationFrame);
            const ext = gl.getExtension("EXT_disjoint_timer_query_webgl2");
            const orbit = (i) =>
              a.orbit(0.11 * Math.sin((i * Math.PI * 2) / frames));
            for (let i = -warm; i < 0; i++) {
              orbit(i);
              await raf();
            }
            const data = [],
              queries = [];
            const disjoint = () =>
              !!ext && Boolean(gl.getParameter(ext.GPU_DISJOINT_EXT));
            const initial = disjoint();
            let start = 0,
              last = performance.now();
            a.before = () => {
              if (ext) {
                const q = gl.createQuery();
                queries.push(q);
                gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
              }
              start = performance.now();
            };
            a.after = (draws, triangles) => {
              const end = performance.now();
              if (ext) gl.endQuery(ext.TIME_ELAPSED_EXT);
              data.push({
                draws,
                triangles,
                cpu: end - start,
                interval: end - last,
              });
              last = end;
            };
            for (let i = 0; i < frames; i++) {
              orbit(i);
              await raf();
            }
            delete a.before;
            delete a.after;
            const ready = () =>
              queries.every((q) =>
                gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE),
              );
            for (let i = 0; i < 90 && !ready(); i++) await raf();
            const invalid = initial || disjoint() || !ready();
            for (const [i, q] of queries.entries()) {
              if (!invalid)
                data[i].gpu = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6;
              gl.deleteQuery(q);
            }
            a.orbit(0);
            return {
              samples: data,
              ext: Boolean(ext),
              invalid,
              memory: a.read().memory,
            };
          },
          { frames, warm },
        );
        assert.equal(
          result.samples.length,
          frames,
          "One redraw per orbit sample",
        );
        assert.equal(result.invalid, false, "Disjoint timer");
        series.push({ version, order, ...result });
        const current = isV ? { settle, camera } : key;
        await current.settle(page);
        identical(d, await current.camera(page), `Orbit return ${version}`);
      }
    const rows = {};
    for (const version of subjects) {
      const runs = series.filter((s) => s.version === version);
      const data = runs.flatMap((r) => r.samples);
      const info = (key) => stats(data.map((r) => r[key]));
      const interval = info("interval");
      const row = {
        fps: 1000 / interval.mean,
        interval,
        cpu: info("cpu"),
        gpu: runs.every((r) => r.ext) ? info("gpu") : null,
        over25: data.filter((r) => r.interval > 25).length,
        draws: info("draws"),
        triangles: info("triangles"),
        memory: runs.map((r) => r.memory),
      };
      rows[version] = row;
      console.log(
        view,
        version,
        ...[
          row.fps,
          row.interval.p95,
          row.cpu.median,
          row.gpu?.median,
          row.gpu?.p95,
          row.over25,
          row.draws.median,
          row.triangles.median,
        ].map((n) => n?.toFixed(2)),
      );
    }
    await save(dir, `${view}.json`, { view, pose: d, series });
    summary[view] = rows;
  }
  assert.deepEqual(errors, []);
} finally {
  await save(dir, "summary.json", { layout, summary, errors });
  await browser.close();
}
