import { launch } from "../../grand/browser.mjs";
import { readFile, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const file = (name) => new URL(name, import.meta.url);
const meter = await readFile(file("../../clavier88/meter.js"), "utf8");
const browser = await launch();
const url = "http://127.0.0.1:5753/";
const errors = [],
  report = { chrome: browser.version(), rounds: [] };
async function setup(width, height) {
  const page = await browser.newPage({
    viewport: { width, height },
    hasTouch: width < 500,
    isMobile: width < 500,
  });
  page.setDefaultTimeout(10000);
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  await page.addInitScript((code) => {
    window.sources = [];
    const Native = AudioContext;
    window.AudioContext = class extends Native {
      async resume() {
        await super.resume();
        const url = URL.createObjectURL(
          new Blob([code], { type: "text/javascript" }),
        );
        await this.audioWorklet.addModule(url);
        URL.revokeObjectURL(url);
      }
    };
    const original = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (when, offset) {
      const row = { when, offset, ended: false };
      sources.push(row);
      const probe = new AudioWorkletNode(this.context, "meter", {
        outputChannelCount: [2],
      });
      const sink = this.context.createGain();
      sink.gain.value = 0;
      this.connect(probe).connect(sink).connect(this.context.destination);
      probe.port.onmessage = (e) => (row.signal = e.data);
      this.addEventListener("ended", () => {
        row.ended = true;
        probe.port.postMessage("stop");
        probe.disconnect();
        sink.disconnect();
      });
      original.call(this, when, offset);
    };
  }, meter);
  await page.goto(url + "#measure");
  await page.waitForSelector("#stage canvas");
  return page;
}
const ms = (x) => Math.round(x * 1000) / 1000;
const spread = (a) => ms((Math.max(...a) - Math.min(...a)) * 1000);
const click = (p, id) => p.click("#" + id);
const wait = (p, t) =>
  p.waitForFunction((t) => +document.querySelector("#seek").value >= t, t);
async function quiet(p) {
  await p.waitForTimeout(300);
  assert(
    await p.evaluate(
      () => labProbe.live() === 0 && sources.every((x) => x.ended),
    ),
  );
}
try {
  const p = await setup(1366, 880);
  const requests = [];
  p.on("request", (r) => requests.push(r.url()));
  for (const speed of ["1", "1", "0.75", "0.5"]) {
    await p.selectOption("#rate", speed);
    const index = await p.evaluate(() => sources.length);
    await click(p, "run");
    await wait(p, 1100);
    await click(p, "run");
    await quiet(p);
    const result = await p.evaluate(
      (i) => ({
        voices: sources.slice(i),
        frames: labProbe.trace.frames,
        load: labProbe.trace.loads.at(-1),
        hz: labProbe.engine.ctx.sampleRate,
      }),
      index,
    );
    const { voices, frames, load } = result;
    assert.equal(voices.length, 4);
    assert(voices.every((v) => Number.isFinite(v.signal)));
    assert.equal(spread(voices.map((v) => v.when)), 0);
    assert.equal(load.reads, index === 0 ? 4 : 0);
    const deltas = voices.map((v, i) => {
      const f = frames.find(
        (f) =>
          f.now >= v.when * 1000 - 1 &&
          f.now < v.when * 1000 + 100 &&
          f.hits.includes([55, 60, 65, 70][i]),
      );
      return f ? ms(f.now - v.signal * 1000) : null;
    });
    report.rounds.push({
      speed,
      hz: result.hz,
      load,
      scheduledMs: spread(voices.map((v) => v.when)),
      signalMs: spread(voices.map((v) => v.signal)),
      contactMinusSignalMs: deltas,
    });
    console.log(report.rounds.at(-1));
    if (speed === "1")
      await p.screenshot({ path: file("desktop.jpg").pathname });
    await p.fill("#seek", "0");
  }
  assert.equal(requests.length, 4);
  await p.fill("#seek", "0");
  await p.selectOption("#rate", "1");
  await click(p, "run");
  await wait(p, 1250);
  await click(p, "run");
  await quiet(p);
  const frozen = await p.inputValue("#seek");
  await click(p, "e");
  await p.waitForTimeout(450);
  assert.equal(await p.inputValue("#seek"), frozen);
  const idx = await p.evaluate(() => sources.length);
  await click(p, "run");
  await wait(p, 1620);
  assert(
    await p.evaluate(
      (i) =>
        sources.slice(i, i + 4).every((v) => v.offset > 0.7) &&
        sources.length >= i + 4,
      idx,
    ),
  );
  await p.selectOption("#rate", "0.75");
  await wait(p, 2050);
  await click(p, "pass");
  await p.selectOption("#first", "2");
  await p.selectOption("#last", "2");
  await p.selectOption("#rate", "1", { force: true });
  const before = await p.evaluate(() => labProbe.trace.starts.length);
  await click(p, "repeat");
  await p.waitForFunction(() =>
    labProbe.trace.starts.some((s) => s.turn === 2 && s.at === 2000),
  );
  await p.waitForTimeout(320);
  await click(p, "halt");
  await quiet(p);
  const loop = await p.evaluate((i) => labProbe.trace.starts.slice(i), before);
  for (let turn = 0; turn < 3; turn++) {
    const rows = loop.filter((s) => s.turn === turn && s.at === 2000);
    assert.equal(rows.length, 2);
    assert.equal(rows[0].when, rows[1].when);
    assert.equal(loop.filter((s) => s.turn === turn && s.offset > 0).length, 6);
  }
  report.loop = loop
    .filter((s) => s.n === 60 && s.at === 2000)
    .map((s) => ms(s.when));
  assert.equal(await p.getAttribute("#pedal", "aria-pressed"), "false");
  assert.equal(await p.locator("#board [aria-pressed=true]").count(), 0);
  await click(p, "library");
  await p.selectOption("#case", "1");
  await p.selectOption("#rate", "1");
  const baseline = await p.evaluate(() => sources.length);
  await click(p, "pass");
  await click(p, "repeat");
  await p.waitForFunction(
    (i) => sources.slice(i).filter((v) => v.signal).length >= 108,
    baseline,
    { timeout: 45000 },
  );
  await click(p, "halt");
  await quiet(p);
  const impact = await p.evaluate(
    (i) =>
      sources.slice(i, i + 108).map((v) => {
        const f = labProbe.trace.frames.find(
          (f) =>
            f.now >= v.when * 1000 - 1 &&
            f.now < v.when * 1000 + 100 &&
            f.hits.includes(60),
        );
        return f ? f.now - v.signal * 1000 : null;
      }),
    baseline,
  );
  const abs = impact
    .filter((t) => t !== null)
    .map(Math.abs)
    .sort((a, b) => a - b);
  report.repetitions = {
    total: impact.length,
    matched: abs.length,
    p95: ms(abs[Math.ceil(abs.length * 0.95) - 1]),
    max: ms(abs.at(-1)),
  };
  console.log(report.repetitions);
  report.fallback = await p.evaluate(() => labProbe.trace.fallback);
  await p.close();
  const m = await setup(390, 844);
  await m.route("**/60.m4a", (r) => r.fulfill({ status: 404 }));
  await click(m, "run");
  await m.waitForFunction(
    () => document.querySelector("#run").textContent === "Réessayer",
  );
  assert.equal(await m.evaluate(() => sources.length), 0);
  await m.unroute("**/60.m4a");
  await click(m, "run");
  await wait(m, 950);
  await click(m, "run");
  await quiet(m);
  await m.screenshot({ path: file("mobile.jpg").pathname });
  assert.equal(
    await m.evaluate(() => document.documentElement.scrollWidth),
    390,
  );
  await m.selectOption("#case", "1");
  await click(m, "run");
  await wait(m, 5550);
  await m.waitForFunction(
    () => document.querySelector("#state").textContent === "Fin",
  );
  await quiet(m);
  assert.equal(
    await m.evaluate(
      () =>
        labProbe.trace.starts.filter((s) => s.n === 60 && s.at % 2000 === 250)
          .length,
    ),
    3,
  );
  assert.equal(await m.evaluate(() => sources.length), 22);
  await m.selectOption("#case", "3");
  await m.route("**/*.m4a", async (r) => {
    await new Promise((done) => setTimeout(done, 500));
    await r.continue();
  });
  await click(m, "run");
  await click(m, "halt");
  await m.waitForTimeout(750);
  await quiet(m);
  assert.equal(await m.evaluate(() => sources.length), 22);
  assert.deepEqual(errors, []);
  await writeFile(
    file("measurements.json"),
    JSON.stringify(report, null, 2) + "\n",
  );
  console.log(report.loop, "OK");
} finally {
  await browser.close();
}
