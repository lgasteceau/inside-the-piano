import assert from "node:assert/strict";
import {
  calibrate,
  destination,
  devices,
  home,
  identical,
  launch,
  navigate,
  pageFor,
  renderer,
  save,
  settle,
} from "./browser.mjs";

// A motion difference alone counts the motion we want, e.g. a specular
// highlight sliding along the rim. Subtract a higher resolution sequence
// at the same angles first. This reports a proxy for temporal sampling error,
// not a perception score. All framebuffer reads are outside the FPS runs.
const previous = `http://127.0.0.1:${Number(process.env.WITNESS_PORT || 5660)}/`;
const phase = Number(process.env.PIANO_PHASE || 0);
assert(Number.isFinite(phase) && phase >= 0 && phase <= 1);
// Optionally move only the mechanism through a phase interval. This is
// a sequence of equally spaced phase samples, not the physical clock.
const end = Number(process.env.PIANO_TO_PHASE ?? phase);
assert(Number.isFinite(end) && end >= phase && end <= 1);
const dir = await destination();
const browser = await launch();
const errors = [],
  series = [];
const frames = Number(process.env.PIANO_FRAMES || 32);
const angle = end === phase ? 0.235 / 60 : 0;
const shots = (
  process.env.PIANO_SHOTS || "ensemble action escape strike mute"
).split(" ");
const scale = Number(process.env.PIANO_FACTOR || 2);
const windowSize = process.env.PIANO_QUICK
  ? { width: 960, height: 600, dpr: 1 }
  : devices.desktop;
assert(frames >= 4 && frames <= 72);
assert([2, 3].includes(scale));
try {
  const pages = {
    A: await pageFor(browser, windowSize, errors, {}, previous),
    B: await pageFor(browser, windowSize, errors),
  };
  for (const [v, page] of Object.entries(pages))
    await navigate(
      page,
      "capture&temoin=ensemble",
      false,
      v === "A" ? previous : home,
    );
  const context = await renderer(pages.A);
  assert.deepEqual(context, await renderer(pages.B));
  await save(dir, "device.json", {
    context,
    phase,
    end,
    windowSize,
    angle,
    frames,
    scale,
    previous,
    home,
  });
  for (const name of shots) {
    let poses;
    for (const v of ["A", "B"]) {
      const page = pages[v];
      await page.bringToFront();
      await page.setViewportSize({
        width: windowSize.width,
        height: windowSize.height,
      });
      await calibrate(page, name, phase);
      assert.equal(
        await page.evaluate(() => window.pianoVisit.api.read().phase),
        phase,
      );
      const evaluate = async (factor) =>
        page.evaluate(
          async ({ factor, angle, frames, width, height, phase, end }) => {
            const gl = document.querySelector("canvas").getContext("webgl2");
            const probe = window.pianoVisit.api;
            const W = width * factor,
              H = height * factor;
            if (gl.drawingBufferWidth !== W || gl.drawingBufferHeight !== H)
              throw Error("Resolution mismatch");
            const pixels = new Uint8Array(W * H * 4);
            const n = width * height;
            if (factor === 1) window.samples = [];
            const previous = new Int16Array(n);
            let active = 0,
              energy = 0,
              raw = 0,
              hot = 0,
              spatial = 0,
              detail = 0;
            const rows = [],
              poses = [],
              hist = new Uint32Array(512);
            const background = 239;
            const luma = (i) =>
              ((54 * pixels[i] +
                183 * pixels[i + 1] +
                19 * pixels[i + 2] +
                128) >>
                8) +
              Math.round(((255 - pixels[i + 3]) * background) / 255);
            for (let j = 0; j < frames; j++) {
              const theta = (j - (frames - 1) / 2) * angle;
              const target = phase + ((end - phase) * j) / (frames - 1);
              if (end !== phase) await window.pianoVisit.go(target);
              await new Promise((resolve) => {
                probe.after = () => {
                  gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
                  delete probe.after;
                  resolve();
                };
                probe.orbit(theta);
              });
              const s = probe.read();
              if (Math.abs(s.phase - target) > 1e-8)
                throw Error("Phase mismatch");

              poses.push([
                s.target,
                s.position,
                s.orientation,
                s.projection,
                s.phase,
                s.gap,
                s.lifter,
                s.seconds,
              ]);
              if (factor === 1) {
                const native = new Uint8ClampedArray(n);
                for (let p = 0; p < n; p++) native[p] = luma(p * 4);
                window.samples.push(native);
                continue;
              }
              const now = window.samples[j],
                before = window.samples[j - 1];
              let e = 0,
                m = 0,
                k = 0,
                h = 0;
              for (let y = 0; y < height; y++)
                for (let x = 0; x < width; x++) {
                  const p = y * width + x;
                  let sum = 0;
                  for (let v = 0; v < factor; v++) {
                    const start = ((y * factor + v) * W + x * factor) * 4;
                    for (let u = 0; u < factor; u++) sum += luma(start + u * 4);
                  }
                  const sample = Math.round(sum / (factor * factor));
                  const diff = now[p] - sample;
                  spatial += diff * diff;
                  if (x > 0) detail += Math.abs(now[p] - now[p - 1]);
                  if (j) {
                    const residual = diff - previous[p],
                      delta = now[p] - before[p];
                    const magnitude = Math.abs(residual);
                    hist[Math.min(511, magnitude)]++;
                    e += residual * residual;
                    m += delta * delta;
                    if (magnitude >= 12) h++;
                    if (
                      Math.abs(delta) > 1 ||
                      Math.abs(diff) > 1 ||
                      previous[p] !== 0
                    )
                      k++;
                  }
                  previous[p] = diff;
                }
              if (j) {
                energy += e;
                raw += m;
                active += k;
                hot += h;
                rows.push({
                  j,
                  theta,
                  rms: Math.sqrt(e / n),
                  pct12: (100 * h) / n,
                });
              }
            }
            if (factor === 1) return { poses };
            delete window.samples;
            const count = (frames - 1) * n;
            const quantile = (q) => {
              let m = 0;
              for (let i = 0; i < 512; i++) {
                m += hist[i];
                if (m >= q * count) return i;
              }
            };
            return {
              poses,
              metrics: {
                rms: Math.sqrt(energy / count),
                p95: quantile(0.95),
                p99: quantile(0.99),
                pct12: (100 * hot) / count,
                active: (100 * active) / count,
                spatial: Math.sqrt(spatial / (frames * n)),
                horizontalContrast: detail / (frames * n),
                motion: Math.sqrt(raw / count),
              },
              rows,
            };
          },
          { factor, frames, angle, phase, end, ...windowSize },
        );
      const low = await evaluate(1);
      if (poses)
        identical(
          poses,
          low.poses,
          "Witness / candidate projections, phase and motion",
        );
      poses = low.poses;
      await page.setViewportSize({
        width: windowSize.width * scale,
        height: windowSize.height * scale,
      });
      await settle(page);
      const ref = await evaluate(scale);
      identical(poses, ref.poses, "Projection changed with supersampling");
      const metrics = ref.metrics;
      series.push({ name, v, metrics });
      await save(dir, `${name}-${v}.json`, ref);
      console.log(
        name,
        v,
        ...["rms", "pct12", "p99", "spatial", "horizontalContrast"].map((k) =>
          metrics[k].toFixed(3),
        ),
      );
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await save(dir, "summary.json", { phase, end, series, errors });
  await browser.close();
}
