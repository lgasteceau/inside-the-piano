import release from "./release.json" with { type: "json" };
import assert from "node:assert/strict";
import { launch } from "../grand-key/browser.mjs";

export { launch };

export {
  destination,
  devices,
  identical,
  renderer,
  save,
  stats,
} from "../grand-key/browser.mjs";
export const home = `http://127.0.0.1:${Number(process.env.PIANO_PORT || release.port)}/`;
export async function pageFor(
  browser,
  device,
  errors,
  extra = {},
  origin = home,
) {
  const { width, height, dpr = 1, touch = false } = device;
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: dpr,
    hasTouch: touch,
    isMobile: touch,
    locale: "fr-FR",
    ...extra,
  });
  page.setDefaultTimeout(15500);
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => {
    if (
      m.type() === "error" ||
      /Shader Error|GL_INVALID|feedback loop/i.test(m.text())
    )
      errors.push(m.text().slice(0, 600));
  });
  page.on("request", (r) => {
    if (
      ![origin, "data:", "blob:"].some((prefix) => r.url().startsWith(prefix))
    )
      errors.push(`External request ${r.url()}`);
  });
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`);
  });
  return page;
}
export async function settle(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    const deadline = performance.now() + 12000;
    let last = -1,
      stable = 0;
    while (performance.now() < deadline) {
      await new Promise(requestAnimationFrame);
      const v = window.pianoVisit;
      if (v?.clock.state === "loading") {
        stable = 0;
        continue;
      }
      if (v?.nav.fallback) return;
      const frame = v?.api.read?.();
      stable =
        frame?.frame === last && last > 0 && !frame.moving ? stable + 1 : 0;
      if (stable >= 5) return;
      last = frame?.frame;
    }
    throw Error("No stable 3D frame");
  });
}
export async function navigate(
  page,
  url = "",
  fallback = false,
  origin = home,
) {
  await page.goto(`${origin}?inspect&${url}`);
  await page.waitForFunction(() => document.querySelector("[data-ready=true]"));
  const actual = await page.evaluate(() => window.pianoVisit.nav.fallback);
  assert.equal(actual, fallback, "WebGL fallback");
  await settle(page);
}
export async function camera(page) {
  return page.evaluate(() => {
    const { position, orientation, zoom, target, projection, buffer, bounds } =
      window.pianoVisit.api.read();
    return { position, orientation, zoom, target, projection, buffer, bounds };
  });
}

export async function calibrate(page, view, phase, orbit = 0) {
  await page.evaluate(
    async ({ view, phase }) => {
      const v = window.pianoVisit;
      v.calibrate(view);
      await v.go(phase);
    },
    { view, phase },
  );
  await page.waitForFunction(
    (view) =>
      window.pianoVisit.path === view &&
      window.pianoVisit.api.read().phase === window.pianoVisit.clock.p,
    view,
  );
  await settle(page);
  await page.evaluate((delta) => window.pianoVisit.api.orbit(delta), orbit);
  await settle(page);
  return camera(page);
}

// Measure the same orbit for the session comparison and the studio views.
// An optional anchor sets the origin of the sweep without changing its extent.
export async function orbitRun(page, frames, warm, anchor, sweep = "orbit") {
  const result = await page.evaluate(
    async ({ frames, warm, anchor, sweep }) => {
      const a = window.pianoVisit?.api ?? window.keyStudy,
        gl = document.querySelector(".stage canvas").getContext("webgl2");
      const raf = () => new Promise(requestAnimationFrame);
      const ext = gl.getExtension("EXT_disjoint_timer_query_webgl2");
      // The gesture option sweeps all eight mechanical stops in order
      // at a fixed camera, including the exact contact even between samples.
      const orbit = (i) => {
        if (sweep === "gesture") {
          const t = ((i + frames) % frames) / frames;
          return window.pianoVisit.go(
            i === Math.round(0.44 * frames) ? 0.44 : t,
          );
        }
        a.orbit(0.11 * Math.sin((i * Math.PI * 2) / frames), anchor);
      };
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
      // Ninety uncapped callbacks can elapse in 10 ms. Keep the same
      // 1.5 s allowance as at 60 Hz and wait only *after* the timed frames.
      const deadline = performance.now() + 1500;
      for (let i = 0; i < 90 && !ready(); i++) await raf();
      while (!ready() && performance.now() < deadline)
        await new Promise((resolve) => setTimeout(resolve, 8));
      const lost = initial || disjoint();
      const invalid = lost || !ready();
      for (const [i, q] of queries.entries()) {
        if (!invalid)
          data[i].gpu = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6;
        gl.deleteQuery(q);
      }
      orbit(0);
      return {
        samples: data,
        ext: Boolean(ext),
        lost,
        invalid,
        memory: a.read().memory,
      };
    },
    { frames, warm, anchor, sweep },
  );
  assert.equal(result.samples.length, frames, "One redraw per orbit sample");
  assert.equal(
    result.invalid,
    false,
    result.lost ? "Disjoint timer" : "GPU timer still pending",
  );
  return result;
}

export async function launchBench(burst) {
  return burst
    ? (await import("@playwright/test")).chromium.launch({
        channel: "chrome",
        headless: true,
        args: [
          ...(process.platform === "darwin" ? ["--use-angle=metal"] : []),
          "--disable-frame-rate-limit",
          "--disable-gpu-vsync",
        ],
      })
    : launch();
}
