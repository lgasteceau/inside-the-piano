import { launch } from "../grand/browser.mjs";
import { writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
const out = new URL("../../build/convergence/", import.meta.url);
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
const html = await readFile(new URL("jouer.html", out));
const server = createServer((req, res) => {
  if (
    req.headers.host !==
      `${server.address().address}:${server.address().port}` ||
    !req.url.startsWith("/?measure")
  ) {
    res.writeHead(404);
    res.end();
    return;
  }
  res.writeHead(200, {
    "content-type": "text/html; charset=utf-8",
    "cache-control": "no-store",
  });
  res.end(html);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await launch();
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 840 } });
  const errors = [];
  p.on("console", (m) => console.log(m.text().slice(0, 200)));
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  p.on("request", (r) => {
    if (
      !r.url().startsWith(`${origin}/`) &&
      !/^(file|blob|data):/.test(r.url())
    )
      errors.push(r.url());
  });
  const wait = (ms) => p.waitForTimeout(ms);
  const state = () =>
    p.evaluate(() => {
      const { piano: a, read } = window.probe;
      return {
        view: read().view,
        active: a.active.size,
        starts: a.starts,
        held: [...a.held.values()],
        pedal: a.pedals.size,
        ready: a.buffers.size,
        rate: a.rate,
      };
    });
  const load = async (fmt) => {
    await p.click("h1");
    await p.selectOption("#codec", fmt);
    await p.waitForFunction(() => window.probe.piano.buffers.size === 4);
    await wait(250);
  };
  const open = async (hz) => {
    await p.goto(`${origin}/?measure&hz=${hz}`);
    await p.waitForSelector("#stage canvas");
    await wait(450);
  };
  await open(60);
  await load("flac");
  await p.check("#latch");
  await p.click("#pedal");
  for (const n of [21, 48, 60, 81]) await p.click(`[data-ref="${n}"]`);
  for (const id of ["d", "e", "c"]) {
    await p.click(`#${id}`);
    const s = await state();
    assert.deepEqual(s.held, [21, 48, 60, 81]);
    assert.equal(s.view, id);
    assert.equal(s.starts, 4);
    assert.equal(s.active, 4);
    assert.equal(s.pedal, 1);
    if (id === "d")
      await p.screenshot({
        path: fileURLToPath(new URL("accord.jpg", out)),
        quality: 86,
        fullPage: true,
      });
  }
  await p.uncheck("#latch");
  await wait(170);
  assert.equal((await state()).active, 4);
  await p.click("#pedal");
  await wait(210);
  assert.equal((await state()).active, 0);
  await p.evaluate(() => {
    const a = window.probe;
    for (let n = 21; n <= 108; n++)
      if (![21, 48, 60, 81].includes(n)) {
        a.play("x", n);
        a.release("x");
      }
  });
  assert.equal((await state()).starts, 4);
  await p.click("#pedal");
  await p.click('[data-ref="60"]');
  await p.keyboard.press("Escape");
  assert.equal((await state()).active, 0);
  assert.equal((await state()).pedal, 0);
  await load("m4a");
  await p.click("#pedal");
  await p.click('[data-ref="48"]');
  await p.selectOption("#codec", "");
  assert.equal((await state()).active, 0);
  assert.equal((await state()).ready, 0);
  await p.goto(new URL("jouer.html", out).href);
  await p.waitForSelector("#stage canvas");
  for (const fmt of ["flac", "m4a"]) {
    await p.selectOption("#codec", fmt);
    await p.waitForFunction(() =>
      document.querySelector("#status").textContent.startsWith("Quatre notes"),
    );
  }
  await p.screenshot({
    path: fileURLToPath(new URL("studio.jpg", out)),
    quality: 85,
    fullPage: true,
  });
  console.log("Accord, vues, forte, arrêt, 84 touches et décodages locaux OK");
  const notes = [21, 48, 60, 81],
    indices = [0, 16, 23, 35];
  const rows = [];
  for (const hz of [60, 30]) {
    await open(hz);
    assert.equal((await state()).ready, 0);
    const canvas = await p.locator("canvas").boundingBox();
    async function strike(i) {
      await p.mouse.move(
        canvas.x + canvas.width * (0.041 + (0.918 * (indices[i] + 0.5)) / 52),
        canvas.y + canvas.height * 0.56,
      );
      await p.mouse.down();
      const a = await state();
      assert.deepEqual(a.held, [notes[i]]);
      await wait(74);
      await p.mouse.up();
      await wait(103 + i * 3);
    }
    await strike(2);
    assert.equal((await state()).starts, 0);
    for (const fmt of ["flac", "m4a"]) {
      await load(fmt);
      await strike(2);
      await p.evaluate(() => {
        window.probe.piano.rows = [];
        window.probe.samples.frames = [];
      });
      for (let j = 0; j < 20; j++) await strike(j % 4);
      const group = await p.evaluate(() => ({
        frames: window.probe.samples.frames,
        rows: window.probe.piano.rows,
      }));
      const stats = (values) => {
        const sorted = values.sort((a, b) => a - b);
        return [0.5, 0.95, 1].map((q) =>
          Number(sorted[Math.ceil(sorted.length * q) - 1]?.toFixed(2)),
        );
      };
      const paired = group.rows.filter((r) => r.output && r.submitted);
      const summary = {
        hz,
        fmt,
        count: paired.length,
        frame: stats(group.frames.slice()),
        sound: stats(paired.map((r) => r.output - r.t)),
        image: stats(paired.map((r) => r.submitted - r.t)),
        gap: stats(paired.map((r) => Math.abs(r.submitted - r.output))),
        signed: stats(paired.map((r) => r.submitted - r.output)),
      };
      console.log(summary);
      rows.push({ summary, ...group });
      await writeFile(
        new URL("mesures.json", out),
        JSON.stringify(rows, null, 2),
      );
      assert.equal(group.rows.length, 20);
      assert.equal(paired.length, 20);
    }
  }
  assert.deepEqual(errors, []);
} finally {
  server.close();
  await browser.close();
}
