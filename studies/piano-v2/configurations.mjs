import assert from "node:assert/strict";
import {
  camera,
  destination,
  devices,
  identical,
  launch,
  navigate,
  pageFor,
  renderer,
  save,
  settle,
  stats,
} from "./browser.mjs";

const dir = await destination(),
  browser = await launch(),
  errors = [],
  results = {};
const layouts = (process.env.PIANO_LAYOUT || "desktop,tablet,mobile").split(
  ",",
);
try {
  for (const layout of layouts) {
    const device = devices[layout];
    assert(device);
    const p = await pageFor(browser, device, errors);
    await navigate(p, "configuration=ferme");
    const result = { device, gpu: await renderer(p), paths: [], notes: [] };
    results[layout] = result;
    await p.evaluate(() => {
      const v = window.pianoVisit;
      window.events = [];
      window.history3d = [];
      v.api.rendered = (at) => {
        const { layout, moving, phase, frame, key } = v.api.read();
        window.history3d.push({ at, moving, frame, key, phase, ...layout });
      };
      v.clock.trace = (e) => {
        const { layout, moving, frame, key } = v.api.read();
        window.events.push({ ...e, ...layout, moving, frame, key });
      };
    });
    const click = async (selector) => {
      const node = p.locator(selector);
      if (device.touch) await node.tap();
      else await node.click();
    };
    const clear = () =>
      p.evaluate(() => {
        window.history3d = [];
        window.events = [];
      });
    const history = () =>
      p.evaluate(() => ({ frames: window.history3d, events: window.events }));
    for (const [i, index] of [2, 1, 2, 4, 3, 4].entries()) {
      await clear();
      await click(`.stops button:nth-child(${index})`);
      await settle(p);
      const { frames } = await history();
      await save(dir, `${layout}-config-${i}.json`, frames);
      const axis = i < 3 ? "opening" : "spread";
      assert(frames.length > 1, `${layout} ${i} no intermediate frame`);
      const last = frames.at(-1),
        sign = i === 1 || i === 4 ? -1 : 1;
      assert.equal(last[axis], sign === 1 ? 1 : 0);
      assert(!last.moving);
      assert(
        frames.every(
          (frame, k) =>
            k === 0 || sign * (frame[axis] - frames[k - 1][axis]) >= -1e-8,
        ),
        `turnback ${i}`,
      );
      const dt = frames.slice(1).map((f, k) => f.at - frames[k].at);
      const statsForLayout = {
        axis,
        sign,
        dt: stats(dt),
        late: dt.filter((x) => x > 25).length,
      };
      result.paths.push(statsForLayout);
      console.log(
        layout,
        i,
        axis,
        dt.length,
        statsForLayout.dt.median,
        statsForLayout.dt.p95,
        statsForLayout.dt.max,
      );
    }
    await p.evaluate(() => {
      const v = window.pianoVisit;
      v.layer(1, 1);
      v.api.send("in");
      v.api.send("left");
    });
    await settle(p);
    const before = await camera(p);
    for (const test of [
      "button",
      "short",
      "hold",
      "cancel",
      "retap",
      "reduced",
    ]) {
      if (test === "reduced") await p.emulateMedia({ reducedMotion: "reduce" });
      await clear();
      if (test === "button" || test === "reduced") await click(".play");
      else if (test === "retap") {
        await p.keyboard.press("k");
        await p.waitForTimeout(104);
        await p.keyboard.press("k");
      } else if (test === "cancel") {
        await p.keyboard.press("k");
        await p.waitForTimeout(140);
        await p.keyboard.press("Escape");
      } else if (test === "hold") {
        await p.keyboard.down("k");
        await p.waitForFunction(
          () => window.pianoVisit.clock.state === "holding",
        );
        assert(
          await p.evaluate(
            () =>
              window.pianoVisit.clock.manual &&
              window.pianoVisit.clock.sounding,
          ),
        );
        await p.waitForTimeout(120);
        await p.keyboard.up("k");
      } else await p.keyboard.press("k");
      await p.waitForFunction(
        () => !window.pianoVisit.clock.live && !window.pianoVisit.nav.audition,
      );
      await settle(p);
      const { events, frames } = await history();
      await save(dir, `${layout}-play-${test}.json`, { events, frames });
      const nav = await p.evaluate(() => window.pianoVisit.nav);
      assert.equal(nav.setting, "eclate");
      assert.deepEqual(nav.masks, [0, 1, 0, 0, 0, 0, 0, 0, 0]);
      identical(
        before,
        await camera(p),
        "Return with the same orientation and magnification",
      );
      assert.equal(frames.at(-1).spread, 1);
      if (test === "cancel") {
        assert.equal(events.filter((e) => e.type === "attack").length, 0);
        assert(!(await p.evaluate(() => window.pianoVisit.clock.sounding)));
      } else {
        for (const t of [
          "start",
          "strike",
          "attack",
          "seated",
          "release",
          "end",
        ])
          assert.equal(
            events.filter((e) => e.type === t).length,
            1,
            `${layout} ${test} ${t}`,
          );
        const attack = events.find((e) => e.type === "attack"),
          start = events.find((e) => e.type === "start");
        assert.equal(attack.p, 0.44);
        assert.equal(attack.key, "do4-monte");
        assert(!attack.moving && attack.spread === 0);
        assert(
          frames.some(
            (f) =>
              f.frame <= start.frame &&
              f.spread === 0 &&
              !f.moving &&
              f.key === "do4-monte",
          ),
        );
        if (test === "reduced") assert(!frames.some((f) => f.moving));
        console.log(
          layout,
          test,
          `${Math.round(attack.at - start.at)} ms`,
          frames.length,
        );
      }
      result.notes.push({ test, events });
    }
    await p.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await save(dir, "report.json", { errors, results });
  await browser.close();
}
