import assert from "node:assert/strict";
import {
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

// Exercise the real interface separately from the paired, full-canvas benchmark.
// Sample timestamps after draw submission, without a screenshot in the loop.
const dir = await destination();
const browser = await launch(),
  errors = [],
  results = {};
const n = Number(process.env.PIANO_TRIPS || 4);
try {
  for (const layout of (
    process.env.PIANO_LAYOUT || "desktop,tablet,mobile"
  ).split(",")) {
    const device = devices[layout];
    const page = await pageFor(browser, device, errors);
    await navigate(page, "parcours=geste");
    const first = await camera(page);
    const result = { device, renderer: await renderer(page), series: [] };
    results[layout] = result;
    const frames = [];
    for (let i = 0; i < 2 * n; i++) {
      const to = i % 2 ? "observer" : "comprendre";
      const data = await page.evaluate(
        (to) =>
          new Promise((resolve, reject) => {
            const v = window.pianoVisit;
            const frames = [];
            const timeout = setTimeout(
              () => reject(Error("Transition did not finish")),
              4000,
            );
            const start = performance.now();
            v.api.rendered = (now) => {
              const { moving, surface, mode } = v.api.read();
              if (mode !== to) return;
              frames.push({ dt: now - start, surface });
              if (!moving && surface === (to === "observer" ? 0 : 1)) {
                clearTimeout(timeout);
                v.api.rendered = undefined;
                resolve(frames);
              }
            };
            const buttons = document.querySelectorAll("nav button");
            buttons[to === "observer" ? 0 : 2].click();
          }),
        to,
      );
      await settle(page);
      if (to === "observer")
        identical(first, await camera(page), "Camera restored");
      const gaps = data.slice(1).map(({ dt }, j) => dt - data[j].dt);
      const duration = data.at(-1).dt;
      const series = {
        to,
        repeat: i >> 1,
        firstFrame: data[0].dt,
        duration,
        gaps: stats(gaps),
        late: gaps.filter((d) => d > 25).length,
      };
      assert(
        data.length >= 2 && duration > 900,
        `${layout} ${to} · ${duration} ms (${data.length} frames)`,
      );
      assert(
        data.every(
          (d, i) =>
            !i ||
            (d.surface - data[i - 1].surface) * (to === "observer" ? -1 : 1) >=
              0,
        ),
      );
      result.series.push(series);
      frames.push(data);
      console.log(
        layout,
        to,
        i >> 1,
        ...[
          series.firstFrame,
          duration,
          series.gaps.median,
          series.gaps.p95,
          series.gaps.max,
          series.late,
        ].map((n) => n.toFixed(1)),
      );
    }
    await save(dir, `${layout}.json`, frames);
    const count = () => page.evaluate(() => window.pianoVisit.api.read().frame);
    const before = await count();
    await page.waitForTimeout(1000);
    result.idle = (await count()) - before;
    assert.equal(result.idle, 0);
    await page.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await save(dir, "report.json", {
    browser: browser.version(),
    errors,
    results,
  });
  await browser.close();
}
