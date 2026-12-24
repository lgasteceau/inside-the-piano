import { launch, devices, pageFor, home, settle } from "./browser.mjs";
import { meters } from "../grand-key/sound-probe.mjs";
import assert from "node:assert/strict";
const browser = await launch(),
  errors = [];
try {
  for (const k of (
    process.env.PIANO_LAYOUT || "desktop,tablet,mobile,small"
  ).split(",")) {
    const p = await pageFor(browser, { ...devices[k], dpr: 1 }, errors);
    const click = async (selector) =>
      devices[k].touch
        ? p.locator(selector).tap()
        : p.locator(selector).press("Enter");
    const scene = async () => {
      await p.waitForSelector(".stage canvas");
      await settle(p);
      assert.equal(await p.locator(".stage canvas").count(), 1);
    };
    const registers = async () => {
      await p.waitForSelector(".registers .mode");
      assert.equal(await p.locator(".opener").count(), 1);
      assert.equal(await p.locator(".stage").count(), 0);
    };
    const pick = async (id) => {
      await click(".opener");
      await click("[data-lesson=" + id + "]");
    };
    await p.addInitScript(meters);
    await p.goto(home + "?inspect&mode=comprendre&parcours=pedale");
    await scene();
    await p.evaluate(() => window.mix.arm(1));
    await click(".do-pedal");
    await click(".do-key");
    await p.waitForFunction(
      () =>
        window.pianoVisit.clock.sounding &&
        window.pianoVisit.clock.state === "holding",
    );
    await pick("registres");
    await registers();
    await p.waitForSelector("canvas[data-metrics]");
    await p.keyboard.press("k");
    await p.keyboard.press("p");
    await p.waitForTimeout(1000);
    const sound = await p.evaluate(() => {
      const c = window.pianoVisit.clock;
      const peaks = window.mix.samples
        .filter((x) => x.peak !== undefined)
        .map((x) => x.peak);
      return {
        active: c.sounding || c.live || c.pedal,
        peak: Math.max(...peaks),
        tail: Math.max(...peaks.slice(-10)),
      };
    });
    console.log(k, sound);
    assert.ok(!sound.active && sound.peak > 0.0005 && sound.tail < 0.0005);
    await click(".mode:last-child");
    await click(".keyboard button:nth-last-child(2)");
    await click(".anatomyLink");
    await scene();
    assert.equal(
      await p.evaluate(() => window.pianoVisit.nav.piece),
      "strings",
    );
    assert.equal(await p.evaluate(() => window.pianoVisit.nav.isolated), true);
    assert.ok(
      await p
        .locator(".return-registers")
        .evaluate((e) => e.getBoundingClientRect().bottom <= innerHeight),
    );
    if (process.env.SHOTS)
      await p.screenshot({
        path: process.env.SHOTS + "/" + k + "-anatomie.png",
      });
    await click(".register-link");
    await registers();
    assert.match(await p.locator(".map").textContent(), /acier nu/);
    await pick("geste");
    await scene();
    await pick("registres");
    await registers();
    await pick("apres");
    await scene();
    await p.goto(
      home +
        "?mode=comprendre&parcours=registres&registre=macro&note=C3&inclinaison=52&loupe=1",
    );
    await registers();
    await p.locator(".bench-tools input").press("ArrowLeft");
    await p.waitForURL(/inclinaison=51/);
    await p.goto(home + "?mode=comprendre");
    await registers();
    assert.match(await p.locator(".row:visible").textContent(), /Do3/);
    assert.equal(await p.locator(".bench-tools input").inputValue(), "51");
    await click(".anatomyLink");
    await p.waitForSelector("[data-ready=true] .stage canvas");
    await p.waitForURL(/piece=strings/);
    await click(".return-registers");
    await registers();
    assert.equal(await p.locator(".bench-tools input").inputValue(), "51");
    assert.equal(await p.locator(".zoom").count(), 1);
    await p.keyboard.press("o");
    await p.waitForSelector(".stage canvas");
    await p.keyboard.press("c");
    await registers();
    assert.equal(await p.locator(".bench-tools input").inputValue(), "51");
    await p.close();
    console.log(k, "OK");
  }
  assert.deepEqual(errors, []);
} finally {
  console.log(errors);
  await browser.close();
}
