import { launch } from "../grand/browser.mjs";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
const out = new URL("../../build/jouer/", import.meta.url);
const folder = process.argv.includes("--capture")
  ? new URL("preuves/", import.meta.url)
  : new URL("preuves/", out);
await mkdir(folder, { recursive: true });
const file = (name) => fileURLToPath(new URL(`${name}.png`, folder));
const browser = await launch();
const errors = [];
try {
  for (const width of [1440, 390, 320]) {
    const mobile = width !== 1440;
    const p = await browser.newPage({
      viewport: { width, height: mobile ? 844 : 900 },
      isMobile: mobile,
      hasTouch: mobile,
      locale: "fr-FR",
    });
    p.setDefaultTimeout(3000);
    p.on("pageerror", (e) => errors.push(String(e)));
    p.on("request", (r) => {
      if (!r.url().startsWith("file:") && !r.url().startsWith("data:"))
        errors.push(r.url());
    });
    const read = () =>
      p.evaluate(() => {
        const { piano, read } = window.probe;
        return {
          ...read(),
          notes: [...piano.held.values()],
          pedals: piano.pedals.size,
          voices: piano.voices.length,
          strikes: piano.strikes,
          lifted: Array.from({ length: 88 }, (_, i) =>
            piano.lifted(21 + i),
          ).filter(Boolean).length,
        };
      });
    const key = (n) => p.locator(`[data-midi="${n}"]`);
    const click = (id) => p.locator(`#${id}`).click();
    const wait = () => p.waitForTimeout(170);
    const shot = async (label) => {
      await wait();
      await p.screenshot({ path: file(label), fullPage: true });
    };
    await p.goto(new URL("svg.html?measure", out).href);
    await p.evaluate(() => document.fonts.ready);
    assert.equal(await p.locator("#board button").count(), 88);
    assert.equal(
      await p.locator('#board button[tabindex="0"]:visible').count(),
      1,
    );
    assert.equal(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
    );
    await key(60).focus();
    await p.keyboard.press("Home");
    for (let n = 21; n <= 108; n++) {
      assert.equal(
        await p.evaluate(() => +document.activeElement.dataset.midi),
        n,
      );
      await p.keyboard.press("Space");
      assert.equal((await read()).strikes, n - 20);
      await p.keyboard.press("ArrowRight");
    }
    await p.keyboard.press("Home");
    await p.keyboard.press("End");
    assert.equal(
      await p.evaluate(() => document.activeElement.getAttribute("aria-label")),
      "Do8",
    );
    await p.keyboard.press("Space");
    assert.equal((await read()).strikes, 89);
    await p.keyboard.press("Enter");
    assert.equal((await read()).strikes, 90);
    await p.reload();
    await p.locator("#layout").selectOption("QWERTY");
    await key(60).focus();
    await p.keyboard.down("a");
    await p.keyboard.down("a");
    await p.keyboard.down("d");
    assert.equal((await read()).strikes, 2);
    await p.keyboard.down("ShiftLeft");
    await p.keyboard.up("a");
    await p.keyboard.up("d");
    assert.equal((await read()).lifted, 68);
    await p.keyboard.up("ShiftLeft");
    assert.equal((await read()).lifted, 0);
    await click("stop");
    await p.locator("#layout").selectOption("");
    await p.keyboard.press("a");
    assert.equal((await read()).strikes, 2);
    await p.locator("#layout").selectOption("AZERTY");
    await p.evaluate(() => document.querySelector('[data-midi="60"]').click());
    assert.deepEqual((await read()).notes, [60]);
    await p.waitForTimeout(200);
    assert.deepEqual((await read()).notes, []);
    const point = async (n) => {
      const box = await key(n).boundingBox();
      return {
        x: Math.round(box.x + box.width / 2),
        y: Math.round(box.y + box.height * 0.8),
      };
    };
    const a = await point(60),
      b = await point(61);
    await p.mouse.move(a.x, a.y);
    await p.mouse.down();
    await p.mouse.move(b.x, b.y);
    assert.deepEqual((await read()).notes, [61]);
    await p.mouse.move(1, 1);
    await p.mouse.up();
    assert.deepEqual((await read()).notes, []);
    if (mobile) {
      const cdp = await p.context().newCDPSession(p);
      const points = await Promise.all([60, 64, 67].map(point));
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: points,
      });
      assert.deepEqual((await read()).notes, [60, 64, 67]);
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchCancel",
        touchPoints: [],
      });
      assert.deepEqual((await read()).notes, []);
      await p.touchscreen.tap(a.x, a.y);
      assert.deepEqual((await read()).notes, []);
    }
    await click("stop");
    await click("latch");
    for (const n of [60, 64, 67])
      await key(n).click({ position: { x: 12, y: 115 } });
    assert.deepEqual((await read()).notes, [60, 64, 67]);
    if (width !== 320) await shot(`${width}-svg`);
    await click("b");
    await wait();
    assert.equal((await read()).mode, "3d");
    assert.deepEqual((await read()).notes, [60, 64, 67]);
    if (width !== 320) await shot(`${width}-3d`);
    await click("pedal");
    for (const n of [60, 64, 67])
      await key(n).click({ position: { x: 12, y: 115 } });
    assert.deepEqual((await read()).notes, []);
    assert.equal((await read()).lifted, 68);
    if (width !== 320) await shot(`${width}-3d-forte`);
    await click("a");
    if (width !== 320) await shot(`${width}-svg-forte`);
    await key(60).click({ position: { x: 12, y: 115 } });
    await click("next");
    assert.deepEqual((await read()).notes, [60]);
    await click("prev");
    await click("stop");
    const end = await read();
    assert.deepEqual(
      [end.voices, end.notes.length, end.pedals, end.lifted],
      [0, 0, 0, 0],
    );
    await p.emulateMedia({ reducedMotion: "reduce" });
    await key(60).focus();
    await p.keyboard.press("Space");
    await p.evaluate(() => window.dispatchEvent(new Event("blur")));
    assert.deepEqual((await read()).notes, []);
    if (width === 390) {
      await p.setViewportSize({ width: 844, height: 390 });
      await wait();
      assert.equal(
        await p.evaluate(
          () =>
            document.querySelector("#board").getBoundingClientRect().bottom <=
            innerHeight,
        ),
        true,
      );
    }
    if (!mobile) {
      const cdp = await p.context().newCDPSession(p);
      const memory = [];
      for (let i = 0; i < 10; i++) {
        await click("b");
        await p.evaluate(
          () =>
            new Promise((r) =>
              requestAnimationFrame(() => requestAnimationFrame(() => r())),
            ),
        );
        const { calls, triangles, geometries, textures } = await read();
        memory.push([calls, triangles, geometries, textures]);
        await click("a");
      }
      assert.equal(new Set(memory.map(String)).size, 1);
      console.log("10 cycles", memory[0]);
      await cdp.send("HeapProfiler.collectGarbage");
      const beforeListeners = await cdp.send("Memory.getDOMCounters");
      for (let i = 0; i < 5; i++) {
        await click("b");
        await click("a");
      }
      await cdp.send("HeapProfiler.collectGarbage");
      const afterListeners = await cdp.send("Memory.getDOMCounters");
      console.log(
        "Listeners",
        beforeListeners.jsEventListeners,
        afterListeners.jsEventListeners,
      );
      assert(
        afterListeners.jsEventListeners <= beforeListeners.jsEventListeners + 2,
      );
      const idle = () => p.evaluate(() => window.probe.samples.draw.length);
      await wait();
      const before = await idle();
      await wait();
      assert.equal(await idle(), before);
      await p.addInitScript(() => {
        HTMLCanvasElement.prototype.getContext = () => null;
      });
      await p.goto(new URL("3d.html?measure", out).href);
      assert.equal((await read()).mode, "svg");
      assert.match(await p.locator("#notice").textContent(), /indisponible/);
    }
    console.log(width, "ok");
    await p.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
