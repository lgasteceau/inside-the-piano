import { launch } from "../grand/browser.mjs";
import { PerspectiveCamera, Vector3 } from "three";
import { readFile, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const out = new URL("../../build/clavier88/", import.meta.url);
const browser = await launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 840 },
  });
  await page.goto(new URL("jouer.html", out).href);
  const box = await page.locator("canvas").boundingBox();
  const camera = new PerspectiveCamera(36, box.width / box.height, 0.012, 20);
  camera.position.set(0, 1.235, 1.22);
  const target = new Vector3(0, 0.758, 0.665);
  camera.lookAt(target);
  camera.fov =
    (360 / Math.PI) *
    Math.atan(1.39 / (2 * camera.position.distanceTo(target) * camera.aspect));
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  const offsets = { 1: -1.7, 3: 1.7, 6: -2.25, 8: 0, 10: 2.25 };
  let white = 0;
  const readings = [];
  for (let n = 21; n <= 108; n++) {
    const offset = offsets[n % 12],
      sharp = offset !== undefined;
    const x = ((white - 26) * 23.72 + (sharp ? offset : 11.86)) / 1000;
    if (!sharp) white++;
    const point = new Vector3(
      x,
      sharp ? 0.753 : 0.741,
      sharp ? 0.641 : 0.705,
    ).project(camera);
    await page.mouse.move(
      box.x + ((1 + point.x) * box.width) / 2,
      box.y + ((1 - point.y) * box.height) / 2,
    );
    await page.mouse.down();
    const hit = await page.evaluate(() =>
      Number(
        document.querySelector("#board button[aria-pressed=true]")?.dataset
          .midi,
      ),
    );
    await page.mouse.up();
    readings.push(hit);
    assert.equal(hit, n);
  }
  console.log("88 rayons validés");
  const zones = JSON.parse(await readFile(new URL("zones.json", out), "utf8"));
  const audit = await page.evaluate(async (zones) => {
    const ctx = new OfflineAudioContext(2, 48000, 48000);
    const rows = [];
    for (const format of ["m4a", "flac"]) {
      for (const target of [21, 24, 105, 108, "106", "107", "108"]) {
        const rendered = typeof target === "string";
        const row = zones.find((z) => z.fmt === format).rows[
          Number(target) - 21
        ];
        const n = row.root;
        const s = document.createElement("script");
        s.src = `notes/${n}-${format}.js`;
        await new Promise((ok, fail) => {
          s.onload = ok;
          s.onerror = fail;
          document.head.append(s);
        });
        let b = await ctx.decodeAudioData(
          Uint8Array.fromBase64(s.packet).buffer,
        );
        s.remove();
        if (rendered) {
          const renderer = new OfflineAudioContext(2, 48000, 48000);
          const source = renderer.createBufferSource();
          source.buffer = b;
          source.playbackRate.value = row.speed;
          source.connect(renderer.destination);
          source.start();
          b = await renderer.startRendering();
        }
        for (const harmonic of n <= 24 ? [1, 2, 3] : [1]) {
          const f0 = 440 * 2 ** ((Number(target) - 69) / 12) * harmonic;
          const length = n <= 24 ? 192000 : 30000;
          const windowed = [0, 1].map((ch) =>
            b
              .getChannelData(ch)
              .slice(480, 480 + length)
              .map((v, i) => v * (1 - Math.cos((2 * Math.PI * i) / length))),
          );
          let max = 0,
            peak;
          for (let cents = -160; cents <= 160; cents++) {
            const f = f0 * 2 ** (cents / 1200);
            const k = 2 * Math.cos((2 * Math.PI * f) / 48000);
            let power = 0;
            for (const samples of windowed) {
              let x = 0,
                y = 0;
              for (let j = 0; j < length; j++) {
                const v = samples[j] + k * x - y;
                y = x;
                x = v;
              }
              power += x * x + y * y - k * x * y;
            }
            if (power > max) {
              max = power;
              peak = { format, n, target, rendered, harmonic, cents, f };
            }
          }
          rows.push(peak);
        }
      }
    }
    return rows;
  }, zones);
  console.table(audit);
  for (const entry of audit.filter((e) => e.rendered))
    assert.ok(Math.abs(entry.cents - 38) <= 2);
  await writeFile(
    new URL("extremes.json", out),
    JSON.stringify({ readings, audit }, null, 2),
  );
} finally {
  await browser.close();
}
