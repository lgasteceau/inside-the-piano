import assert from "node:assert/strict";
import { join } from "node:path";
import sharp from "sharp";
import {
  launch,
  devices,
  pageFor,
  navigate,
  settle,
  destination,
  save,
  home,
} from "./browser.mjs";
const dir = await destination();
const browser = await launch(),
  errors = [],
  report = [];
const reference = "http://127.0.0.1:5684/";
try {
  for (const kind of (
    process.env.PIANO_LAYOUT || "desktop,pc,tablet,mobile"
  ).split(",")) {
    for (const [iteration, origin] of [
      ["v231", reference],
      ["v24", home],
    ]) {
      const p = await pageFor(
        browser,
        { ...devices[kind], dpr: 1 },
        errors,
        {},
        origin,
      );
      await navigate(p, "", false, origin);
      for (const [index, setting] of [
        "ouvert",
        "ferme",
        "demonte",
        "eclate",
      ].entries()) {
        if (index) {
          await p.locator(".stops button").nth([1, 0, 2, 3][index]).click();
          await settle(p);
        }
        const { bounds, zoom, frameData } = await p.evaluate(() =>
          window.pianoVisit.api.read(),
        );
        const png = await p.screenshot({
          path: join(dir, [iteration, kind, setting].join("-") + ".png"),
        });
        const { data, info } = await sharp(png)
          .removeAlpha()
          .raw()
          .toBuffer({ resolveWithObject: true });
        const { x, y, width, height } = bounds;
        let left = Infinity,
          right = -1,
          top = Infinity,
          bottom = -1;
        for (let j = Math.ceil(y); j < Math.floor(y + height); j++)
          for (let i = Math.ceil(x); i < Math.floor(x + width); i++) {
            const k = (j * info.width + i) * 3;
            if (Math.max(data[k], data[k + 1], data[k + 2]) < 115) {
              left = Math.min(i, left);
              right = Math.max(i, right);
              top = Math.min(j, top);
              bottom = Math.max(j, bottom);
            }
          }
        // Span of the 52 natural keys across the front rail in CSS pixels.
        const keys = Math.round(
          (52 * 23.72 - 0.83) * 0.001 * Math.cos(frameData.az) * zoom,
        );
        // Probe the lit natural key fronts in the actual capture. Ignore the cheek
        // occluding the far end. Sample the same strip at each viewing angle.
        const { az, el, target } = frameData;
        const spread = setting === "eclate";
        const strip = [];
        for (let i = 0; i < keys; i++) {
          const dx =
            (i + 0.5 - keys / 2) / (zoom * Math.cos(az)) +
            (spread ? 0.025 : 0) -
            target[0];
          const dy = 0.74 + (spread ? 0.016 : 0) - target[1];
          let peak = 0;
          for (let z = 0.7; z < 0.731; z += 0.002) {
            const dz = z + (spread ? 0.495 : 0) - target[2];
            const u = Math.floor(
              x + width / 2 + zoom * (dx * Math.cos(az) - dz * Math.sin(az)),
            );
            const v = Math.floor(
              y +
                height / 2 -
                zoom *
                  (dy * Math.cos(el) -
                    Math.sin(el) * (dx * Math.sin(az) + dz * Math.cos(az))),
            );
            const k = (v * info.width + u) * 3;
            peak = Math.max(peak, Math.min(data[k], data[k + 1], data[k + 2]));
          }
          strip.push(peak > 125);
        }
        const visibleKeys = strip.lastIndexOf(true) - strip.indexOf(true) + 1;
        const item = {
          kind,
          setting,
          iteration,
          piano: right - left + 1,
          keys,
          visibleKeys,
          zoom,
          frameData,
          bounds,
          gaps: [
            left - x,
            x + width - right - 1,
            top - y,
            y + height - bottom - 1,
          ],
        };
        console.log(
          kind,
          iteration,
          setting,
          item.piano,
          keys,
          visibleKeys,
          item.gaps,
        );
        report.push(item);
      }
      await p.locator(".stops button").nth(1).click();
      await settle(p);
      await p.locator('[aria-label="Repères"]').click();
      await p.locator('.reference[data-id="strings"] button').click();
      await settle(p);
      const controls = await p.evaluate(() => {
        const bottom = (selector) =>
          document.querySelector(selector).getBoundingClientRect().bottom +
          scrollY;
        return {
          list: bottom(".catalog"),
          visibility: bottom(".states"),
          isolate: bottom(".twins"),
          page: document.body.scrollHeight,
        };
      });
      console.log(kind, iteration, controls);
      await save(dir, iteration + "-" + kind + "-controls.json", controls);
      await p.close();
    }
  }
  await save(dir, "measurements.json", report);
  assert.deepEqual(errors, []);
  for (const current of report.filter((r) => r.iteration === "v24")) {
    const prev = report.find(
      (r) =>
        r.iteration === "v231" &&
        r.setting === current.setting &&
        r.kind === current.kind,
    );
    assert.ok(Math.min(...current.gaps) > 5);
    assert.deepEqual(current.frameData, prev.frameData);
    assert.deepEqual(current.bounds, prev.bounds);
    assert.equal(current.zoom, prev.zoom);
    assert.ok(
      Math.abs(current.piano - prev.piano) <= 1 &&
        Math.abs(current.visibleKeys - prev.visibleKeys) <= 1,
      JSON.stringify(current),
    );
  }
} finally {
  await browser.close();
}
