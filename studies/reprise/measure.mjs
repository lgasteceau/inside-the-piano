import { gzipSync } from "node:zlib";
import { launch } from "../piano-v2/browser.mjs";
import assert from "node:assert/strict";
const browser = await launch();
try {
  for (const [width, height] of [
    [1440, 900],
    [1024, 768],
    [390, 844],
  ]) {
    for (const port of [5694, 5695, 5695, 5694]) {
      const p = await browser.newPage({
        viewport: { width, height },
        deviceScaleFactor: 1,
        hasTouch: width < 1200,
      });
      await p.goto(`http://127.0.0.1:${port}/?retour=45`);
      await p.click("#zoom");
      const js = await p.evaluate(() =>
        Array.from(document.scripts, (s) => s.src),
      );
      const chunks = await Promise.all(
        js.map(async (src) => (await p.request.get(src)).body()),
      );
      const data = await p.evaluate(async () => {
        const steps = [],
          work = [];
        const rise = document.querySelector("#rise");
        let last = 0;
        for (let i = 0; i < 115; i++) {
          const t = await new Promise((r) => requestAnimationFrame(r));
          const start = performance.now();
          rise.value = String(Math.abs((i % 100) - 50) * 2);
          rise.dispatchEvent(new Event("input", { bubbles: true }));
          if (i >= 15) {
            steps.push(t - last);
            work.push(performance.now() - start);
          }
          last = t;
        }
        function stats(arr) {
          arr.sort((a, b) => a - b);
          return [arr[49], arr[94]].map((x) => Number(x.toFixed(2)));
        }
        return {
          raf: stats(steps),
          cpu: stats(work),
          fps: Math.round(100000 / steps.reduce((a, b) => a + b)),
          score: document.querySelector("#score").textContent,
        };
      });
      assert.equal(data.score, "1 frappe");
      console.log(
        width,
        port,
        Buffer.concat(chunks).length,
        gzipSync(Buffer.concat(chunks)).length,
        JSON.stringify(data),
      );
      await p.close();
    }
  }
} finally {
  await browser.close();
}
