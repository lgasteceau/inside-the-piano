import { launch } from "../../grand/browser.mjs";
import { readFile, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const file = (name) => new URL(name, import.meta.url);
const meter = await readFile(file("../../clavier88/meter.js"), "utf8");
const browser = await launch();
const url = `http://127.0.0.1:${process.env.PIANO_V2154B_PORT || 5754}/`;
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
    window.decoded = [];
    window.pcmPeak = 0;
    const Native = AudioContext;
    window.AudioContext = class extends Native {
      async decodeAudioData(bytes) {
        const result = await super.decodeAudioData(bytes);
        const size = result.length * result.numberOfChannels * 4;
        window.decoded.push(size);
        window.pcmPeak = Math.max(
          window.pcmPeak,
          size + labProbe.engine.bank.bytes,
        );
        return result;
      }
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
export { browser, setup, click, wait, quiet, ms, spread, file, errors, report };
