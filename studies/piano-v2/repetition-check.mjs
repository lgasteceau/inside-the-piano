import assert from "node:assert/strict";
import { home, launch, pageFor } from "./browser.mjs";
const browser = await launch();
const errors = [];
try {
  for (const [width, height] of [
    [1440, 900],
    [1024, 768],
    [390, 844],
    [320, 650],
  ]) {
    const touch = width < 1200;
    const p = await pageFor(browser, { width, height, touch }, errors, {
      reducedMotion: "reduce",
    });
    const loc = (s) => p.locator(s).first();
    const hit = (s) => (touch ? loc(s).tap() : loc(s).click());
    const go = (q) => p.goto(`${home}?mode=comprendre&${q}`);
    const menu = async (id) => {
      await hit(".heading .opener");
      await hit(`[data-lesson="${id}"]:visible`);
    };
    const read = () =>
      p.evaluate(() => [window.draws, window.contexts.size, window.attacks]);
    await p.addInitScript(() => {
      window.draws = window.attacks = 0;
      window.contexts = new Set();
      const proto = WebGL2RenderingContext.prototype;
      for (const method of ["drawArrays", "drawElements"]) {
        const fn = proto[method];
        proto[method] = function (...args) {
          window.draws++;
          window.contexts.add(this);
          return fn.apply(this, args);
        };
      }
      const audio = AudioBufferSourceNode.prototype;
      const start = audio.start;
      audio.start = function (...args) {
        window.attacks++;
        return start.apply(this, args);
      };
    });
    await go("visite=premiere");
    await loc("[data-lesson]").waitFor();
    assert.equal(await p.locator("[data-lesson]").count(), 5);
    assert.equal(
      await p.evaluate(() =>
        performance
          .getEntriesByType("resource")
          .some((r) => r.name.includes("RepeatStage")),
      ),
      false,
    );
    await loc("[data-lesson]").press("End");
    assert.equal(
      await p.evaluate(() => document.activeElement.dataset.lesson),
      "repetition",
    );
    await p.keyboard.press("Enter");
    await loc("#go").waitFor();
    assert.equal(await loc("#step").getAttribute("aria-pressed"), "true");
    const step = () => (touch ? hit("#go") : loc("#go").press("Enter"));
    await hit("#key");
    for (let k = 1; k < 4; k++) await step();
    assert.equal(await loc("#score").textContent(), "1 frappe");
    await loc("#rise").press("End");
    await loc("#rise").press("ArrowLeft");
    assert.equal(await loc("#rise").inputValue(), "99");
    for (const [rise, total] of [
      [10, 1],
      [45, 2],
      [100, 2],
    ]) {
      await hit(`[data-rise="${rise}"]`);
      for (let k = 0; k < (total === 1 ? 1 : 4); k++) await step();
      assert.equal(
        await loc("#score").textContent(),
        total === 1 ? "1 frappe" : "2 frappes",
      );
    }
    await hit('[data-rise="45"]');
    await hit("#zoom");
    await hit("#compare");
    await hit("#summary");
    assert.deepEqual(await p.locator("#cases article b").allTextContents(), [
      "1 frappe",
      "2 frappes",
      "2 frappes",
    ]);
    await hit("#dismiss");
    await p.waitForTimeout(500);
    const before = await read();
    await p.waitForTimeout(600);
    assert.deepEqual(await read(), before);
    assert.ok(before[0] > 0 && before[1] === 1 && before[2] === 0);
    assert.equal(await p.evaluate(() => document.body.scrollWidth), width);
    console.log(width, "au repos", before);
    await go("parcours=geste&phase=retour&plan=detail&detail=escape");
    await loc(".to-repeat").waitFor();
    // The text link can be usable before the lazy canvas has mounted.
    await loc('[data-ready="true"] .stage canvas').waitFor();
    await p.evaluate(() => {
      window.original = document.querySelector("canvas");
    });
    await hit(".to-repeat");
    assert.equal(await loc("#rise").inputValue(), "40");
    assert.equal(await loc("#score").textContent(), "1 frappe");
    const box = await loc("#go").boundingBox();
    console.log(width, "bouton", box.y + box.height);
    assert.ok(box.y + box.height <= height - 24);
    await hit("#back");
    await p.waitForFunction(() => document.activeElement.matches(".to-repeat"));
    assert.ok(
      p.url().includes("phase=retour") && p.url().includes("detail=escape"),
    );
    assert.ok(
      await p.evaluate(
        () => window.original === document.querySelector("canvas"),
      ),
    );
    await hit(".to-repeat");
    await hit("#step");
    await hit("#go");
    await menu("pedale");
    await p.waitForURL(/parcours=pedale/);
    for (const id of [
      "repetition",
      "apres",
      "registres",
      "geste",
      "repetition",
    ]) {
      await menu(id);
      await p.waitForURL(new RegExp(`parcours=${id}`));
    }
    await loc("#go").waitFor();
    assert.equal((await read())[2], 0);
    await p.keyboard.press("o");
    await loc("[data-mode=observer]").waitFor();
    await p.keyboard.press("n");
    await p.waitForURL(/mode=anatomie/);
    await p.keyboard.press("c");
    await loc("#go").waitFor();
    if (!touch) {
      await p.emulateMedia({ reducedMotion: "no-preference" });
      await go("parcours=geste&inspect=1&vitesse=reel");
      await p.waitForFunction(() => window.pianoVisit?.api.read?.()?.frame > 0);
      await p.locator("[data-workspace]").focus();
      await p.keyboard.down("k");
      await p.waitForFunction(
        () => window.pianoVisit.clock.state === "holding",
      );
      const attacks = (await read())[2];
      assert.ok(attacks > 0);
      await hit(".to-repeat");
      assert.equal(await loc("#rise").inputValue(), "0");
      await p.keyboard.up("k");
      await hit("#back");
      await loc(".to-repeat").waitFor();
      assert.deepEqual(
        await p.evaluate(() => {
          const c = window.pianoVisit.clock;
          return [c.p, c.manual, c.live, c.sounding, window.attacks];
        }),
        [0.65, false, false, false, attacks],
      );
      await p.emulateMedia({ reducedMotion: "reduce" });
      await go(
        "parcours=geste&phase=retour&plan=detail&detail=escape&inspect=1",
      );
      await p.waitForFunction(() => window.pianoVisit?.api.read?.()?.frame > 0);
      await p.locator("[data-workspace]").focus();
      await p.keyboard.press("a");
      await p.waitForTimeout(500);
      const framing = () =>
        p.evaluate(() => {
          const { position, zoom, target, buffer, memory } =
            window.pianoVisit.api.read();
          return { position, zoom, target, buffer, memory };
        });
      const initial = await framing();
      await p.evaluate(() => {
        window.firstZooms = [];
        const api = window.pianoVisit.api;
        api.rendered = () => {
          const frame = api.read?.();
          if (frame?.frame === 1) window.firstZooms.push(frame.zoom);
        };
      });
      for (let i = 0; i < 3; i++) {
        await hit(".to-repeat");
        await hit("#back");
        await p.waitForFunction(
          (zoom) => window.pianoVisit.api.read?.()?.zoom === zoom,
          initial.zoom,
        );
        assert.deepEqual(await framing(), initial);
      }
      assert.deepEqual(
        await p.evaluate(() => window.firstZooms),
        Array(3).fill(initial.zoom),
      );
      console.log("Retour après trois essais", initial);
      await go("parcours=repetition&diagramme=1");
      await hit(".repeat-paper .link");
      await p.waitForURL(/parcours=geste/);
    }
    await p.context().close();
    assert.deepEqual(errors, []);
  }
} finally {
  await browser.close();
}
