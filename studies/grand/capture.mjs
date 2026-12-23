import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import {
  camera,
  desktop,
  destination,
  identical,
  launch,
  mobile,
  open,
  renderer,
  save,
  settle,
  tablet,
} from "./browser.mjs";

// A fixed shot list for all three versions. No per-model recentering.
const shots = [
  ["photoopen", "Ensemble · ouvert", "ensemble"],
  ["photoclosed", "Ensemble · fermé", "ensemble", false],
  ["photokeys", "Clavier et cylindre", "clavier"],
  ["photostrings", "Cadre et cordes", "cordes"],
  ["photopins", "Chevilles", "chevilles"],
  ["photocopper", "Cuivre et chevalet", "cuivre"],
  ["photolyre", "Lyre et pédales", "lyre"],
  ["photowheel", "Roulette", "roue"],
  ["photohinge", "Charnière", "charniere"],
  ["photoside", "Profil", "profil"],
  ["phototop", "Dessus · déposé", "dessus"],
  ["photofront", "Orbite · face", "ensemble", true, -0.59],
  ["phototurn", "Orbite · reflet", "ensemble", true, 0.28],
  ["photoback", "Orbite · dos", "ensemble", true, 3.15],
];
const dir = await destination();
const browser = await launch();
const errors = [],
  direct = [],
  series = [];
async function capture(
  page,
  device,
  [id, label, view, opened = true, angle = 0],
) {
  const images = [];
  const context = await renderer(page);
  for (const version of "ABC") {
    await page.evaluate(
      ([v, view, opened]) => window.study.select(view, opened, v),
      [version, view, opened],
    );
    await page.waitForFunction(
      ([v, view]) => {
        const d = document.querySelector(".page").dataset;
        return d.version === v && d.view === view;
      },
      [version, view],
    );
    await settle(page);
    await page.evaluate((angle) => window.study.orbit(angle), angle);
    await settle(page);
    const pose = await camera(page);
    const path = `photo${version.toLowerCase()}-${id.slice(5)}.png`;
    const url = new URL(page.url());
    url.searchParams.delete("inspect");
    if (angle) url.searchParams.set("tour", String(angle));
    const metadata = {
      version,
      pose,
      path,
      query: url.search,
      state: url.searchParams.get("etat"),
    };
    if (images.length) {
      identical(images[0].pose, pose, `Mismatched A/${version} ${id}`);
      assert.equal(images[0].state, metadata.state);
    }
    await page.screenshot({
      path: join(dir, path),
      type: "png",
      animations: "disabled",
      scale: "device",
    });
    images.push(metadata);
  }
  series.push({ id, label, view, angle, device, images, context });
  console.log(id, images[0].state, images.length, "matched");
}
try {
  let page = await open(browser, desktop, errors, "capture&v=A");
  for (const shot of shots) await capture(page, desktop, shot);
  await page.close();
  page = await open(browser, desktop, errors, "capture&v=A&optique=photo");
  await capture(page, desktop, [
    "photolens",
    "Ensemble · perspective",
    "ensemble",
  ]);
  await capture(page, desktop, [
    "photorecital",
    "Clavier · perspective",
    "clavier",
  ]);
  await page.close();
  for (const [device, id, label] of [
    [desktop, "photopc", "Écran · bureau"],
    [tablet, "phototablet", "Écran · tablette"],
    [mobile, "photophone", "Écran · téléphone"],
  ]) {
    page = await open(browser, device, errors, "v=A");
    await capture(page, device, [id, label, "ensemble"]);
    await page.close();
  }
  // A direct visit mounts C before the other two scenes. Compare the
  // actual image as well as the camera. A stale portal camera can leave
  // a wrong reflection even when the main projection matrix matches.
  for (const { id, device, images } of series) {
    const c = images[2];
    if (!new URLSearchParams(c.query).has("capture")) continue;
    page = await open(browser, device, errors, c.query.slice(1));
    identical(c.pose, await camera(page), `Different direct camera for ${id}`);
    const before = await readFile(join(dir, c.path));
    const after = await page.screenshot({
      type: "png",
      animations: "disabled",
      scale: "device",
    });
    const same = before.equals(after);
    direct.push({ id, same });
    if (!same) errors.push(`Direct image differs on ${id}`);
    await page.close();
  }
  console.log(
    "Direct image matches",
    direct.filter((x) => x.same).length,
    "/",
    direct.length,
  );
  assert.deepEqual(errors, []);
} finally {
  await save(dir, "captures.json", {
    browser: browser.version(),
    direct,
    series,
    errors,
  });
  await browser.close();
}
