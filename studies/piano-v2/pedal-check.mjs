import assert from "node:assert/strict";
import { join } from "node:path";
import { meters } from "../grand-key/sound-probe.mjs";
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
    const device = devices[layout],
      p = await pageFor(browser, { ...device, dpr: 1 }, errors),
      files = new Set();
    p.on("response", (r) => {
      if (r.url().endsWith(".mp3")) files.add(r.url().split("/").at(-1));
    });
    await p.addInitScript(meters);
    if (layout === "small") await p.emulateMedia({ reducedMotion: "reduce" });
    await navigate(p, "mode=comprendre&parcours=pedale");
    await p.evaluate(() => {
      const v = window.pianoVisit,
        m = window.mix;
      v.clock.trace = (e) => m.events.push({ ...e, id: m.id });
      m.arm(1);
    });
    const click = async (selector) => {
      const el = p.locator(selector);
      if (device.touch) await el.tap();
      else await el.press("Enter");
    };
    const key = () => click(".do-key"),
      foot = () => click(".do-pedal");
    const waitHeld = () =>
      p.waitForFunction(() => window.pianoVisit.clock.state === "holding");
    const waitUp = () =>
      p.waitForFunction(() => window.pianoVisit.clock.p === 1);
    const check = async (k, pedal, sound) => {
      const state = await p.evaluate(() => {
        const c = window.pianoVisit.clock;
        return [c.pose.travel > 0, c.pedal, c.pose.lifter > 0, c.sounding];
      });
      assert.deepEqual(
        state,
        [k, pedal, k || pedal, sound],
        layout + " " + JSON.stringify(state),
      );
    };
    const shot = async (label) => {
      await p.evaluate(() => scrollTo(0, 0));
      await p.waitForTimeout(100);
      const metrics = await p.evaluate(() => {
        const canvas = document.querySelector(".lyre-view canvas");
        const img = canvas
          .getContext("2d")
          .getImageData(0, 0, canvas.width, canvas.height);
        return [
          document.documentElement.scrollWidth,
          document.querySelector(".do-pedal").getBoundingClientRect().bottom,
          img.data.some((x) => x > 0),
        ];
      });
      assert.ok(
        metrics[0] <= device.width && metrics[1] <= device.height && metrics[2],
        layout + " " + label + " " + metrics,
      );
      await p.screenshot({ path: join(root, layout + "-" + label + ".png") });
    };
    await check(false, false, false);
    await shot("repos");
    await foot();
    await check(false, true, false);
    await shot("seule");
    await foot();
    await key();
    await waitHeld();
    await check(true, false, true);
    await shot("touche");
    await foot();
    await check(true, true, true);
    await shot("deux");
    await key();
    await waitUp();
    await check(false, true, true);
    await shot("tenue");
    await click(".pedal-views .choices button:last-child");
    await p.waitForTimeout(1150);
    await check(false, true, true);
    await shot("piano");
    if (["desktop", "mobile"].includes(layout)) {
      const point = await p.locator('[data-id="lyre"]').boundingBox();
      if (device.touch) await p.touchscreen.tap(point.x, point.y);
      else await p.mouse.click(point.x, point.y);
      await check(false, false, false);
      await foot();
    }
    await click('.reference[data-id="lyre"] button');
    await check(false, false, false);
    await click(".pedal-views .choices button:first-child");
    await settle(p);
    await p.keyboard.down("k");
    await waitHeld();
    await p.keyboard.press("p");
    await check(true, true, true);
    await p.keyboard.press("p");
    await check(true, false, true);
    await p.keyboard.up("k");
    await waitUp();
    await check(false, false, false);
    const traces = await p.evaluate(() => window.mix.events.map((e) => e.type));
    for (const event of ["attack", "release", "source"])
      assert.equal(traces.filter((s) => s === event).length, 2, traces.join());
    await p.waitForTimeout(1150);
    const cycles = [];
    for (const id of [2, 3]) {
      await p.evaluate((id) => window.mix.arm(id), id);
      await click(
        ".choices-ab button:" + (id === 2 ? "first" : "last") + "-child",
      );
      await waitUp();
      await check(false, id === 3, id === 3);
      await shot(id === 2 ? "sans" : "avec");
      await p.waitForTimeout(id === 2 ? 1250 : 2700);
      await check(false, false, false);
      const cycle = await p.evaluate((id) => {
        const events = window.mix.events.filter((e) => e.id === id),
          source = events.find((e) => e.type === "source");
        const rms = window.mix.samples
          .filter(
            (x) =>
              x.id === id &&
              x.time - source.time > 1.3 &&
              x.time - source.time < 1.6,
          )
          .map((x) => x.rms);
        return { events, rms: rms.reduce((a, b) => a + b, 0) / rms.length };
      }, id);
      assert.equal(cycle.events.filter((e) => e.type === "attack").length, 1);
      assert.equal(cycle.events.filter((e) => e.type === "release").length, 1);
      assert.equal(cycle.events.filter((e) => e.type === "source").length, 1);
      cycles.push(cycle);
    }
    console.log(
      layout,
      cycles.map((x) => x.rms),
      files,
    );
    assert.ok(cycles[1].rms > cycles[0].rms, layout + " decay");
    assert.deepEqual([...files], ["C4.mp3"]);
    await foot();
    await key();
    await waitHeld();
    await p.evaluate(() => window.dispatchEvent(new Event("blur")));
    await check(false, false, false);
    await click("button[title='Couper le son']");
    await foot();
    await key();
    await waitHeld();
    await check(true, true, false);
    await p.keyboard.press("o");
    await settle(p);
    await check(false, false, false);
    await p.keyboard.press("n");
    await settle(p);
    await p.keyboard.press("c");
    await settle(p);
    assert.equal(
      await p.locator(".opener").getAttribute("data-course"),
      "pedale",
    );
    await click(".opener");
    await click("[data-lesson=apres]");
    await click(".opener");
    await click("[data-lesson=geste]");
    assert.equal(await p.locator(".line-bar [data-at]").count(), 8);
    results.push({ layout, cycles });
    await p.close();
  }
  const f = await pageFor(browser, devices.mobile, errors);
  await navigate(f, "mode=comprendre&parcours=pedale&diagramme=1&son=0", true);
  await f.locator(".do-pedal").tap();
  await f.waitForFunction(
    () => Number(document.querySelector(".engraving").dataset.lift) > 0,
  );
  await f.locator(".do-pedal").tap();
  await f.waitForFunction(
    () => Number(document.querySelector(".engraving").dataset.lift) === 0,
  );
  await f.close();
  assert.deepEqual(errors, []);
  console.log("fallback OK");
} finally {
  await save(root, "report.json", { results, errors });
  await browser.close();
}
