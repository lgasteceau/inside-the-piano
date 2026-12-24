import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import {
  camera,
  destination,
  home,
  identical,
  launch,
  navigate,
  pageFor,
  renderer,
  save,
} from "./browser.mjs";
import { compositions } from "./landmarks.mjs";

const folder = await destination();
const compare = process.env.V21_ANGLES;
const errors = [],
  chrome = await launch(),
  data = [];
const hash = (d) => createHash("sha256").update(d).digest("hex");
const before =
  compare && JSON.parse(await readFile(join(compare, "angles.json"), "utf8"));
try {
  const device = { width: 1600, height: 1200, dpr: 1 };
  const page = await pageFor(chrome, device, errors);
  let gpu;
  for (const n of compositions) {
    assert(
      n.id === "mim-entier" ||
        (n.crop[0] >= -0.001 &&
          n.crop[1] >= -0.001 &&
          n.crop[0] + n.crop[2] <= 1.001 &&
          n.crop[1] + n.crop[3] <= 1.001),
      `${n.id} bad crop ${JSON.stringify(n.crop)}`,
    );
    await navigate(page, n.query);
    const pose = await camera(page);
    const { frameData, phase, surface, mode, gap } = await page.evaluate(() =>
      window.pianoVisit.api.read(),
    );
    assert.equal(phase, 0);
    assert.equal(mode, "comprendre");
    assert.equal(surface, 1);
    assert(Math.abs(gap - 46) < 1e-4);
    assert.deepEqual(pose.buffer, [1600, 1200]);
    assert(
      Math.abs(pose.zoom - (1600 * 1000) / n.w) < 1e-6,
      `${n.id} zoom ${pose.zoom} vs ${(1600 * 1000) / n.w}`,
    );
    identical(
      n.frame,
      [...frameData.target, frameData.az, frameData.el, frameData.zoom],
      "preset",
    );
    if (!gpu) gpu = await renderer(page);
    if (before) {
      const target = before.data.find((f) => f.id === n.id);
      identical(target.pose, pose, n.id);
      assert.equal(
        hash(await readFile(join(compare, `${n.id}.png`))),
        target.sha256,
      );
      assert.deepEqual(n.crop, target.crop);
      assert.deepEqual(n.deltas, target.deltas);
      assert.equal(n.query, target.query);
      assert.deepEqual(gpu, before.gpu);
    }
    const bytes = await page.screenshot({
      path: join(folder, `${n.id}.png`),
      scale: "css",
      animations: "disabled",
    });
    identical(pose, await camera(page), `${n.id} camera drift`);
    console.log(
      n.id,
      n.deltas.map((o) => `${o.id} ${o.err.toFixed(1)}`).join(", "),
    );
    data.push({ ...n, url: `${home}?${n.query}`, pose, sha256: hash(bytes) });
  }
  assert.deepEqual(errors, []);
  assert.equal(data.length, 18);
  await save(folder, "angles.json", {
    gpu,
    device,
    browser: chrome.version(),
    data,
    errors,
  });
} finally {
  await chrome.close();
}
