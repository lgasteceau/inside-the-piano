import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const b = await chromium.launch({
  channel: "chrome",
  args: process.platform === "darwin" ? ["--use-angle=metal"] : [],
});
try {
  for (const [width, height] of [
    [1440, 900],
    [1024, 768],
    [390, 844],
  ]) {
    const p = await b.newPage({
      viewport: { width, height },
      hasTouch: width !== 1440,
    });
    await p.goto(
      "http://127.0.0.1:5692/?inspect&mode=comprendre&parcours=registres",
    );
    await p.waitForSelector("canvas[data-metrics]");
    const data = await p.evaluate(async () => {
      const metrics = () =>
        JSON.parse(document.querySelector("canvas").dataset.metrics);
      const next = () => new Promise(requestAnimationFrame);
      const gl = document.querySelector("canvas").getContext("webgl2"),
        ext = gl.getExtension("WEBGL_debug_renderer_info");
      const result = {
        width: innerWidth,
        gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "unavailable",
      };
      const v = document.querySelector(".accent");
      v.click();
      const limit = performance.now() + 7000;
      while (performance.now() < limit && metrics().time < 0.3) await next();
      const start = metrics(),
        t0 = performance.now();
      while (performance.now() < limit && metrics().time < 3.3) await next();
      result.fps =
        ((metrics().frames - start.frames) * 1000) / (performance.now() - t0);
      v.click();
      await next();
      await next();
      document.querySelectorAll(".mode")[1].click();
      await new Promise((r) => setTimeout(r, 450));
      const slider = document.querySelector("input"),
        set = Object.getOwnPropertyDescriptor(
          HTMLInputElement.prototype,
          "value",
        ).set;
      const t = performance.now(),
        frame = metrics().frames;
      for (let i = 0; i < 90; i++) {
        set.call(slider, String(i + 1));
        slider.dispatchEvent(new Event("input", { bubbles: true }));
        await next();
      }
      await next();
      result.orbit = {
        ms: performance.now() - t,
        frames: metrics().frames - frame,
      };
      await new Promise((r) => setTimeout(r, 200));
      const stopped = metrics().frames;
      await new Promise((r) => setTimeout(r, 1500));
      result.extra = metrics().frames - stopped;
      return result;
    });
    console.log(JSON.stringify(data));
    assert.equal(data.extra, 0);
    assert.ok(data.orbit.frames <= 92 && data.orbit.frames > 0 && data.fps > 0);
    await p.close();
  }
} finally {
  await b.close();
}
