import { launch } from "../grand/browser.mjs";
import { preview } from "./serve.mjs";
import assert from "node:assert/strict";
const { server, origin } = await preview();
try {
  const browser = await launch();
  try {
    const page = await browser.newPage();
    await page.addInitScript(() => {
      const original = AudioBufferSourceNode.prototype.start;
      const stop = AudioBufferSourceNode.prototype.stop;
      const voices = new Set();
      window.stats = { rates: [], peak: 0, active: 0 };
      AudioBufferSourceNode.prototype.start = function (...args) {
        voices.add(this);
        window.stats.rates.push(this.playbackRate.value);
        window.stats.active = voices.size;
        window.stats.peak = Math.max(voices.size, window.stats.peak);
        this.addEventListener("ended", () => {
          voices.delete(this);
          window.stats.active = voices.size;
        });
        return original.apply(this, args);
      };
      AudioBufferSourceNode.prototype.stop = function (...args) {
        if (!args.length) {
          voices.delete(this);
          window.stats.active = voices.size;
        }
        return stop.apply(this, args);
      };
    });
    await page.goto(`${origin}/?mode=jouer`);
    const f = page.frameLocator("iframe");
    await f.locator("#sound").click();
    await f.locator("#sound[aria-pressed=true]").waitFor();
    const result = await f.locator("#board").evaluate(async (board) => {
      const key = (n) => board.querySelector(`[data-midi="${n}"]`).click();
      const stop = () => document.getElementById("stop").click();
      document.getElementById("latch").click();
      for (let n = 21; n <= 108; n++) {
        key(n);
        const start = performance.now();
        while (window.stats.rates.length < n - 20) {
          if (performance.now() - start > 2000) throw Error(String(n));
          await new Promise((resolve) => setTimeout(resolve, 5));
        }
        key(n);
      }
      stop();
      document.getElementById("pedal").click();
      for (let i = 0; i < 36; i++) {
        key(108);
        key(108);
      }
      const burst = window.stats.active;
      stop();
      return { burst, ...window.stats };
    });
    assert.equal(result.burst, 16);
    assert.equal(result.active, 0);
    assert.equal(result.peak, 16);
    for (let n = 21; n <= 108; n++) {
      const cents = 1200 * Math.log2(result.rates[n - 21]);
      assert.ok(
        Math.abs(
          cents - ((n - 3 * Math.round(n / 3)) * 100 - (n >= 107 ? 62 : 0)),
        ) < 0.01,
      );
    }
    console.log("88 hauteurs et 16 voix vérifiées");
  } finally {
    await browser.close();
  }
} finally {
  server.close();
}
