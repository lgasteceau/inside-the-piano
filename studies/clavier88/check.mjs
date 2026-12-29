import { launch } from "../grand/browser.mjs";
import { writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
const out = new URL("../../build/clavier88/", import.meta.url);
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
const html = await readFile(new URL("jouer.html", out));
const server = createServer(async (req, res) => {
  if (
    req.headers.host ===
      `${server.address().address}:${server.address().port}` &&
    /^\/notes\/\d{2,3}-(flac|m4a)\.js$/.test(req.url)
  ) {
    try {
      const bytes = await readFile(new URL(req.url.slice(1), out));
      res.writeHead(200, {
        "content-type": "text/javascript",
        "cache-control": "no-store",
      });
      res.end(bytes);
    } catch {
      res.writeHead(404);
      res.end();
    }
    return;
  }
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
    await p.waitForFunction(() => window.probe.piano.enabled);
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
    window.probe.play("cancel", 27);
    window.probe.stop();
  });
  await wait(200);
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
      document.querySelector("#status").textContent.startsWith("88 touches"),
    );
  }
  await p.screenshot({
    path: fileURLToPath(new URL("studio.jpg", out)),
    quality: 85,
    fullPage: true,
  });
  console.log("Accord, vues, forte, arrêt, 88 touches et décodages locaux OK");
  if (process.argv.includes("--zones")) {
    const zones = [];
    for (const fmt of ["m4a", "flac"]) {
      await open(60);
      await p.click("h1");
      const begin = performance.now();
      await p.selectOption("#codec", fmt);
      await p.waitForFunction(() => window.probe.piano.enabled);
      const activation = performance.now() - begin;
      await wait(180);
      const batch = await p.evaluate(async () => {
        const api = window.probe,
          a = api.piano;
        const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
        const deadline = performance.now() + 24000;
        const roots = [];
        for (let n = 21; n <= 108; n++) {
          const i = a.rows.length;
          api.play("grid", n);
          while (!a.rows[i]?.output || !a.rows[i]?.submitted) {
            if (
              performance.now() > deadline ||
              performance.now() - (a.rows[i]?.t ?? deadline) > 1500
            )
              throw Error(
                JSON.stringify([
                  n,
                  a.rows[i],
                  document.querySelector("#status").textContent,
                ]),
              );
            await sleep(5);
          }
          api.release("grid");
          if (n % 3 === 0) {
            const b = a.buffers.get(n);
            const left = b.getChannelData(0),
              right = b.getChannelData(1);
            let energy = 0;
            for (let j = 0; j < 12000; j++)
              energy += left[j] ** 2 + right[j] ** 2;
            // Inspect the strongest bin around the nominal fundamental, without retuning.
            const frequency = 440 * 2 ** ((n - 69) / 12);
            let best = 0,
              cents = 0;
            for (let c = -160; c <= 160; c += 2) {
              const w = (2 * Math.PI * frequency * 2 ** (c / 1200)) / 48000;
              const k = 2 * Math.cos(w);
              let x = 0,
                y = 0;
              for (let j = 2400; j < 74400; j++) {
                const next = left[j] + k * x - y;
                y = x;
                x = next;
              }
              const power = x * x + y * y - k * x * y;
              if (power > best) {
                best = power;
                cents = c;
              }
            }
            roots.push({
              n,
              ms: b.duration * 1000,
              rms: 10 * Math.log10(energy / 24000),
              cents,
            });
          }
        }
        const rows = a.rows.slice();
        api.stop();
        api.pedal("test", true);
        for (let i = 0; i < 36; i++) {
          api.play("rep", 105);
          api.release("rep");
        }
        const underLoad = a.active.size;
        api.pedal("test", false);
        api.stop();
        for (let i = 0; i < 3; i++) {
          api.play("release", 81);
          api.release("release");
        }
        await sleep(250);
        const afterRelease = a.active.size;
        api.play("treble", 108);
        api.release("treble");
        await sleep(200);
        const freeTreble = a.active.size;
        await sleep(a.buffers.get(108).duration * 1100 + 120);
        const afterNatural = a.active.size;
        api.stop();
        return {
          rows,
          roots,
          peak: a.bank.peak,
          reads: a.bank.reads,
          evictions: a.bank.evictions,
          peakVoices: a.peakVoices,
          retired: a.retired,
          underLoad,
          afterRelease,
          freeTreble,
          afterNatural,
          afterStop: a.active.size,
        };
      });
      const { rows, roots, ...counts } = batch;
      zones.push({ fmt, activation, ...batch });
      await writeFile(
        new URL("zones.json", out),
        JSON.stringify(zones, null, 2),
      );
      console.log(fmt, activation, counts, rows.length);
      for (const [i, r] of rows.entries()) {
        assert.equal(r.n, i + 21);
        assert.ok(Math.abs(r.n - r.root) <= 1 && r.root % 3 === 0);
        assert.ok(
          Math.abs(
            12 * Math.log2(r.speed) + r.root - r.n + (r.n >= 107 ? 0.62 : 0),
          ) < 1e-5,
        );
        assert.ok(r.signal && r.submitted);
      }
      assert.equal(rows.length, 88);
      assert.ok(batch.peak <= 64 * 1024 * 1024 && batch.evictions > 0);
      assert.equal(batch.underLoad, 16);
      assert.equal(
        batch.afterStop + batch.afterRelease + batch.afterNatural,
        0,
      );
      assert.equal(batch.freeTreble, 1);
    }
  } else {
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
  }
  assert.deepEqual(errors, []);
} finally {
  server.close();
  await browser.close();
}
