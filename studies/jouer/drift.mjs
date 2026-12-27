import { launch } from "../grand/browser.mjs";
import { writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const out = new URL("../../build/jouer/", import.meta.url);
const browser = await launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  await page.goto(new URL("svg.html", out).href);
  await page.evaluate(() => {
    document.body.replaceChildren();
    for (const mode of ["svg", "3d"]) {
      const frame = document.createElement("iframe");
      frame.style.cssText = "width:49%;height:840px;border:none";
      frame.src = `${mode}.html?measure`;
      document.body.append(frame);
    }
  });
  const frames = page.frames().filter((f) => f.parentFrame());
  assert.equal(frames.length, 2);
  await Promise.all(frames.map((f) => f.waitForFunction(() => window.probe)));
  const traces = await Promise.all(
    frames.map((f) =>
      f.evaluate(async () => {
        const { probe } = window;
        const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
        const start = performance.now();
        const events = [];
        for (let i = 0; i < 240; i++) {
          await sleep(Math.max(0, start + i * 250 - performance.now()));
          const down = performance.now();
          probe.play("probe", 60);
          await sleep(72);
          const up = performance.now();
          probe.release("probe");
          events.push({
            down: +(down - start).toFixed(2),
            up: +(up - start).toFixed(2),
            error: probe.samples.impact[i],
          });
        }
        await sleep(180);
        const median = (xs) =>
          xs.map((e) => e.error).sort((a, b) => a - b)[
            Math.floor(xs.length / 2)
          ];
        return {
          ...probe.read(),
          delay: probe.piano.delay,
          missed: probe.samples.missed,
          drift: +Math.abs(
            median(events.slice(-40)) - median(events.slice(0, 40)),
          ).toFixed(2),
          events,
        };
      }),
    ),
  );
  for (const { mode, drift, events, missed } of traces) {
    console.log(mode, drift, missed);
    assert(events.every((e) => Number.isFinite(e.error)));
    assert(drift < 1000 / 60);
  }
  await writeFile(
    new URL("drift.json", out),
    JSON.stringify(traces, (_k, v) =>
      typeof v === "number" ? +v.toFixed(2) : v,
    ),
  );
} finally {
  await browser.close();
}
