import { launch, devices, pageFor, navigate, settle } from "./browser.mjs";
import assert from "node:assert/strict";
// Instrument separately from timed runs. Count contiguous framebuffer passes.
const b = await launch(),
  errors = [];
try {
  const p = await pageFor(b, devices.desktop, errors);
  p.once("pageerror", (e) => console.error(e));
  await p.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype,
      ids = new Map([[null, 0]]);
    window.passes = [];
    window.readbacks = 0;
    window.copies = 0;
    const copy = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (...args) {
      if (this.canvas.closest(".lyre-view")) window.copies++;
      return copy.apply(this, args);
    };
    for (const name of [
      "drawElements",
      "drawArrays",
      "drawElementsInstanced",
      "drawArraysInstanced",
      "readPixels",
    ]) {
      const fn = gl[name];
      gl[name] = function (...args) {
        if (name === "readPixels") window.readbacks++;
        else {
          const target = this.getParameter(this.DRAW_FRAMEBUFFER_BINDING);
          if (!ids.has(target)) ids.set(target, ids.size);
          const id = ids.get(target);
          if (window.passes.at(-1)?.id !== id)
            window.passes.push({ id, count: 0 });
          window.passes.at(-1).count++;
        }
        return fn.apply(this, args);
      };
    }
  });
  const read = () =>
    p.evaluate(() => ({
      frame: window.pianoVisit.api.read().frame,
      readbacks: window.readbacks,
      copies: window.copies,
    }));
  for (const mode of [
    "mode=observer",
    "mode=comprendre&parcours=pedale&plan=piano",
    "mode=comprendre&parcours=pedale",
  ]) {
    await navigate(p, mode + "&son=0");
    const start = await read();
    await p.waitForTimeout(600);
    assert.deepEqual(await read(), start);
    const passes = await p.evaluate(
      () =>
        new Promise((resolve) => {
          const api = window.pianoVisit.api;
          api.before = () => {
            window.passes = [];
          };
          api.after = () => {
            resolve(window.passes);
            api.before = api.after = undefined;
          };
          api.orbit(0.015);
        }),
    );
    await settle(p);
    console.log(mode, start, passes, await read());
    if (mode.includes("pedale")) {
      await p.locator(".choices-ab button").first().click();
      await p.waitForFunction(() => window.pianoVisit.clock.p === 1);
      const end = await read();
      await p.waitForTimeout(1750);
      console.log("tail", end, await read());
      await settle(p);
      await p.locator(".do-pedal").click();
      await settle(p);
      console.log("toggle", await read());
      if (mode.includes("piano")) {
        await p.locator(".choices-ab button").last().click();
        await p.waitForFunction(() => window.pianoVisit.clock.p === 1);
        const stage = p.locator(".stage canvas").first(),
          at = await read(),
          a = await stage.screenshot();
        await p.waitForTimeout(1200);
        const b = await stage.screenshot();
        console.log("sustain", at, await read(), "same pixels", a.equals(b));
        await p.waitForFunction(() => !window.pianoVisit.clock.pedal);
        await settle(p);
        console.log("auto release", await read());
        await p.keyboard.press("o");
        await settle(p);
        const observer = await read();
        await p.waitForTimeout(700);
        assert.deepEqual(await read(), observer);
        console.log("offscreen", observer);
      }
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
