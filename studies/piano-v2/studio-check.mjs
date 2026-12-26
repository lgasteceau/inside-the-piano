// Headless, entirely in memory unless explicitly rebuilding the nine WebPs.
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";
import {
  camera,
  identical,
  launchBench,
  pageFor as open,
  orbitRun,
  renderer,
  settle,
  stats,
  navigate as visit,
} from "./browser.mjs";

import {
  difference,
  exerciseLab,
  motionAt,
  pixels,
  switchTo,
} from "./surface-check.mjs";

// The archived planche must still be checked against its own build
// after release.json has advanced to the next study.
const home = `http://127.0.0.1:${Number(process.env.PIANO_PORT || 5704)}/`;
const pageFor = (b, size, errors, extra, origin = home) =>
  open(b, size, errors, extra, origin);
const navigate = (page, q, fallback = false, origin = home) =>
  visit(page, q, fallback, origin);
const witness = "http://127.0.0.1:5702/";
const exportBoard = process.argv.includes("--board");
const errors = [],
  browser = await launchBench(process.env.PIANO_BURST === "1");

const views = {
  ouvert: "cadre=-.156,.722,.21,.646,.263,.96",
  ferme: "configuration=ferme&cadre=.015,.503,.115,-.69,.154,.79",
  clavier: "piece=keys&macro=1&cadre=0,.811,.642,.613,.331,1.58",
};
const still = { reducedMotion: "reduce" };
const size = { width: 1024, height: 768 };
async function parity() {
  const old = await pageFor(browser, size, errors, still, witness);
  const page = await pageFor(browser, size, errors, still);
  for (const [view, q] of Object.entries(views)) {
    const a = await Promise.all(
      [
        [old, witness],
        [page, home],
      ].map(async ([p, origin]) => {
        await navigate(p, `capture&${q}`, false, origin);
        await p.addStyleTag({
          content: ".heading { visibility: hidden !important }",
        });
        return camera(p);
      }),
    );
    identical(a[0], a[1], view);
    const reference = await pixels(old);
    const initial = await pixels(page);
    const images = {};
    for (const look of "ABC") {
      await switchTo(page, look);
      identical(a[0], await camera(page), view + look);
      images[look] = await pixels(page);
    }
    await switchTo(page, "A");
    const baseline = difference(reference, images.A);
    const restored = difference(images.A, await pixels(page));
    const lights = difference(images.A, images.B);
    const finishes = difference(images.B, images.C);
    console.log(view, { baseline, restored, lights, finishes });
    assert.ok(
      lights.pixels > 1000 && finishes.pixels > 1000,
      "two distinct variations",
    );
    assert.equal(baseline.peak, 0, "original A");
    assert.equal(restored.peak, 0, "A after C");
    assert.equal(difference(initial, images.C).peak, 0, "C on first paint");
    // A cached program can retain the previous finish even if the camera,
    // the UI and the current uniform value are correct. Start from B as
    // well as C and compare each transition to a fresh direct entry.
    for (const look of "BCA") {
      await navigate(page, `capture&rendu=${look}&${q}`);
      await page.addStyleTag({
        content: ".heading { visibility: hidden !important }",
      });
      const direct = difference(images[look], await pixels(page));
      assert.equal(direct.peak, 0, `${view} direct ${look} vs switch`);
      for (const next of "BAC") {
        await switchTo(page, next);
        const delta = difference(images[next], await pixels(page));
        assert.equal(delta.peak, 0, `${view} from ${look} to ${next}`);
      }
    }
    for (const [look, image] of Object.entries(images)) {
      const url = new URL(
        `../../docs/piano-v2/studio-v281/${view}-${look}.webp`,
        import.meta.url,
      );
      const webp = await sharp(image, { raw: { ...size, channels: 3 } })
        .resize(800, 600)
        .webp({ quality: 89, effort: 5 })
        .toBuffer();
      if (exportBoard) await writeFile(url, webp);
      else if (process.argv.includes("--verify-board"))
        assert.ok(
          webp.equals(await readFile(url)),
          `Board changed at ${view} ${look}`,
        );
    }
  }
  await old.close();
  await page.close();
}

async function measure() {
  const page = await pageFor(browser, { width: 1440, height: 900 }, errors);
  const frames = 90,
    warm = 24;
  const orders = ["ABC", "CBA", "BCA", "ACB", "CAB", "BAC"];
  if (process.argv.includes("--reverse")) orders.reverse();
  const read = () => page.evaluate(() => window.pianoVisit.api.read());
  for (const [view, q] of Object.entries(views)) {
    await navigate(page, `rendu=A&${q}`);
    const pose = await camera(page);
    const anchor = (await read()).frameData;
    console.log(view, await renderer(page), pose.buffer, anchor);
    const data = { A: [], B: [], C: [] };
    const toggle = await page.evaluate(async () => {
      const v = window.pianoVisit,
        results = [];
      for (const id of "BCABCA") {
        const f = v.api.read().frame;
        const t = performance.now();
        v.rendering.setState(id, true);
        while (v.api.read().frame === f)
          await new Promise(requestAnimationFrame);
        const { draws, triangles } = v.api.read();
        results.push([id, Math.round(performance.now() - t), draws, triangles]);
        for (let i = 0; i < 5; i++) await new Promise(requestAnimationFrame);
      }
      return results;
    });
    console.log(
      "switch (ms to first submission, calls, triangles)",
      JSON.stringify(toggle),
    );
    const memory = (await read()).memory;
    for (const order of orders)
      for (const id of order) {
        await switchTo(page, id);
        identical(pose, await camera(page), view + id);
        const run = await orbitRun(page, frames, warm, anchor);
        assert.ok(run.ext, "GPU timer required");
        assert.deepEqual(run.memory, memory);
        data[id].push(...run.samples.slice(1));
        await settle(page);
        identical(pose, await camera(page), `Orbit return ${id}`);
      }
    console.log("stable memory", memory);
    for (const [id, series] of Object.entries(data)) {
      await switchTo(page, id);
      const before = await read();
      await page.waitForTimeout(1000);
      assert.equal((await read()).frame, before.frame, "no idle frames");
      const metric = (key) => stats(series.map((x) => x[key]));
      const interval = metric("interval"),
        gpu = metric("gpu");
      console.log(
        id,
        series.length,
        "fps, i95, cpu50, gpu50, gpu95, >25, draws, tris",
        [
          1000 / interval.mean,
          interval.p95,
          metric("cpu").median,
          gpu.median,
          gpu.p95,
          series.filter((s) => s.interval > 25).length,
          metric("draws").median,
          metric("triangles").median,
        ]
          .map((v) => +v.toFixed(2))
          .join(" "),
      );
    }
  }
  await page.close();
}
async function motion() {
  const width = 960,
    height = 720;
  const page = await pageFor(browser, { width, height }, errors, still);
  for (const [name, q] of Object.entries(views)) {
    await page.setViewportSize({ width, height });
    await navigate(page, `capture&${q}`);
    const anchor = await page.evaluate(
      () => window.pianoVisit.api.read().frameData,
    );
    for (const id of "ABC") {
      await switchTo(page, id);
      await motionAt(page, anchor, width, height, name, id);
    }
  }
  await page.close();
}
try {
  if (process.argv.includes("--controls"))
    await exerciseLab(browser, errors, home, views, ["B", "C", "A"], "C");
  else if (process.argv.includes("--motion")) await motion();
  else if (process.argv.includes("--measure")) await measure();
  else await parity();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
