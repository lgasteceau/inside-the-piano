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
  angles = [],
  instants = [],
  baseline = [],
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
  const contacts = await page.evaluate(() => window.pianoReport.instants);
  const sets = await page.evaluate(() => window.pianoReport.sets);
  for (const file of await readdir(root)) {
    const res = await fetch(`${home}review/${file}`);
    assert(res.ok, file);
    const hash = digest(Buffer.from(await res.arrayBuffer()));
    assert.equal(hash, digest(await readFile(join(root, file))), file);
    gallery.push({ file, hash });
  }
  const previous = `http://127.0.0.1:${Number(process.env.WITNESS_PORT || 5660)}/`;
  for (const [side, origin, readings] of [
    ["A", previous, baseline],
    ["B", home, routes],
  ]) {
    const target = await pageFor(browser, devices.desktop, errors, {}, origin);
    for (const item of pairs) {
      const shot = data.series.find((row) => row.id === item.id);
      const sample = side === "A" ? shot.reference : shot;
      const url =
        side === "A" ? item.reference.url : new URL(item.calibrated, home).href;
      assert.equal(url, origin + new URL(sample.url).search);
      const original = join(root, item[side]);
      assert.equal(digest(await readFile(original)), sample.sha256);
      await target.goto(url);
      await target.waitForFunction(
        () => window.pianoVisit?.api.read?.()?.frame > 0,
      );
      await settle(target);
      const pose = await camera(target);
      const result = await target.evaluate(() => window.pianoVisit.api.read());
      identical(pose, shot.pose, `Camera on reload · ${item.id}`);
      assert.equal(result.phase, shot.phase);
      assert.equal(result.travel, sample.travel);
      assert.equal(result.seconds, shot.seconds);
      assert.equal(result.gap, sample.gap);
      assert.equal(result.lifter, sample.lifter);
      const png = await target.screenshot({
        path: join(f, item[side]),
        scale: "css",
        animations: "disabled",
      });
      const fingerprint = digest(png);
      let components = 0,
        peak = 0,
        total = 0;
      if (fingerprint !== sample.sha256) {
        const [a, b] = await Promise.all(
          [png, original].map((image) =>
            sharp(image).removeAlpha().raw().toBuffer(),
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
      readings.push({
        id: item.id,
        url,
        fingerprint,
        components,
        peak,
        mean: total / (1440 * 900 * 3),
        identical: fingerprint === sample.sha256,
      });
      console.log(
        side,
        item.id,
        result.phase,
        fingerprint === sample.sha256 ? "identical" : "pose only",
      );
    }
    await target.close();
  }
  for (const [side, folder, origin] of [
    ["A", "final-angles", previous],
    ["B", "final-angles", home],
  ]) {
    const archived = JSON.parse(
      await readFile(
        join(
          side === "A" ? process.env.V21_RUNS : process.env.PIANO_RUNS_DIR,
          folder,
          "angles.json",
        ),
      ),
    );
    const frame = await pageFor(browser, archived.device, errors, {}, origin);
    for (const level of sets.flatMap((s) => s.levels)) {
      const shot = archived.data.find((a) => a.id === level.id);
      const url = new URL(level[`link${side}`], origin).href;
      assert.equal(url, shot.url);
      await frame.goto(url);
      await frame.waitForFunction(
        () => window.pianoVisit?.api.read?.()?.frame > 0,
      );
      await settle(frame);
      const pose = await camera(frame);
      identical(pose, shot.pose, level.id);
      const { phase, gap, lifter } = await frame.evaluate(() =>
        window.pianoVisit.api.read(),
      );
      assert.equal(phase, 0);
      assert(Math.abs(gap - 46) < 1e-6 && lifter === 0);
      const bytes = await frame.screenshot({
        scale: "css",
        animations: "disabled",
      });
      const hash = digest(bytes);
      assert.equal(
        digest(await readFile(join(root, level[side]))),
        shot.sha256,
      );
      angles.push({
        id: level.id,
        side,
        url,
        hash,
        identical: hash === shot.sha256,
      });
      console.log(
        side,
        level.id,
        hash === shot.sha256 ? "identical" : "pose only",
      );
    }
    await frame.close();
    const section = await pageFor(browser, devices.desktop, errors, {}, origin);
    for (const entry of contacts) {
      const shot = entry[side];
      const url = new URL(shot.url, origin);
      assert.equal(url.origin, new URL(origin).origin);
      await section.goto(url.href);
      await section.waitForFunction(
        () => window.pianoVisit?.api.read?.()?.frame > 0,
      );
      await settle(section);
      const result = await section.evaluate(() => window.pianoVisit.api.read());
      for (const field of ["phase", "gap", "lifter", "travel", "seconds"])
        assert.equal(result[field], shot[field]);
      const pose = await camera(section);
      if (instants.length) identical(instants[0].pose, pose, "Contact camera");
      const hash = digest(
        await section.screenshot({ scale: "css", animations: "disabled" }),
      );
      instants.push({
        id: entry.id,
        side,
        pose,
        url: url.href,
        hash,
        identical: hash === shot.sha256,
      });
      console.log(
        side,
        entry.id,
        hash === shot.sha256 ? "identical" : "pose only",
      );
    }
    await section.close();
  }
  assert.equal(angles.length, 36);
  assert.equal(instants.length, 10);
  for (const item of Object.values(screens)) {
    const url = new URL(item.link, home);
    assert.equal(url.origin, new URL(home).origin);
    const response = await page.request.head(url.href);
    assert.equal(response.status(), 200);
  }
  assert.deepEqual(errors, []);
  assert.equal(routes.length, 19);
  assert.equal(baseline.length, 19);
} finally {
  await save(f, "report.json", {
    errors,
    gallery,
    routes,
    baseline,
    angles,
    instants,
  });
  await browser.close();
}
