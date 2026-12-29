import { PerspectiveCamera, Vector3 } from "three";
import { launch } from "../grand/browser.mjs";
import { preview } from "./serve.mjs";
import assert from "node:assert/strict";
const { server, origin } = await preview();
try {
  const browser = await launch();
  try {
    const page = await browser.newPage();
    await page.addInitScript(() => {
      const decode = AudioContext.prototype.decodeAudioData;
      window.decoded = [];
      AudioContext.prototype.decodeAudioData = async function (bytes) {
        const buffer = await decode.call(this, bytes);
        window.decoded.push(new WeakRef(buffer));
        return buffer;
      };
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
    await f.locator("#stage canvas").waitFor();
    await page.waitForSelector(".lab[data-ready=true]");
    await page.waitForTimeout(300);
    async function checkKeys() {
      const box = await f.locator("#stage canvas").boundingBox();
      const camera = new PerspectiveCamera(
        36,
        box.width / box.height,
        0.012,
        20,
      );
      camera.position.set(0, 1.235, 1.22);
      const target = new Vector3(0, 0.758, 0.665);
      camera.lookAt(target);
      camera.fov =
        (360 / Math.PI) *
        Math.atan(
          1.39 / (2 * camera.position.distanceTo(target) * camera.aspect),
        );
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      const offsets = { 1: -1.7, 3: 1.7, 6: -2.25, 8: 0, 10: 2.25 };
      let white = 0;

      for (let n = 21; n <= 108; n++) {
        const offset = offsets[n % 12],
          sharp = offset !== undefined;
        const x = ((white - 26) * 23.72 + (sharp ? offset : 11.86)) / 1000;
        if (!sharp) white++;
        const point = new Vector3(
          x,
          sharp ? 0.753 : 0.741,
          sharp ? 0.641 : 0.705,
        ).project(camera);
        await page.mouse.move(
          box.x + ((1 + point.x) * box.width) / 2,
          box.y + ((1 - point.y) * box.height) / 2,
        );
        await page.mouse.down();
        const hit = await f
          .locator("#board")
          .evaluate(() =>
            Number(
              document.querySelector("#board button[aria-pressed=true]")
                ?.dataset.midi,
            ),
          );
        await page.mouse.up();

        assert.equal(hit, n, `Touche visée ${n} reçue ${hit}`);
      }
      console.log("88 rayons validés");
    }
    await checkKeys();
    // In Piano entier the lower keyboard changes the height of the canvas.
    for (const id of ["d", "e", "c"]) {
      await f.locator(`#${id}`).click();
      await f.locator("body:not([data-moving])").waitFor();
    }
    await checkKeys();
    await page.locator(".play-sound").click();
    await page.locator(".play-sound[aria-pressed=true]").waitFor();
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
        await new Promise((resolve) => setTimeout(resolve, 16));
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
    // At rest after the sweep the retained PCM should fit the bank. Native
    // decoder scratch space and temporary in-flight buffers are excluded.
    const cdp = await page.context().newCDPSession(page);
    async function resident() {
      await page.waitForTimeout(200);
      await cdp.send("HeapProfiler.collectGarbage");
      return f.locator("#board").evaluate(() => {
        const buffers = window.decoded
          .map((ref) => ref.deref())
          .filter(Boolean);
        return {
          decodes: window.decoded.length,
          count: buffers.length,
          bytes: buffers.reduce(
            (sum, b) => sum + b.length * b.numberOfChannels * 4,
            0,
          ),
        };
      });
    }
    const cached = await resident();
    await page.locator(".play-sound").click();
    const muted = await resident();
    console.log("PCM", { cached, muted });
    assert.ok(cached.decodes >= 30);
    assert.ok(cached.bytes > 0 && cached.bytes <= 64 * 1024 * 1024);
    assert.equal(muted.count, 0);
  } finally {
    await browser.close();
  }
} finally {
  server.close();
}
