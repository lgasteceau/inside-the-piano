import { launch } from "../grand/browser.mjs";
import assert from "node:assert/strict";
const out = new URL("../../build/jouer-d/", import.meta.url);
const browser = await launch();
try {
  const errors = [];
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    hasTouch: true,
    locale: "fr-FR",
  });
  page.setDefaultTimeout(75000);
  page.on("pageerror", (e) => errors.push(String(e)));
  const read = () =>
    page.evaluate(() => {
      const { piano, read } = window.probe;
      return {
        ...read(),
        notes: [...piano.held.values()],
        pedals: piano.pedals.size,
        voices: piano.voices.length,
      };
    });
  const open = async (id) => {
    await page.goto(new URL(`${id}-3d.html?measure`, out).href);
    await page.waitForSelector("canvas");
    assert.equal((await read()).view, id);
  };
  const click = (id) => page.click(`#${id}`);
  const key = (n) => page.locator(`[data-midi="${n}"]`);
  const canvas = page.locator("#stage canvas");
  const tick = () =>
    page.evaluate(
      () =>
        new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(() => r())),
        ),
    );
  await open("c");
  const contact = async (x, y) => {
    const rect = await canvas.boundingBox();
    return {
      x: Math.round(rect.x + x * rect.width),
      y: Math.round(rect.y + y * rect.height),
    };
  };
  async function direct(y) {
    const start = await contact(0.36, y),
      end = await contact(0.58, y);
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    const held = await read();
    assert.equal(held.notes.length, 1);
    await page.mouse.move(end.x, end.y);
    const other = await read();
    assert.equal(other.notes.length, 1);
    assert.notEqual(other.notes[0], held.notes[0]);
    await page.mouse.up();
    assert.deepEqual((await read()).notes, []);
    console.log(held.view, "glissé", held.notes, other.notes);
  }
  await direct(0.62);
  const cdp = await page.context().newCDPSession(page);
  const points = await Promise.all(
    [0.34, 0.51, 0.63].map((x) => contact(x, 0.62)),
  );
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: points,
  });
  assert.equal((await read()).notes.length, 3);
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchCancel",
    touchPoints: [],
  });
  assert.deepEqual((await read()).notes, []);
  await click("d");
  await tick();
  await direct(0.83);
  await click("latch");
  await key(60).focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await click("pedal");
  for (const v of ["c", "d", "e"]) {
    await click(v);
    await tick();
    const state = await read();
    assert.deepEqual(state.notes, [60, 61]);
    assert.equal(state.pedals, 1);
  }
  const eye = (await read()).eye;
  await canvas.focus();
  await page.keyboard.press("ArrowRight");
  assert.notDeepEqual((await read()).eye, eye);
  await click("home");
  const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
  assert(distance((await read()).eye, eye) < 0.00001);
  await click("in");
  assert(distance((await read()).eye, eye) > 0.1);
  await click("home");
  const here = await contact(0.5, 0.46);
  await page.mouse.move(here.x, here.y);
  await page.mouse.down();
  await page.mouse.move(here.x + 64, here.y + 14, { steps: 4 });
  await page.mouse.up();
  assert(distance((await read()).eye, eye) > 0.1);
  await click("stop");
  const stopped = await read();
  assert.deepEqual(
    [stopped.voices, stopped.notes.length, stopped.pedals],
    [0, 0, 0],
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 680 });
  await tick();
  for (const v of ["e", "c", "d"]) {
    await click(v);
    await tick();
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
    );
    await page.locator('#board button[tabindex="0"]').focus();
    await page.keyboard.press("End");
    assert.equal(
      await page.evaluate(() => document.activeElement.dataset.midi),
      "108",
    );
    await page.keyboard.press("Home");
    assert.equal(
      await page.evaluate(() => document.activeElement.dataset.midi),
      "21",
    );
  }
  await click("a");
  assert.equal((await read()).mode, "svg");
  assert.equal(await page.locator("#board button").count(), 88);
  assert.deepEqual(errors, []);
  await page.setViewportSize({ width: 390, height: 844 });
  for (const v of ["d", "e"]) await open(v);
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto(new URL("c-3d.html?measure", out).href);
  assert.equal((await read()).mode, "svg");
  assert.equal(await page.locator("#board button").count(), 88);
  assert.deepEqual(errors, []);
  console.log(
    "C/D/E · accès directs, caméra, maintien, forte, extrêmes et repli SVG validés",
  );
} finally {
  await browser.close();
}
