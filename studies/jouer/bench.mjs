import { launch } from "../grand/browser.mjs";
import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
const browser = await launch();
const results = [];
const only = process.argv[2];
try {
  for (const mobile of [false, true]) {
    const viewport = mobile
      ? { width: 390, height: 844 }
      : { width: 1440, height: 900 };
    const page = await browser.newPage({
      viewport,
      isMobile: mobile,
      hasTouch: mobile,
      deviceScaleFactor: 1,
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    for (const delay of [12, 0, 24]) {
      for (const mode of delay === 0 ? ["3d", "svg"] : ["svg", "3d"]) {
        if (only && only !== [viewport.width, mode, delay].join("-")) continue;
        const url = new URL(
          `../../build/jouer/${mode}.html?measure&delay=${delay}`,
          import.meta.url,
        );
        await page.goto(url.href);
        const data = await page.evaluate(async () => {
          const { probe } = window;
          const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
          const gl = document.createElement("canvas").getContext("webgl2");
          const gpu = gl?.getExtension("WEBGL_debug_renderer_info");
          const driver = gpu
            ? gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL)
            : "unknown";
          gl?.getExtension("WEBGL_lose_context")?.loseContext();
          const input = document.querySelector('[data-midi="60"]');
          input.focus();
          async function run(n) {
            const start = performance.now();
            for (let i = 0; i < n; i++) {
              await sleep(Math.max(0, start + i * 120 - performance.now()));
              const code = `Key${"ADGJ"[i % 4]}`;
              const emit = (type) =>
                input.dispatchEvent(
                  new KeyboardEvent(type, {
                    bubbles: true,
                    code,
                    key: code.slice(-1).toLowerCase(),
                  }),
                );
              emit("keydown");
              await sleep(68);
              emit("keyup");
            }
            await sleep(180);
          }
          await run(42);
          const s = probe.samples;
          for (const x of Object.values(s)) if (Array.isArray(x)) x.length = 0;
          s.missed = 0;
          const strikes = probe.piano.strikes;
          await run(250);
          const percentile = (a, p) =>
            [...a].sort((a, b) => a - b)[Math.ceil(a.length * p) - 1];
          const drift = Math.abs(
            percentile(s.impact.slice(-83), 0.5) -
              percentile(s.impact.slice(0, 83), 0.5),
          );
          const metrics = Object.fromEntries(
            Object.entries(s).map(([k, v]) => [
              k,
              Array.isArray(v) ? +percentile(v, 0.95).toFixed(2) : v,
            ]),
          );
          return {
            ...probe.read(),
            driver,
            metrics,
            drift: +drift.toFixed(2),
            impacts: s.impact.length,
            attacks: probe.piano.strikes - strikes,
          };
        });
        assert.equal(data.mode, mode);
        assert.equal(data.attacks, 250);
        assert.equal(data.impacts, 250);
        assert.deepEqual(errors, []);
        results.push({ viewport, delay, ...data });
        console.log(mobile, mode, delay, data.metrics);
        await writeFile(
          new URL(
            "../../build/jouer/" +
              (only ? `repeat-${only}` : "results") +
              ".json",
            import.meta.url,
          ),
          JSON.stringify({ browser: browser.version(), results }, null, 2),
        );
      }
    }
    await page.close();
  }
} finally {
  await browser.close();
}
