import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { launch } from "../grand/browser.mjs";
import { preview } from "./serve.mjs";

const reference = process.argv.includes("--reference");
const folder = new URL("../../build/revue2141/", import.meta.url);
await mkdir(folder, { recursive: true });
const meter = await readFile(
  new URL("../clavier88/meter.js", import.meta.url),
  "utf8",
);
const { server, origin, manifest } = await preview(0, reference);

// Do not retain an exited frame or any of its resources in the parent.
function instrument(meter) {
  if (window === top) {
    window.run = {
      created: 0,
      closed: 0,
      active: 0,
      starts: [],
      signals: [],
      deadlines: [],
      lost: 0,
      decoded: 0,
    };
    window.refs = [];
    window.watch = (kind, value) =>
      window.refs.push({ kind, ref: new WeakRef(value) });
    document.addEventListener(
      "click",
      (event) => {
        if (event.target.closest(".mast nav button")?.textContent === "Jouer") {
          window.run.entered = performance.now();
          window.run.ready = 0;
        }
      },
      true,
    );
    return;
  }
  const run = parent.run;
  window.addEventListener("load", () =>
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        run.ready = Math.round(parent.performance.now() - run.entered);
      }),
    ),
  );
  let meterReady = false;
  const meterURL = URL.createObjectURL(
    new Blob([meter], { type: "text/javascript" }),
  );
  const original = AudioBufferSourceNode.prototype.start;
  const stop = AudioBufferSourceNode.prototype.stop;
  const live = new Set();
  function forget(source) {
    if (live.delete(source)) run.active--;
  }
  AudioBufferSourceNode.prototype.start = function (at, ...args) {
    if (!meterReady) throw Error("Sonde non initialisée");
    const probe = new AudioWorkletNode(this.context, "meter", {
      outputChannelCount: [2],
    });
    const sink = this.context.createGain();
    sink.gain.value = 0;
    probe.port.onmessage = (e) => run.signals.push(e.data);
    this.connect(probe).connect(sink).connect(this.context.destination);
    this.addEventListener(
      "ended",
      () => {
        probe.port.postMessage("stop");
        probe.disconnect();
        sink.disconnect();
      },
      { once: true },
    );
    run.deadlines.push(
      performance.now() -
        window.hit +
        1000 * ((at ?? this.context.currentTime) - this.context.currentTime),
    );
    original.call(this, at, ...args);
    run.starts.push(at ?? this.context.currentTime);
    live.add(this);
    run.active++;
    this.addEventListener("ended", () => forget(this), { once: true });
  };
  AudioBufferSourceNode.prototype.stop = function (...args) {
    if (!args[0]) forget(this);
    return stop.apply(this, args);
  };
  const release = WebGL2RenderingContext.prototype.getExtension;
  WebGL2RenderingContext.prototype.getExtension = function (name) {
    const ext = release.call(this, name);
    if (name === "WEBGL_lose_context" && ext && !ext.seen) {
      const lose = ext.loseContext.bind(ext);
      ext.seen = true;
      ext.loseContext = () => {
        run.lost++;
        lose();
      };
    }
    return ext;
  };
  const decode = AudioContext.prototype.decodeAudioData;
  AudioContext.prototype.decodeAudioData = async function (data) {
    const b = await decode.call(this, data);
    parent.watch("buffer", b);
    run.decoded += b.length * b.numberOfChannels * 4;
    return b;
  };
  const close = AudioContext.prototype.close;
  window.AudioContext = class extends AudioContext {
    constructor(...args) {
      super(...args);
      run.created++;
      parent.watch("context", this);
      window.probeReady = this.audioWorklet.addModule(meterURL).then(() => {
        meterReady = true;
        URL.revokeObjectURL(meterURL);
      });
    }
    close() {
      const result = close.call(this);
      if (this.state === "closed") run.closed++;
      return result;
    }
  };
}

