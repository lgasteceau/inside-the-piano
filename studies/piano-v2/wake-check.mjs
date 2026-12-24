import { launch, devices, pageFor, navigate, settle } from "./browser.mjs";
import assert from "node:assert/strict";
import { meters } from "../grand-key/sound-probe.mjs";
const b = await launch(),
  errors = [];
try {
  for (const layout of ["desktop", "mobile"]) {
    const p = await pageFor(b, devices[layout], errors);
    await p.addInitScript(meters);
    await navigate(p, "mode=comprendre&parcours=pedale&plan=piano");
    const sample = () =>
      p.evaluate(() => {
        const c = window.pianoVisit.clock;
        return {
          p: c.p,
          s: c.sounding,
          pedal: c.pedal,
          attacks: window.mix.events.filter((x) => x.type === "source").length,
          frame: window.pianoVisit.api.read().frame,
        };
      });
    assert.equal((await sample()).attacks, 0);
    const play = async () => {
      await p.locator(".choices-ab button").last().click();
      await p.waitForFunction(() => window.pianoVisit.clock.p === 1);
      await settle(p);
    };
    await play();
    const at = await sample();
    assert.ok(at.s && at.pedal);
    await p.waitForTimeout(300);
    assert.deepEqual(await sample(), at);
    await p.locator(".pedal-views .choices button").first().click();
    await p.waitForTimeout(1150);
    const resumed = await sample();
    assert.ok(resumed.s && resumed.pedal && resumed.attacks === 1);
    await p.waitForTimeout(100);
    assert.ok((await sample()).frame > resumed.frame);
    await settle(p);
    assert.ok(!(await sample()).s);
    await p.locator(".pedal-views .choices button").last().click();
    await settle(p);
    await play();
    await p.evaluate(() => window.dispatchEvent(new Event("blur")));
    const blur = await sample();
    assert.ok(!blur.s && !blur.pedal);
    await p.locator(".do-key").click();
    await settle(p);
    const heldFrame = await sample();
    await p.waitForTimeout(2500);
    assert.deepEqual(await sample(), heldFrame);
    const held = await sample();
    assert.ok(held.s && !held.pedal && held.attacks === 3);
    await p.keyboard.press("Escape");
    assert.ok(!(await sample()).s);
    await p.emulateMedia({ reducedMotion: "reduce" });
    await play();
    await p.waitForTimeout(2550);
    const reduced = await sample();
    assert.ok(!reduced.s && !reduced.pedal && reduced.attacks === 4);
    console.log(layout, "ok", at, resumed, blur, held, reduced);
    await p.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
