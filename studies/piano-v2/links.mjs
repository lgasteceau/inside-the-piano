import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import {
  camera,
  destination,
  devices,
  home,
  identical,
  launch,
  pageFor,
  save,
  settle,
} from "./browser.mjs";

const f = await destination(),
  errors = [],
  gallery = [],
  routes = [];
const root = process.env.PIANO_REVIEW;
const data = JSON.parse(
  await readFile(
    join(process.env.PIANO_RUNS_DIR, "final-pairs", "captures.json"),
  ),
);
const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");
const browser = await launch();
try {
  const page = await pageFor(browser, devices.desktop, errors);
  await page.goto(`${home}review/index.html`);
  const pairs = await page.evaluate(() => window.pianoReport.pairs);
  const screens = await page.evaluate(() => window.pianoReport.screens);
  for (const file of await readdir(root)) {
    const res = await fetch(`${home}review/${file}`);
    assert(res.ok, file);
    const hash = digest(Buffer.from(await res.arrayBuffer()));
    assert.equal(hash, digest(await readFile(join(root, file))), file);
    gallery.push({ file, hash });
  }
  for (const item of pairs) {
    const shot = data.series.find((row) => row.id === item.id);
    const url = new URL(item.calibrated, home).href;
    await page.goto(url);
    await page.waitForFunction(
      () => window.pianoVisit?.api.read?.()?.frame > 0,
    );
    await settle(page);
    const pose = await camera(page);
    const result = await page.evaluate(() => window.pianoVisit.api.read());
    identical(pose, shot.pose, `Camera on reload · ${item.id}`);
    assert.equal(result.phase, shot.phase);
    assert.equal(result.gap, shot.gap);
    assert.equal(result.lifter, shot.lifter);
    const png = await page.screenshot({
      path: join(f, shot.path),
      scale: "css",
      animations: "disabled",
    });
    const fingerprint = digest(png);
    let components = 0,
      peak = 0,
      total = 0;
    if (fingerprint !== shot.sha256) {
      const [a, b] = await Promise.all(
        [png, join(process.env.PIANO_RUNS_DIR, "final-pairs", shot.path)].map(
          (image) => sharp(image).removeAlpha().raw().toBuffer(),
        ),
      );
      assert.equal(a.length, b.length);
      for (let i = 0; i < a.length; i++) {
        const delta = Math.abs(a[i] - b[i]);
        if (delta) components++;
        peak = Math.max(peak, delta);
        total += delta;
      }
    }
    routes.push({
      id: item.id,
      url,
      fingerprint,
      components,
      peak,
      mean: total / (1440 * 900 * 3),
      identical: fingerprint === shot.sha256,
    });
    console.log(
      item.id,
      result.phase,
      fingerprint === shot.sha256 ? "identical" : "pose only",
    );
  }
  for (const item of Object.values(screens)) {
    const url = new URL(item.link, home);
    assert.equal(url.origin, new URL(home).origin);
    const response = await page.request.head(url.href);
    assert.equal(response.status(), 200);
  }
  assert.deepEqual(errors, []);
  assert.equal(routes.length, 19);
} finally {
  await save(f, "report.json", { errors, gallery, routes });
  await browser.close();
}
