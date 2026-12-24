// Run against a local build. Write only level statistics, never PCM.
import assert from "node:assert/strict";
import { meters } from "../grand-key/sound-probe.mjs";
import { launch, devices, pageFor, navigate } from "./browser.mjs";
const browser = await launch(),
  errors = [];
try {
  const p = await pageFor(browser, devices.desktop, errors);
  await p.addInitScript(meters, true);
  await navigate(p, "mode=comprendre&parcours=pedale");
  const play = async (withPedal) =>
    p.locator(".choices-ab button").nth(+withPedal).click();
  await play(false);
  await p.waitForFunction(
    () =>
      window.mix.contexts.some((c) => c.ready) &&
      window.pianoVisit.clock.p === 1,
  );
  await p.waitForTimeout(2800);
  const trials = [];
  for (const withPedal of [false, true, true, false]) {
    const id = trials.length + 1;
    await p.evaluate((i) => window.mix.arm(i), id);
    await play(withPedal);
    await p.waitForTimeout(5200);
    const { samples, sources, faults } = await p.evaluate(
      (i) => ({
        samples: window.mix.samples.filter((x) => x.id === i),
        sources: window.mix.events.filter(
          (x) => x.id === i && x.type === "source",
        ),
        faults: window.mix.faults,
      }),
      id,
    );
    assert.deepEqual(faults, []);
    assert.equal(sources.length, 1);
    const { when, rate, sr } = sources[0];
    assert.equal(rate, 1);
    const bins = Array.from({ length: 56 }, (_, i) => {
      const blocks = samples.filter(
        (x) => Math.floor((x.time - when) * 20) === i,
      );
      assert.ok(blocks.length >= 17);
      return Math.sqrt(
        blocks.reduce((sum, b) => sum + b.rms ** 2, 0) / blocks.length,
      );
    });
    trials.push({ withPedal, bins, sr });
  }
  assert.deepEqual(errors, []);
  const peak = Math.max(...trials.flatMap((t) => t.bins));
  const db = (pedal) =>
    trials[0].bins.map((_, i) => {
      const takes = trials.filter((t) => t.withPedal === pedal);
      return Math.max(
        -60,
        Math.round(
          100 *
            Math.log10(
              takes.reduce((s, t) => s + t.bins[i] ** 2, 0) /
                takes.length /
                peak ** 2,
            ),
        ) / 10,
      );
    });
  console.log(
    JSON.stringify({
      sampleRate: trials[0].sr,
      stepMs: 50,
      without: db(false),
      with: db(true),
    }),
  );
} finally {
  await browser.close();
}
