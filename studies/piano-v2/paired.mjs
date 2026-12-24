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
const ref = process.env.V20_REFERENCE;
assert(
  ref,
  "V20_REFERENCE must point to the read-only, approved V2.0 capture set",
);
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
    const { id, label, view, orbit, phase, after } = entry;
    assert.match(id, /^[a-z0-9]+$/);
    assert.match(entry.path, /^[a-z0-9-]+\.png$/);
    assert.equal(hash(await readFile(join(ref, entry.path))), entry.sha256);
    const pose = await calibrate(page, view, phase, orbit);
    identical(entry.pose, pose, `Camera mismatch ${id}`);
    const {
      gap,
      lifter,
      travel,
      seconds,
      phase: p,
      frame,
    } = await page.evaluate(() => window.pianoVisit.api.read());
    // Equal camera, phase and vibration time. The hammer setting at
    // escapement and the damper travel are deliberately different.
    assert.equal(phase, p);
    assert(Math.abs(seconds - entry.seconds) < 1e-8);
    const diff = {
      gap: gap - entry.gap,
      travel: travel - entry.travel,
      lifter: lifter - entry.lifter,
    };
    if (phase === 0.34) {
      assert(Math.abs(gap - 1.5) < 1e-8);
      assert(Math.abs(diff.gap - 0.15) < 1e-8);
    } else {
      assert(Math.abs(diff.gap) < 1e-8);
      assert(Math.abs(diff.travel) < 1e-8);
    }
    assert(lifter >= 0 && lifter <= entry.lifter + 1e-8);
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
      reference: {
        version: "2.0",
        path: entry.path,
        sha256: entry.sha256,
        url: entry.url,
        gap: entry.gap,
        travel: entry.travel,
        lifter: entry.lifter,
      },
      diff,
      url: home + query,
      identicalPixels: digest === entry.sha256,
    });
    console.log(
      id,
      view,
      phase,
      digest === entry.sha256 ? "identical" : "changed",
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
