import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
export const labels = {
  ensemble: "Ensemble",
  ferme: "Fermé",
  clavier: "Clavier",
  touches: "Biseaux",
  cordes: "Cordes",
  cuivre: "Cuivre",
  chevilles: "Chevilles",
  spires: "Spires",
  attaches: "Attaches",
  feutre: "Étouffoirs",
  fonte: "Fonte",
  gb300: "GB1K · salle",
  tablet: "Tablette",
  mobile: "Téléphone",
};
const json = async (...path) =>
  JSON.parse(await readFile(join(...path), "utf8"));
export async function collect(root) {
  const timings = [];
  const device = await json(
    root,
    "measures",
    "desktop-ensemble",
    "device.json",
  );
  const desktop = [
    "ensemble",
    "clavier",
    "cordes",
    "cuivre",
    "chevilles",
    "spires",
    "fonte",
    "gb300",
  ];
  const folders = [
    ...desktop.map((name) => `desktop-${name}`),
    "tablet-ensemble",
    "mobile-ensemble",
  ];
  for (const folder of folders) {
    const report = await json(root, "measures", folder, "summary.json");
    const { layout, view, browser, gpu, warm, frames } = await json(
      root,
      "measures",
      folder,
      "device.json",
    );
    assert.deepEqual(report.errors, []);
    assert.equal(browser, device.browser);
    assert.equal(gpu.renderer, device.gpu.renderer);
    assert.equal(warm, 36);
    assert.equal(frames, 120);
    const name = layout === "desktop" ? view : layout;
    const { C, D } = report.summary;
    for (const v of [C, D]) {
      assert.equal(v.gpu.count, 4 * frames);
      assert.equal(v.interval.count, 4 * frames);
    }
    timings.push({ name, folder, label: labels[name], C, D });
  }
  const { series, errors } = await json(root, "shimmer", "summary.json");
  const check = await json(root, "shimmer", "device.json");
  assert.equal(check.frames, 32);
  assert.equal(check.scale, 2);
  assert.equal(check.context.renderer, device.gpu.renderer);
  assert.deepEqual(errors, []);
  const sampling = series
    .filter((s) => s.v === "C")
    .map(({ name, metrics: C }) => {
      const D = series.find((s) => s.name === name && s.v === "D").metrics;
      assert(labels[name]);
      assert(Number.isFinite(C.rms) && Number.isFinite(D.rms));
      return { name, label: labels[name], C, D };
    });
  assert.equal(sampling.length, 11);
  assert.equal(series.length, sampling.length * 2);
  return { device, timings, sampling };
}
