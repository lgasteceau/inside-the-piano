import { launch } from "../grand/browser.mjs";
import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
const browser = await launch();
try {
  const results = [];
  const p = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    hasTouch: true,
    deviceScaleFactor: 1,
  });
  p.setDefaultTimeout(75000);
  await p.goto(
    new URL("../../build/jouer-d/e-3d.html?measure", import.meta.url).href,
  );
  await p.waitForSelector("#stage canvas");
  for (const width of [1440, 390]) {
    await p.setViewportSize({ width, height: width === 1440 ? 900 : 844 });
    const data = await p.evaluate(async () => {
      const frame = () => new Promise((r) => requestAnimationFrame(r));
      const canvas = document.querySelector("#stage canvas");
      const key = (key, shiftKey = false) =>
        canvas.dispatchEvent(
          new KeyboardEvent("keydown", {
            key,
            shiftKey,
            bubbles: true,
            cancelable: true,
          }),
        );
      await frame();
      await frame();
      key("Home");
      const eye = window.probe.read().eye;
      key("ArrowLeft", true);
      const shifted = window.probe.read().eye;
      key("Home");
      const intervals = [];
      let previous = await frame();
      for (let i = 0; i < 200; i++) {
        key("ArrowRight");
        const time = await frame();
        if (i >= 20) intervals.push(time - previous);
        previous = time;
      }
      key("Home");
      const reset = window.probe.read().eye;
      const sorted = intervals.sort((a, b) => a - b);
      return {
        eye,
        shifted,
        reset,
        p95: +sorted[170].toFixed(2),
        median: +sorted[89].toFixed(2),
        max: +sorted.at(-1).toFixed(2),
      };
    });
    assert.notDeepEqual(data.eye, data.shifted);
    assert(Math.hypot(...data.eye.map((v, i) => v - data.reset[i])) < 0.001);
    results.push({ width, ...data });
    console.log(width, data.median, data.p95, data.max);
  }
  await writeFile(
    new URL("../../build/jouer-d/orbite.json", import.meta.url),
    JSON.stringify(results, null, 2),
  );
} finally {
  await browser.close();
}
