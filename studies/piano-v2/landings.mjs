import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { join } from "node:path";
import {
  camera,
  destination,
  devices,
  home,
  identical,
  launch,
  navigate,
  pageFor,
  renderer,
  save,
  settle,
} from "./browser.mjs";

// A fixed section around the crown, patin and strings. Derive event times
// and phases from the running study, then submit those very same coordinates
// to the frozen V2.1. No wall-clock sample or manual nudge between images.
const root = await destination();
const previous = `http://127.0.0.1:${Number(process.env.WITNESS_PORT || 5660)}/`;
const d = devices.desktop;
const browser = await launch(),
  errors = [],
  pairs = [];
const sequence = [
  ["levee", "Départ de la levée", 42],
  ["echappement", "Échappement", 84],
  ["frappe", "Frappe", 86],
  ["retour", "Retour partiel", 606],
  ["etouffement", "Retour sur les cordes", 634],
];
const lens = [-0.041, 0.886, 0.289, 1.406, 0.066, 169 / 108];
let gpu;
try {
  const before = await pageFor(browser, d, errors, {}, previous);
  const current = await pageFor(browser, d, errors);
  for (const [id, title, ms] of sequence) {
    const ask = `capture&mode=comprendre&plan=detail&detail=escape&cadre=${lens.join(",")}&phase=`;
    await navigate(current, ask + id);
    if (!gpu) gpu = await renderer(current);
    const v = await current.evaluate(() => window.pianoVisit.api.read());
    assert.equal(Math.round(v.milliseconds), ms);
    assert.equal(v.frameData.az, lens[3]);
    assert(Math.abs(v.zoom - 1440000 / 108) < 1e-5);
    await navigate(before, `${ask}p${v.phase}`, false, previous);
    if (!pairs.length) assert.deepEqual(gpu, await renderer(before));
    const pose = await camera(current);
    identical(pose, await camera(before), id);
    const witness = await before.evaluate(() => window.pianoVisit.api.read());
    identical(v.partWorld, witness.partWorld, "Do4 matrices");
    for (const k of [
      "phase",
      "seconds",
      "gap",
      "travel",
      "lifter",
      "clearance",
      "milliseconds",
    ])
      assert(Math.abs(v[k] - witness[k]) < 1e-8, k);
    if (pairs.length)
      identical(pairs[0].pose, pose, "fixed camera throughout the gesture");
    const capture = async (page, side) => {
      await settle(page);
      const { gap, lifter, travel, seconds, phase } = await page.evaluate(() =>
        window.pianoVisit.api.read(),
      );
      assert.equal(phase, v.phase);
      assert.equal(seconds, v.seconds);
      const path = `${side}-instant-${id}.png`;
      const bytes = await page.screenshot({
        path: join(root, path),
        scale: "css",
        animations: "disabled",
      });
      identical(pose, await camera(page), "steady");
      return {
        path,
        url: page.url().replace("?inspect&", "?"),
        gap,
        lifter,
        travel,
        seconds,
        phase,
        sha256: createHash("sha256").update(bytes).digest("hex"),
      };
    };
    const A = await capture(before, "A"),
      B = await capture(current, "B");
    if (ms === 42 || ms === 634) {
      assert.equal(A.lifter, 0);
      assert.equal(B.lifter, 0);
      assert(Math.abs(B.travel - 4.018) < 0.001);
    }
    if (ms === 42) assert(Math.abs(B.gap - 23) < 1e-7);
    if (ms === 84) {
      assert(Math.abs(B.gap - 1.5) < 1e-7);
      assert(Math.abs(A.gap - 1.5) < 1e-7);
    }
    if (ms === 86) assert(Math.max(A.gap, B.gap) < 1e-6);
    pairs.push({ id, title, ms, elapsed: v.milliseconds, pose, A, B });
    console.log(id, ms, A.lifter.toFixed(5), B.lifter.toFixed(5));
  }
  assert.deepEqual(errors, []);
} finally {
  await save(root, "report.json", {
    device: d,
    gpu,
    previous,
    home,
    browser: browser.version(),
    pairs,
    errors,
  });
  await browser.close();
}
