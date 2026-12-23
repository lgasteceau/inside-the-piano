import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import {
  camera,
  desktop,
  destination,
  identical,
  launch,
  navigate,
  pageFor,
  renderer,
  save,
  switchTo,
} from "./browser.mjs";

// The first four pairs reuse the archive ids and orthographic poses.
// Each new pair uses one camera, two physically meaningful instants.
// The extracted D fragment never stands for a historical whole piano.
export const pairs = [
  ["photoopen", "ensemble", "D", 0.44, "Piano ouvert", "Frappe", 0],
  ["photokeys", "clavier", "D", 0.65, "Clavier", "Tenue", 0],
  ["photostrings", "cordes", "D", 0.65, "Cadre et cordes", "Tenue", 0],
  ["phototurn", "ensemble", "D", 0.44, "Côté courbe", "Frappe", 0.28],
  ["dkextract", "action", "D", 0.21, "Mécanique isolée", "Transmission"],
  ["dkghost", "ghost", "D", 0.44, "Piano en transparence", "Frappe"],
  ["dkchain", "action", 0, 0.44, "Du doigt aux cordes", "Frappe"],
  ["dkfront", "front", 0, 0.65, "Nez de touche", "Tenue"],
  ["dkbalance", "balance", 0, 0.34, "Balancier et pilote", "Échappement"],
  ["dkescape", "escape", 0.34, 0.44, "Bâton et rouleau", "Frappe"],
  ["dkstrike", "strike", 0.34, 0.44, "Feutre et cordes", "Frappe"],
  ["dkcheck", "check", 0.44, 0.54, "Attrape et queue du marteau", "Rebond"],
  ["dkreturn", "escape", 0.65, 0.79, "Levier de répétition", "Retour partiel"],
  ["dkmute", "mute", 0.65, 0.93, "Étouffoir", "Étouffement"],
  ["dkvibe", "vibration", 0, 0.54, "Trois cordes à l’unisson", "Vibration"],
  ["dklane", "lane", 0, 0.65, "Étouffoirs dans le cadre", "Tenue"],
  ["dkprofile", "profile", 0, 0.44, "Profil de la mécanique", "Frappe"],
  ["dklength", "length", 0, 0.54, "Jusqu’au chevalet de table", "Rebond"],
  ["dktop", "top", 0, 0.54, "Vue de dessus", "Rebond"],
];
const hash = (buffer) => createHash("sha256").update(buffer).digest("hex");
const directory = await destination();
const source = process.env.KEY_REFERENCE;
const archived =
  source && JSON.parse(await readFile(join(source, "captures.json"), "utf8"));
const browser = await launch(),
  errors = [],
  series = [];
let gpu;
try {
  const page = await pageFor(browser, desktop, errors);
  await navigate(page, "v=D&capture&vue=ensemble");
  gpu = await renderer(page);
  for (const [id, view, left, right, label, after, orbit = 0] of pairs) {
    const before =
      left === "D"
        ? id.startsWith("photo")
          ? "Témoin D"
          : "Extrait D"
        : left === 0
          ? "Repos"
          : left === 0.34
            ? "Échappement"
            : left === 0.44
              ? "Frappe"
              : "Tenue";
    const ref = archived?.series
      .find((s) => s.id === id)
      ?.images.find((v) => v.version === "D");
    const group = { id, view, label, before, after, orbit, images: [] };
    series.push(group);
    for (const [i, t] of [left, right].entries()) {
      const version = t === "D" ? "D" : "K";
      const phase = version === "D" ? 0 : t;
      const pose = await switchTo(page, view, version, phase, orbit);
      const {
        gap,
        lifter,
        travel,
        seconds,
        phase: p,
        frame,
      } = await page.evaluate(() => window.keyStudy.read());
      assert.equal(p, phase);
      if (i) identical(group.images[0].pose, pose, "Camera mismatch");
      const path = `${id}-${i ? "b" : "a"}.png`;
      const capture = await page.screenshot({
        path: join(directory, path),
        scale: "css",
        animations: "disabled",
      });
      const sha256 = hash(capture);
      identical(pose, await camera(page), "Camera drift");
      const query = `?v=${version}&vue=${view}&phase=${phase}${orbit ? `&tour=${orbit}` : ""}`;
      group.images.push({
        path,
        version,
        phase,
        pose,
        sha256,
        query,
        travel,
        gap,
        lifter,
        seconds,
        frame,
      });
      if (ref && !i) {
        const old = Object.fromEntries(
          Object.keys(pose).map((k) => [k, ref.pose[k]]),
        );
        identical(old, pose, "D archive camera");
        const digest = hash(await readFile(join(source, ref.path)));
        group.archive = {
          file: ref.path,
          sha256: digest,
          identical: sha256 === digest,
        };
      }
      if (!i && id === "phototurn") {
        await navigate(page, `capture&${query.slice(1)}`);
        identical(pose, await camera(page), "Angle from permalink");
      }
    }
    const [a, b] = group.images;
    assert.notEqual(a.sha256, b.sha256, `No change at ${id}`);
    await switchTo(page, view, a.version, a.phase, orbit);
    const back = hash(
      await page.screenshot({ scale: "css", animations: "disabled" }),
    );
    group.roundtrip = { sha256: back, identical: back === a.sha256 };
    console.log(
      id,
      a.sha256.slice(0, 8),
      b.sha256.slice(0, 8),
      group.archive?.identical ?? "-",
      group.roundtrip.identical,
    );
  }
  assert.deepEqual(errors, []);
  assert.equal(
    series.filter((s) => s.archive?.identical).length,
    source ? 4 : 0,
    "Mismatched D archive",
  );
  assert.equal(
    series.filter((s) => s.roundtrip.identical).length,
    pairs.length,
    "Round trip changes pixels",
  );
} finally {
  await save(directory, "captures.json", {
    browser: browser.version(),
    device: desktop,
    gpu,
    series,
    errors,
  });
  await browser.close();
}
