import assert from "node:assert/strict";
import { join } from "node:path";
import { preview } from "./serve.mjs";
import { meters } from "../grand-key/sound-probe.mjs";
import {
  launch,
  home,
  devices,
  pageFor,
  navigate,
  settle,
  destination,
  save,
} from "./browser.mjs";
// Default pass leaves no captures, report, profile or review server behind.
const root = process.argv[2] ? await destination() : null,
  browser = await launch(),
  errors = [],
  results = [];
let local;
try {
  if (!process.env.PIANO_PORT) local = await preview();
  const base = local ? `${local.origin}/` : home;
  for (const layout of (
    process.env.PIANO_LAYOUT || "desktop,pc,tablet,mobile,small"
  ).split(",")) {
    const device = devices[layout],
      p = await pageFor(browser, { ...device, dpr: 1 }, errors, {}, base),
      files = new Set();
    p.on("response", (r) => {
      if (r.url().endsWith(".mp3")) files.add(r.url().split("/").at(-1));
    });
    await p.addInitScript(meters, true);
    if (layout === "small") await p.emulateMedia({ reducedMotion: "reduce" });
    await navigate(p, "mode=comprendre&parcours=pedale", false, base);
    await p.evaluate(() => {
      const v = window.pianoVisit,
        m = window.mix;
      v.clock.trace = (e) =>
        m.events.push({ ...e, id: m.id, lift: v.clock.pose.lifter });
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
      // A pedal-only change can arrive while the on-demand canvas sleeps.
      await p.waitForFunction((foot) => {
        const { collectiveLift, lifter } = window.pianoVisit.api.read();
        return foot
          ? collectiveLift > 0 && collectiveLift === lifter
          : collectiveLift === 0;
      }, pedal);
      const state = await p.evaluate(() => {
        const c = window.pianoVisit.clock;
        return [c.pose.travel > 0, c.pedal, c.pose.lifter > 0, c.sounding];
      });
      if (await p.locator(".do-key").isVisible()) {
        assert.ok(await p.locator(".damper-row").isVisible());
        assert.equal(
          await p.locator(".damper-row b").textContent(),
          `Levés · ${pedal ? 68 : k ? 1 : 0}/68`,
        );
        for (const [command, pressed] of [
          [".do-key", k],
          [".do-pedal", pedal],
        ])
          assert.equal(
            await p.locator(command).getAttribute("aria-pressed"),
            String(pressed),
          );
      }
      assert.deepEqual(
        state,
        [k, pedal, k || pedal, sound],
        `${layout} ${JSON.stringify(state)}`,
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
        `${layout} ${label} ${metrics}`,
      );
      if (root)
        await p.screenshot({ path: join(root, `${layout}-${label}.png`) });
    };
    await check(false, false, false);
    await shot("repos");
    await foot();
    await check(false, true, false);
    await shot("seule");
    assert.equal(files.size, 0);
    assert.deepEqual(
      await p.evaluate(() =>
        performance
          .getEntriesByType("resource")
          .filter((e) => /do4-runtime|\.mp3/.test(e.name))
          .map((e) => e.name),
      ),
      [],
    );
    assert.equal(await p.evaluate(() => window.mix.contexts.length), 0);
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
    assert.equal(
      await p.evaluate(() => window.pianoVisit.clock.firstRelease),
      "key",
    );
    assert.match(
      await p.locator(".pedal-caption").textContent(),
      /Touche relâchée en premier/,
    );
    await click(".pedal-views .choices button:last-child");
    await p.waitForTimeout(1150);
    await check(false, true, true);
    const pins = async (key, foot) => {
      for (const [id, down] of [
        ["key", key],
        ["lyre", foot],
      ]) {
        const pin = p.locator(`.reference[data-id="${id}"]`);
        assert.equal(await pin.getAttribute("data-active"), String(down));
        assert.equal(
          await pin.locator("button").getAttribute("aria-pressed"),
          String(down),
        );
      }
    };
    await pins(false, true);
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
    assert.equal(
      await p.evaluate(() => window.pianoVisit.clock.firstRelease),
      "pedal",
    );
    assert.match(
      await p.locator(".pedal-caption").textContent(),
      /Pédale relâchée en premier/,
    );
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
      await click(`.choices-ab button:${id === 2 ? "first" : "last"}-child`);
      await waitUp();
      await check(false, id === 3, id === 3);
      await shot(id === 2 ? "sans" : "avec");
      await p.waitForTimeout(id === 2 ? 1250 : 2700);
      await check(false, false, false);
      const cycle = await p.evaluate((id) => {
        const events = window.mix.events.filter((e) => e.id === id),
          source = events.find((e) => e.type === "source");
        const samples = window.mix.samples.filter(
          (x) => x.id === id && x.peak !== undefined,
        );
        const segment = (a, b) =>
          samples.filter(
            (x) => x.time - source.when >= a && x.time - source.when < b,
          );
        const peak = Math.max(...segment(0.05, 0.39).map((x) => x.peak));
        const tail = segment(1, 1.05);
        const rms = Math.sqrt(
          tail.reduce((s, x) => s + x.rms ** 2, 0) / tail.length,
        );
        const strike = events.find((x) => x.type === "strike").at;
        const seat = events.find((x) => x.type === "seated").at;
        const onset = window.mix.samples.find(
          (x) => x.id === id && x.onset !== undefined,
        ).onset;
        return {
          events,
          peak,
          rms,
          seatMs: seat - strike,
          startMs: source.at - strike,
          onsetMs: 1000 * (onset - source.when),
        };
      }, id);
      for (const type of ["strike", "attack", "seated", "release", "source"])
        assert.equal(
          cycle.events.filter((e) => e.type === type).length,
          1,
          type,
        );
      const event = (type) => cycle.events.find((e) => e.type === type);
      assert.equal(event("source").rate, 1);
      assert.ok(event("attack").lift > 0);
      assert.equal(event("release").lift, 0);
      assert.ok(Math.abs(event("seated").at - event("release").at) < 10);
      assert.ok(cycle.peak > 0 && cycle.rms > 0);
      cycles.push(cycle);
    }
    const attackDeltaDb = 20 * Math.log10(cycles[1].peak / cycles[0].peak);
    const tailDeltaDb = 20 * Math.log10(cycles[1].rms / cycles[0].rms);
    console.log(layout, {
      attackDeltaDb,
      tailDeltaDb,
      cycles: cycles.map(({ seatMs, startMs, onsetMs }) => ({
        seatMs,
        startMs,
        onsetMs,
      })),
    });
    assert.ok(Math.abs(attackDeltaDb) < 0.1, `${layout} attack`);
    assert.ok(tailDeltaDb > 12, `${layout} decay`);
    assert.ok(cycles[0].seatMs >= 547 && cycles[0].seatMs < 750);
    assert.ok(cycles[1].seatMs >= 2800 && cycles[1].seatMs < 3000);
    assert.deepEqual([...files], ["C4.mp3"]);
    await foot();
    await key();
    await waitHeld();
    await p.evaluate(() => window.dispatchEvent(new Event("blur")));
    await check(false, false, false);
    await click(".pedal-reading button");
    const explanation = await p.locator("dialog").textContent();
    for (const term of [
      "Levée collective",
      "Durée de lecture",
      "Réverbération",
      "Résonance sympathique",
      "464 ms",
      "548 ms",
      "2,8 s",
    ])
      assert.ok(explanation.includes(term), term);
    await p.keyboard.press("Escape");
    await click("button[title='Couper le son']");
    await click(".pedal-views .choices button:last-child");
    await settle(p);
    await pins(false, false);
    await click('.reference[data-id="lyre"] button');
    await click('.reference[data-id="key"] button');
    await waitHeld();
    await check(true, true, false);
    await pins(true, true);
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
  const f = await pageFor(browser, devices.mobile, errors, {}, base);
  await navigate(
    f,
    "mode=comprendre&parcours=pedale&diagramme=1&son=0",
    true,
    base,
  );
  const string = f.locator(".engraving .do4-wire");
  const rest = await string.getAttribute("d");
  await f.locator(".do-pedal").tap();
  await f.waitForFunction(
    () => Number(document.querySelector(".engraving").dataset.lift) > 0,
  );
  await f.locator(".do-pedal").tap();
  await f.waitForFunction(
    () => Number(document.querySelector(".engraving").dataset.lift) === 0,
  );
  await f.locator(".do-key").tap();
  await f.waitForFunction(() => window.pianoVisit.clock.state === "holding");
  await f.locator(".do-pedal").tap();
  await f.locator(".do-key").tap();
  await f.waitForFunction(() => window.pianoVisit.clock.p === 1);
  await f.waitForFunction(
    (d) =>
      document.querySelector(".engraving .do4-wire").getAttribute("d") !== d,
    rest,
  );
  await f.locator(".do-pedal").tap();
  await f.waitForFunction(
    (d) =>
      document.querySelector(".engraving .do4-wire").getAttribute("d") === d,
    rest,
  );
  assert.deepEqual(
    await f.evaluate(() =>
      performance
        .getEntriesByType("resource")
        .filter((e) => /do4-runtime|\.mp3/.test(e.name))
        .map((e) => e.name),
    ),
    [],
  );
  await f.close();
  assert.deepEqual(errors, []);
  console.log("fallback OK");
} finally {
  local?.server.close();
  await browser.close();
  if (root) await save(root, "report.json", { results, errors });
}
