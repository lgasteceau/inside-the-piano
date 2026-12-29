import { launch } from "../../grand/browser.mjs";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
const browser = await launch();
const url = "http://127.0.0.1:5752/";
console.log(browser.version());
try {
  for (const [width, height] of [
    [1366, 880],
    [390, 844],
    [844, 390],
  ]) {
    const errors = [];
    const p = await browser.newPage({
      viewport: { width, height },
      hasTouch: width < 1000,
      isMobile: width < 1000,
      reducedMotion: width === 844 ? "reduce" : "no-preference",
    });
    p.setDefaultTimeout(5000);
    p.on("pageerror", (e) => errors.push(String(e)));
    p.on("request", (r) => {
      if (r.url() !== url) errors.push(r.url());
    });
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text().slice(0, 200));
    });
    await p.goto(url);
    const click = (id) => p.locator("#" + id).click();
    const read = (id) => p.locator("#" + id).textContent();
    const pos = () => p.locator("#seek").inputValue();
    async function seek(t) {
      await p.locator("#seek").fill(String(t));
      await p.waitForFunction(
        (t) =>
          document.querySelector("#time").textContent ===
          (t / 1000).toFixed(2).replace(".", ",") + " s",
        t,
      );
    }
    const settle = () =>
      p.evaluate(
        () =>
          new Promise((r) =>
            requestAnimationFrame(() => requestAnimationFrame(() => r(true))),
          ),
      );
    await p.waitForSelector("#stage canvas");
    await settle();
    assert.equal(await pos(), "0");
    await seek(width === 1366 ? 450 : 2000);
    assert.equal(
      await read("damp"),
      (width === 1366 ? 4 : 68) + " / 68 étouffoirs levés",
    );
    const held = await read("notes");
    await p.keyboard.press("a");
    await p.keyboard.press("ShiftLeft");
    await settle();
    assert.equal(await read("notes"), held);
    await p.screenshot({
      path: fileURLToPath(new URL(width + ".jpg", import.meta.url)),
    });
    for (const id of ["c", "e", "d"]) {
      await click(id);
      await p.waitForFunction(
        (id) =>
          document.body.dataset.view === id && !document.body.dataset.moving,
        id,
      );
      assert.equal(await read("notes"), held);
      assert.equal(await pos(), width === 1366 ? "450" : "2000");
    }
    await click("full");
    await p.waitForSelector("body.wide", { state: "attached" });
    await click("full");
    await p.waitForSelector("body:not(.wide)");
    await p.selectOption("#rate", "0.5");
    await click("run");
    await p.waitForFunction(
      () => document.querySelector("#run").textContent === "Pause",
    );
    await click("c");
    await p.selectOption("#rate", "0.75");
    await click("run");
    await settle();
    const paused = await pos();
    assert(+paused > (width === 1366 ? 450 : 2000));
    await p.waitForTimeout(100);
    assert.equal(await pos(), paused);
    await click("run");
    await p.evaluate(() => window.dispatchEvent(new Event("blur")));
    await settle();
    assert.equal(await read("run"), "Reprendre");
    await click("pass");
    await p.selectOption("#first", "2");
    await p.selectOption("#last", "2");
    await click("repeat");
    await settle();
    assert.equal(await read("pass"), "↻ 2–2");
    assert(+(await pos()) >= 2000 && +(await pos()) < 4000);
    await click("halt");
    await settle();
    assert.equal(await p.locator("#board [aria-pressed=true]").count(), 0);
    assert.equal(await p.getAttribute("#pedal", "aria-pressed"), "false");
    await p.locator("#layout").selectOption("AZERTY", { force: true });
    await p.keyboard.down("a");
    assert.equal(await p.locator("#board [aria-pressed=true]").count(), 1);
    await p.keyboard.up("a");
    await click("pedal");
    assert.equal(await p.getAttribute("#pedal", "aria-pressed"), "true");
    await click("library");
    await settle();
    assert.equal(await pos(), "0");
    assert.equal(await read("pass"), "Passage");
    assert.equal(await read("foot"), "Forte au repos");
    await p.selectOption("#case", "2");
    await settle();
    await seek(15425);
    assert.equal(await read("notes"), "Do8");
    await p.selectOption("#rate", "1");
    await click("run");
    await p.waitForFunction(
      () => document.querySelector("#state").textContent === "Fin",
    );
    assert.equal(await read("notes"), "Touches libres");
    assert.deepEqual(errors, []);
    const bounds = await p.evaluate(() => [
      document.documentElement.scrollWidth,
      document.documentElement.scrollHeight,
    ]);
    console.log(width, bounds);
    assert.deepEqual(bounds, [width, height]);
    await p.close();
  }
} finally {
  await browser.close();
}
