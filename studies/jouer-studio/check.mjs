import { launch } from "../grand/browser.mjs";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
const out = new URL("../../build/jouer-studio/", import.meta.url);
const folder = process.argv.includes("--capture")
  ? new URL("preuves/", import.meta.url)
  : new URL("preuves/", out);
await mkdir(folder, { recursive: true });
const url = new URL("jouer.html?measure", out).href;
const browser = await launch();
try {
  const errors = [];
  for (const mobile of [false, true]) {
    const p = await browser.newPage({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1440, height: 900 },
      isMobile: mobile,
      hasTouch: mobile,
      locale: "fr-FR",
    });
    p.setDefaultTimeout(75000);
    p.on("pageerror", (e) => errors.push(String(e)));
    p.on("request", (r) => {
      if (!/^(file|data|blob):/.test(r.url())) errors.push(r.url());
    });
    await p.goto(url);
    await p.waitForSelector("#stage canvas");
    const click = (id) => p.click(`#${id}`);
    const tick = () =>
      p.evaluate(
        () =>
          new Promise((r) =>
            requestAnimationFrame(() => requestAnimationFrame(() => r())),
          ),
      );
    const read = () =>
      p.evaluate(() => {
        const { piano, read } = window.probe;
        return {
          ...read(),
          notes: [...piano.held.values()],
          pedal: piano.pedals.size,
          board: document.body.classList.contains("tactile"),
          voices: piano.voices.length,
        };
      });
    const key = (n) => p.locator(`[data-midi="${n}"]`);
    const contact = async (n) => {
      const b = await key(n).boundingBox();
      return {
        x: Math.round(b.x + b.width * 0.5),
        y: Math.round(b.y + b.height * 0.84),
      };
    };
    const shot = async (label) => {
      await p.mouse.move(1, 1);
      await p.waitForTimeout(170);
      await p.screenshot({
        path: fileURLToPath(new URL(`${label}.jpg`, folder)),
        quality: 84,
        fullPage: true,
      });
    };
    assert.equal((await read()).view, "c");
    assert.equal((await read()).board, mobile);
    assert.equal(await p.locator("#board button").count(), 88);
    assert.equal(await p.locator('#board button[tabindex="0"]').count(), 1);
    if (!mobile) {
      const canvas = await p.locator("canvas").boundingBox();
      const x = canvas.x + canvas.width * 0.47,
        y = canvas.y + canvas.height * 0.556;
      await p.mouse.move(x, y);
      await tick();
      assert.equal(await p.locator("#guides .tip").isVisible(), true);
      await p.mouse.down();
      assert.equal((await read()).notes.length, 1);
      await p.mouse.move(x + 132, y);
      assert.equal((await read()).notes.length, 1);
      await p.mouse.up();
      assert.deepEqual((await read()).notes, []);
      await click("options");
      await click("names");
      await p.keyboard.press("Escape");
      await tick();
      assert.equal(
        (await p.locator("#guides .natural:visible").count()) > 30,
        true,
      );
      assert.equal(await p.locator("#guides .accidental:visible").count(), 36);
      await shot("noms");
      await click("keyboard");
      assert.equal((await read()).board, true);
      await click("keyboard");
      assert.equal((await read()).board, false);
      await key(60).focus();
      await p.keyboard.press("End");
      assert.equal(
        await p.evaluate(() => document.activeElement.dataset.midi),
        "108",
      );
      await p.keyboard.press("Home");
      assert.equal(
        await p.evaluate(() => document.activeElement.dataset.midi),
        "21",
      );
      await p.keyboard.press("Space");
      await click("stop");
      await p.keyboard.down("a");
      await p.keyboard.down("d");
      await p.keyboard.down("ShiftLeft");
      const before = await read();
      assert.equal(before.notes.length, 2);
      await click("d");
      await tick();
      assert.deepEqual((await read()).notes, before.notes);
      assert.equal((await read()).pedal, 1);
      await p.keyboard.up("a");
      await p.keyboard.up("d");
      await p.keyboard.up("ShiftLeft");
      assert.deepEqual((await read()).notes, []);
      await click("cut");
      assert.match(await p.locator("#parts").textContent(), /chevilles/);
      await p.keyboard.press("Escape");
      await click("c");
    } else {
      const cdp = await p.context().newCDPSession(p);
      const points = await Promise.all([60, 64, 67].map(contact));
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
    }
    await click("stop");
    await click("latch");
    if (!mobile) {
      await click("keyboard");
      await tick();
    }
    const chord = async () => {
      for (const n of [60, 64, 67]) {
        const { x, y } = await contact(n);
        if (mobile) await p.touchscreen.tap(x, y);
        else await p.mouse.click(x, y);
      }
    };
    if (!mobile) {
      await p.locator("#range").focus();
      await p.keyboard.press("Home");
      for (let i = 0; i < 16; i++) await p.keyboard.press("ArrowRight");
      await tick();
    }
    await chord();
    assert.deepEqual((await read()).notes, [60, 64, 67]);
    await click("pedal");
    for (const v of ["d", "e", "c", "d"]) {
      await click(v);
      await tick();
      const state = await read();
      assert.deepEqual(state.notes, [60, 64, 67]);
      assert.equal(state.pedal, 1);
    }
    assert.match(await p.locator("#guides svg").textContent(), /Marteau/);
    assert.match(await p.locator("#guides svg").textContent(), /Étouffoir/);
    if (mobile) {
      await p.setViewportSize({ width: 844, height: 390 });
      await tick();
      for (const v of ["c", "d", "e"]) {
        await click(v);
        await tick();
        const box = await p.locator("#board").boundingBox();
        assert(box.height > 80 && box.y + box.height <= 390);
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
        await shot(`paysage-${v}`);
      }
      await p.setViewportSize({ width: 390, height: 844 });
      await tick();
    }
    await click("e");
    await tick();
    const home = (await read()).eye;
    await click("right");
    await click("in");
    const zoom = (await read()).eye;
    assert.notDeepEqual(home, zoom);
    await click("hide");
    await tick();
    assert.equal(await p.locator("#lens").isVisible(), false);
    assert((await read()).eye.every((v, i) => Math.abs(v - zoom[i]) < 0.00001));
    await click("hide");
    await tick();
    assert((await read()).eye.every((v, i) => Math.abs(v - zoom[i]) < 0.00001));
    await click("full");
    await p.waitForFunction(() => document.body.classList.contains("wide"));
    await tick();
    console.log(
      "Plein écran",
      mobile,
      await p.evaluate(() => !!document.fullscreenElement),
    );
    assert((await read()).eye.every((v, i) => Math.abs(v - zoom[i]) < 0.00001));
    await click("full");
    await p.waitForFunction(() => !document.body.classList.contains("wide"));
    await click("home");
    await tick();
    assert((await read()).eye.every((v, i) => Math.abs(v - home[i]) < 0.00001));
    await click("d");
    await tick();
    await chord();
    const released = await read();
    assert.equal(released.pedal, 1);
    assert.deepEqual(released.notes, []);
    await click("stop");
    const end = await read();
    assert.deepEqual([end.pedal, end.voices, end.notes.length], [0, 0, 0]);
    await p.emulateMedia({ reducedMotion: "reduce" });
    await click("options");
    await click("a");
    assert.equal((await read()).mode, "svg");
    assert.equal((await read()).board, true);
    await p.addInitScript(() => {
      HTMLCanvasElement.prototype.getContext = () => null;
    });
    await p.reload();
    assert.equal((await read()).mode, "svg");
    assert.equal(await p.locator("#board button").count(), 88);
    await key(60).focus();
    await p.keyboard.press("Enter");
    assert.equal(await p.evaluate(() => probe.piano.strikes), 1);
    assert.deepEqual(errors, []);
    await p.close();
    console.log(mobile ? "mobile" : "ordinateur", "OK");
  }
} finally {
  await browser.close();
}
