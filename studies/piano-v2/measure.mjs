import assert from "node:assert/strict";

const previous = `http://127.0.0.1:${Number(process.env.WITNESS_PORT || 5685)}/`;

import {
  calibrate,
  camera,
  destination,
  devices,
  identical,
  launchBench,
  navigate,
  orbitRun,
  pageFor,
  renderer,
  save,
  settle,
  stats,
} from "./browser.mjs";

// Context comparisons keep each version’s intended framing and controls.
// Only calibrated full-frame runs require cross-version camera equality.
const pedal = process.env.PIANO_ROUTE === "pedale";
const route = pedal || process.env.PIANO_ROUTE === "1";
const phase = pedal ? 0 : route ? 0.65 : Number(process.env.PIANO_PHASE || 0);
assert(Number.isFinite(phase) && phase >= 0 && phase <= 1);
const dir = await destination();
const layout = process.env.PIANO_LAYOUT || "desktop";
assert(Object.hasOwn(devices, layout));
const device = devices[layout];
const shots = pedal
  ? ["feutre", "piano"]
  : route
    ? ["cordes", "table"]
    : (
        process.env.PIANO_VIEWS || "ensemble,clavier,cordes,action,ghost,escape"
      ).split(",");
// Throughput is a separate stress run. The ordinary pass retains
// the display clock and reports the visible frame intervals.
const burst = process.env.PIANO_BURST === "1";
const browser = await launchBench(burst);
const errors = [],
  summary = {};
const frames = Number(process.env.PIANO_FRAMES || 120),
  warm = Number(process.env.PIANO_WARM || 32);
const orders = (process.env.PIANO_ORDERS || "AB,BA,BA,AB").split(",");
try {
  const candidate = await pageFor(browser, device, errors);
  const witness = await pageFor(browser, device, errors, {}, previous);
  await navigate(witness, "capture&temoin=ensemble", false, previous);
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
    phase,
    burst,
    versions: { A: witness.url(), B: candidate.url() },
  });
  console.log(layout, gpu.renderer);
  for (const view of shots) {
    const series = [];
    const setup = async (page, origin) => {
      if (!route) return calibrate(page, view, phase);
      await navigate(
        page,
        pedal
          ? "mode=comprendre&parcours=pedale" +
              (view === "piano" ? "&plan=piano" : "")
          : `mode=comprendre&parcours=apres&etape=${view}&phase=tenue&plan=detail`,
        false,
        origin,
      );
      return camera(page);
    };
    const d = { A: await setup(witness, previous), B: await setup(candidate) };
    const subjects = "AB";
    if (!route) identical(d.A, d.B, `Calibration ${view}`);
    for (const order of orders)
      for (const version of order) {
        if (!subjects.includes(version)) continue;
        const page = version === "B" ? candidate : witness;
        await page.bringToFront();
        const pose = route
          ? await camera(page)
          : await calibrate(page, view, phase);
        assert.equal(
          await page.evaluate(() => window.pianoVisit.api.read().phase),
          phase,
        );
        identical(d[version], pose, `Camera ${version} ${view}`);
        const result = await orbitRun(page, frames, warm);
        series.push({ version, order, ...result });
        await settle(page);
        identical(d[version], await camera(page), `Orbit return ${version}`);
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
    await save(dir, `${view}.json`, {
      view,
      phase,
      burst,
      pose: route ? d : d.A,
      series,
    });
    summary[view] = rows;
  }
  assert.deepEqual(errors, []);
} finally {
  await save(dir, "summary.json", { layout, phase, burst, summary, errors });
  await browser.close();
}
