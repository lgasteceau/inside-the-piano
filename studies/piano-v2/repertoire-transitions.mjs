// Exercise the actual Jouer frame and measure its mix. Never record the device.
import assert from "node:assert/strict";
import { launch } from "../grand/browser.mjs";
import { meters } from "../grand-key/sound-probe.mjs";
import { preview } from "./serve.mjs";

const witness = process.argv.includes("--v2170");
const { origin, server, manifest } = await preview(0, witness && "2.17.0");
try {
  const browser = await launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 1366, height: 880 },
    });
    page.setDefaultTimeout(7500);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(meters, true);
    await page.addInitScript(() => {
      window.offsets = [];
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        offsets.push(args[1] || 0);
        return start.apply(this, args);
      };
    });
    await page.goto(origin + "/?mode=jouer");
    await page.frameLocator("iframe").locator("#free").waitFor();
    const f = page.frames().find((frame) => frame.url().includes("jouer.html"));
    const l = (selector) => f.locator(selector);
    const click = (selector) => l(selector).click();
    const base = 30560;
    const waitPosition = (min, max) =>
      f.waitForFunction(
        ([min, max]) => {
          const t = +document.querySelector("#repertoire").dataset.position;
          return t >= min && t < max;
        },
        [base + min, base + max],
      );
    await click("#library");
    await click("[data-enter=contemplation]");
    await click("#pass");
    await l("#from").selectOption("16");
    await l("#to").selectOption("18");
    await l("#loop").check();
    await click("#bounds .primary");
    await l("#rate").selectOption("0.5");
    await f.evaluate(() => mix.arm(1));
    await click("#run");
    await waitPosition(550, 750);
    assert.equal(await l("#pedal").getAttribute("aria-pressed"), "true");
    assert.equal(await l("#board [aria-pressed=true]").count(), 0);
    await click("#run");
    await page.waitForTimeout(170);
    const paused = await f.evaluate(
      () => +document.querySelector("#repertoire").dataset.position,
    );
    await click("#analyse");
    assert.equal(
      await f.evaluate(
        () => +document.querySelector("#repertoire").dataset.position,
      ),
      paused,
    );
    assert.equal(await l("#pedal").getAttribute("aria-pressed"), "true");
    await f.evaluate(() => {
      // Keep silent quanta observable even when all sources are disconnected.
      const zero = mix.context.createConstantSource();
      zero.offset.value = 0;
      zero.connect(mix.contexts[0].bus);
      zero.start();
      zero.stop(mix.context.currentTime + 5);
      mix.arm(2);
    });
    await click("#run");
    await waitPosition(paused - base + 50, 900);
    const before = await f.evaluate(() => ({
      n: offsets.length,
      at: mix.context.currentTime,
      resumed: offsets.slice(5, 10),
    }));
    assert.equal(before.resumed.length, 5);
    assert.ok(before.resumed.every((x) => x > 0));
    await l("#rate").selectOption("0.75");
    await page.waitForTimeout(210);
    const change = await f.evaluate((at) => {
      const samples = mix.samples.filter(
        (x) => x.id === 2 && x.time >= at - 0.025 && x.time <= at + 0.19,
      );
      let longest = 0,
        streak = 0;
      for (const s of samples) {
        streak = s.peak === 0 ? streak + 1 : 0;
        longest = Math.max(longest, streak);
      }
      return {
        blocks: samples.length,
        peak: Math.max(...samples.map((x) => x.peak)),
        silentMs: (longest * 128000) / mix.context.sampleRate,
        restored: offsets.filter((x) => x > 0).length,
      };
    }, before.at);
    console.log(manifest.version, { paused: paused - base, ...change });
    assert.ok(change.blocks >= 65);
    assert.ok(change.peak > 0.001);
    if (!witness) {
      assert.equal(change.silentMs, 0);
      assert.equal(change.restored, 5);
    }
    await waitPosition(1100, 1430);
    await click("#contemplation");
    await waitPosition(1650, 1930);
    const result = await f.evaluate(() => ({
      attacks: offsets.filter((x) => x === 0).length,
      contexts: mix.contexts.length,
      faults: mix.faults,
    }));
    assert.deepEqual(result, { attacks: 10, contexts: 1, faults: [] });
    await click("#free");
    await page.waitForTimeout(260);
    const after = await f.evaluate(() =>
      mix.samples.filter((x) => x.time > mix.context.currentTime - 0.1),
    );
    assert.ok(after.length > 20 && after.every((x) => x.peak === 0));
    assert.equal(await l("#board [aria-pressed=true]").count(), 0);
    assert.equal(await l("#pedal").getAttribute("aria-pressed"), "false");
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
} finally {
  server.close();
}
