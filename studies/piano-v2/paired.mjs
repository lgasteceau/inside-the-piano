import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import {
  calibrate,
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
} from "./browser.mjs";

const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
const ref = process.env.KEY_REFERENCE;
assert(ref, "KEY_REFERENCE must point to a read-only Do4 capture set");
const index = await readFile(join(ref, "captures.json"));
const archived = JSON.parse(index);
const dir = await destination();
const browser = await launch(),
  errors = [],
  series = [];
try {
  const page = await pageFor(browser, devices.desktop, errors);
  await navigate(page, "capture&temoin=ensemble");
  const gpu = await renderer(page);
  identical(archived.device, devices.desktop, "viewport");
  assert.deepEqual(gpu.canvas, archived.gpu.canvas);
  assert.equal(gpu.samples, archived.gpu.samples);
  for (const entry of archived.series) {
    const { id, label, view, orbit, images, after } = entry;
    const [stamp, old] = images;
    assert.match(id, /^[a-z0-9]+$/);
    assert.equal(old.version, "K");
    for (const image of images) {
      assert.match(image.path, /^[a-z0-9-]+\.png$/);
      assert.equal(hash(await readFile(join(ref, image.path))), image.sha256);
    }
    const { phase } = old;
    const pose = await calibrate(page, view, phase, orbit);
    for (const frame of [stamp, old])
      identical(frame.pose, pose, `Camera mismatch ${id}`);
    const {
      gap,
      lifter,
      travel,
      seconds,
      phase: p,
      frame,
    } = await page.evaluate(() => window.pianoVisit.api.read());
    for (const key of ["gap", "lifter", "travel", "seconds", "phase"])
      assert(
        Math.abs(old[key] - { gap, lifter, travel, seconds, phase: p }[key]) <
          1e-8,
        `Pose mismatch ${key}`,
      );
    const path = `${id}.png`;
    const bytes = await page.screenshot({
      path: join(dir, path),
      scale: "css",
      animations: "disabled",
    });
    const digest = hash(bytes);
    identical(pose, await camera(page), "Camera drift");
    const query = `?capture&temoin=${view}&phase=${phase}${orbit ? `&tour=${orbit}` : ""}`;
    series.push({
      id,
      label,
      view,
      after,
      orbit,
      pose,
      phase,
      frame,
      gap,
      lifter,
      travel,
      seconds,
      path,
      sha256: digest,
      reference: images.map(({ sha256, version, phase, path }) => ({
        sha256,
        version,
        phase,
        path,
      })),
      url: home + query,
      identicalPixels: digest === old.sha256,
    });
    console.log(
      id,
      view,
      phase,
      digest === old.sha256 ? "identical" : "changed",
    );
  }
  await save(dir, "captures.json", {
    browser: browser.version(),
    device: devices.desktop,
    gpu,
    reference: hash(index),
    series,
    errors,
  });
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