async function sample(browser, mobile) {
  const page = await browser.newPage({
    viewport: mobile
      ? { width: 390, height: 844 }
      : { width: 1366, height: 880 },
    isMobile: mobile,
    hasTouch: mobile,
    locale: "fr-FR",
  });
  page.setDefaultTimeout(16000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  await page.addInitScript(instrument, meter);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Network.enable");
  async function heap() {
    await cdp.send("HeapProfiler.collectGarbage");
    const { usedSize, backingStorageSize } = await cdp.send(
      "Runtime.getHeapUsage",
    );
    const { documents, nodes } = await cdp.send("Memory.getDOMCounters");
    const retained = await page.evaluate(() =>
      window.refs.filter((w) => w.ref.deref()).map((w) => w.kind),
    );
    return { usedSize, backingStorageSize, documents, nodes, retained };
  }
  const run = () => page.evaluate(() => window.run);
  await page.goto(`${origin}/?mode=comprendre&parcours=pedale&cote=centre`);
  const lesson = page.locator(".sos-lesson");
  await lesson.waitFor();
  const nav = (name) =>
    page
      .locator(".mast nav")
      .getByRole("button", { name, exact: true })
      .click();
  const frame = page.frameLocator("iframe");
  const before = await heap();
  const records = [];
  const speed = (slow) =>
    cdp.send("Network.emulateNetworkConditions", {
      offline: false,
      latency: slow ? 80 : 0,
      downloadThroughput: slow ? 250000 : -1,
      uploadThroughput: -1,
    });
  for (let cycle = 0; cycle < 6; cycle++) {
    await nav("Jouer");
    await page.waitForFunction(
      () =>
        window.run.ready &&
        !!document
          .querySelector("iframe")
          ?.contentDocument?.querySelector("#stage canvas"),
    );
    const entry = (await run()).ready;
    const slow = cycle === 0;
    if (slow) await speed(true);
    const activate = performance.now();
    await (reference
      ? frame.locator("#sound")
      : page.locator(".play-sound")
    ).click();
    await frame
      .locator("#sound[aria-pressed=true]")
      .waitFor({ state: "attached" });
    const activation = Math.round(performance.now() - activate);
    await frame.locator("#board").evaluate(() => window.probeReady);
    const taps = async (notes) => {
      const count = (await run()).starts.length;
      await frame.locator("#board").evaluate((board, notes) => {
        const latch = document.getElementById("latch");
        if (!latch.checked) latch.click();
        window.hit = performance.now();
        for (const n of notes)
          board.querySelector(`[data-midi="${n}"]`).click();
      }, notes);
      await page.waitForFunction(
        (k) => window.run.signals.length >= k,
        count + notes.length,
      );
      const reading = await run();
      const times = reading.starts.slice(count);
      const signals = reading.signals.slice(count);
      assert.equal(times.length, notes.length);
      const spread = (a) =>
        Math.round((Math.max(...a) - Math.min(...a)) * 10000) / 10;
      return {
        spread: spread(times),
        pcm: spread(signals),
        elapsed: Math.round(Math.max(...reading.deadlines.slice(count))),
      };
    };
    const mixed = await taps([60, 64, 67, 71]);
    await frame.locator("#stop").click();
    const cold = await taps([48, 52, 55, 59]);
    if (slow) await speed(false);
    await frame.locator("#stop").click();
    const warm = await taps([60, 64, 67, 71]);
    await frame.locator("#pedal").click();
    await frame.locator("#latch").uncheck();
    await page.waitForTimeout(140);
    assert.equal((await run()).active, 4);
    if (cycle % 2) {
      await frame.locator("#pedal").click();
      await page.waitForTimeout(200);
      assert.equal((await run()).active, 0);
    }
    const exitStart = performance.now();
    await nav("Comprendre");
    await lesson.waitFor();
    const exit = Math.round(performance.now() - exitStart);
    await page.waitForTimeout(200);
    const { created, closed, active, lost, decoded } = await run();
    assert.equal(created, cycle + 1);
    assert.equal(closed, created);
    assert.equal(active, 0);
    if (!reference) {
      assert.equal(lost, cycle + 1);
      assert.equal(mixed.spread + cold.spread + warm.spread, 0);
      assert.ok(Math.max(mixed.pcm, cold.pcm, warm.pcm) <= 10);
    }
    const memory = await heap();
    if (!reference) {
      assert.equal(memory.documents, before.documents);
      assert.deepEqual(memory.retained, []);
    }
    records.push({
      cycle,
      slow,
      entry,
      activation,
      mixed,
      cold,
      warm,
      exit,
      created,
      closed,
      active,
      lost,
      decoded,
      memory,
    });
    console.log(
      mobile ? "mobile" : "desktop",
      cycle,
      entry,
      activation,
      mixed.pcm,
      cold.pcm,
      warm.pcm,
      exit,
      closed,
      lost,
      memory.usedSize,
      memory.backingStorageSize,
      memory.documents,
      memory.retained.length,
    );
  }
  assert.deepEqual(errors, []);
  await page.close();
  return { mobile, before, records };
}
try {
  const browser = await launch();
  try {
    const results = [];
    for (const mobile of [false, true]) {
      results.push(await sample(browser, mobile));
      await writeFile(
        new URL(`${manifest.version}.json`, folder),
        JSON.stringify(
          { id: manifest.id, chrome: browser.version(), results },
          null,
          2,
        ),
      );
    }
  } finally {
    await browser.close();
  }
} finally {
  server.close();
}
