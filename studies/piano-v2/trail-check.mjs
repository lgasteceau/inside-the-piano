import assert from "node:assert/strict";
import { join } from "node:path";
import {
  launch,
  devices,
  pageFor,
  navigate,
  settle,
  destination,
  save,
} from "./browser.mjs";

const root = await destination(),
  browser = await launch(),
  errors = [],
  results = [];
try {
  for (const layout of (
    process.env.PIANO_LAYOUT || "desktop,pc,tablet,mobile,small"
  ).split(",")) {
    const device = devices[layout];
    const page = await pageFor(browser, { ...device, dpr: 1 }, errors);
    const reduced = layout === "small";
    if (reduced) await page.emulateMedia({ reducedMotion: "reduce" });
    await navigate(page, "mode=comprendre&vitesse=reel");
    await page.evaluate(() => {
      window.events = [];
      window.pianoVisit.clock.trace = (e) => window.events.push(e.type);
    });
    const click = async (selector) => {
      const el = page.locator(selector);
      if (device.touch) await el.tap();
      else await el.press("Enter");
    };
    const state = () =>
      page.evaluate(() => {
        const v = window.pianoVisit;
        return {
          p: v.clock.p,
          after: v.nav.after,
          events: window.events,
          live: v.clock.live,
          reduced: v.clock.reduced,
          mode: v.nav.mode,
          query: v.query().toString(),
        };
      });
    const shot = async (label) => {
      await settle(page);
      await page.evaluate(() => window.scrollTo(0, 0));
      const problems = await page.evaluate(() => {
        const fail = [];
        if (document.documentElement.scrollWidth > innerWidth)
          fail.push("overflow");
        for (const el of document.querySelectorAll(
          "button[data-stop], .courses button,.walk button,.path-guide button,.hold",
        )) {
          if (!el.offsetWidth) continue;
          const r = el.getBoundingClientRect();
          if (
            r.left < 0 ||
            r.right > innerWidth + 1 ||
            el.scrollWidth > el.clientWidth + 1
          )
            fail.push(el.textContent);
        }
        return fail;
      });
      assert.deepEqual(
        problems,
        [],
        layout + " " + label + " " + problems.join(),
      );
      await page.screenshot({
        path: join(root, layout + "-" + label + ".png"),
      });
    };
    await click(".heading .courses button:last-child");
    assert.equal((await state()).reduced, reduced);
    assert.equal((await state()).live, false);
    assert.equal((await state()).p, 0);
    assert.equal(await page.locator("dialog[open]").count(), 0);
    await click(".walk .cta");
    assert.equal((await state()).p, 0.54);
    await shot("marteau");
    await click('[data-at="tenue"]');
    for (const stop of ["cordes", "chevalet", "table", "etouffoir"]) {
      await click('[data-stop="' + stop + '"]');
      assert.equal((await state()).p, 0.65);
      assert.equal((await state()).after, stop);
      await shot(stop);
      if (stop === "chevalet") {
        await click(".path-guide .link");
        await shot("longueur");
        await click(".path-guide .link");
      }
    }
    assert.equal(
      (await state()).events.filter((e) => e === "attack").length,
      0,
    );
    await click(".walk .cta");
    await page.waitForFunction(() => window.pianoVisit.clock.p === 1);
    await shot("repos");
    assert.equal(
      (await state()).events.filter((e) => e === "attack").length,
      0,
    );
    await click(".hold");
    await page.waitForFunction(
      () => window.pianoVisit.clock.state === "holding",
    );
    for (const stop of [
      "marteau",
      "cordes",
      "chevalet",
      "table",
      "chevalet",
      "cordes",
      "etouffoir",
    ]) {
      await click('[data-stop="' + stop + '"]');
      assert.equal((await state()).p, 0.65);
      await page.waitForTimeout(100);
    }
    assert.equal(
      (await state()).events.filter((e) => e === "attack").length,
      1,
    );
    await click(".hold");
    await page.waitForFunction(() => window.pianoVisit.clock.p === 1);
    let snapshot = await state();
    assert.equal(snapshot.events.filter((e) => e === "release").length, 1);
    assert.equal(snapshot.events.filter((e) => e === "attack").length, 1);
    await click(".play");
    await page.waitForFunction(
      () => window.pianoVisit.clock.p === 1 && !window.pianoVisit.clock.live,
    );
    snapshot = await state();
    assert.equal(snapshot.events.filter((e) => e === "attack").length, 2);
    assert.equal(snapshot.events.filter((e) => e === "release").length, 2);
    await click(".heading .courses button:first-child");
    assert.equal((await state()).after, null);
    assert.equal((await state()).p, 1);
    await page.keyboard.press("o");
    await settle(page);
    assert.equal((await state()).mode, "observer");
    for (const [piece, stop] of [
      ["board", "table"],
      ["strings", "cordes"],
    ]) {
      await navigate(page, "mode=anatomie&piece=" + piece + "&phase=tenue");
      await click(".notice .cta");
      await settle(page);
      assert.equal((await state()).after, stop);
      assert.equal((await state()).p, 0.65);
    }
    results.push({ layout, snapshot });
    console.log(layout, "OK", snapshot.events.join(" "));
    await page.close();
  }
  const p = await pageFor(browser, devices.mobile, errors);
  await navigate(
    p,
    "mode=comprendre&parcours=apres&etape=table&diagramme=1&son=0",
    true,
  );
  await p.locator(".support").waitFor();
  await p.locator('[data-stop="etouffoir"]').tap();
  await p.locator(".engraving").first().waitFor();
  await p.locator(".play").tap();
  await p.waitForFunction(() => window.pianoVisit.clock.p === 1);
  await p.close();
  assert.deepEqual(errors, []);
  console.log("fallback OK");
} finally {
  await save(root, "report.json", { results, errors });
  await browser.close();
}
