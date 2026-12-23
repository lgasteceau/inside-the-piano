import assert from "node:assert/strict";
import { join } from "node:path";
import {
  camera,
  desktop,
  destination,
  identical,
  launch,
  open,
  renderer,
  save,
  settle,
} from "./browser.mjs";
import { reprojection } from "./landmarks.mjs";

// This process contacts only the local renderer. The reference photographs
// have no role in the scene, shaders, images, archive or screenshots.
const plates = [
  ["gb300", "Trois quarts ouvert"],
  ["gb306", "Côté grave fermé"],
  ["gb307", "Couvercle fermé"],
  ["gb308", "Côté aigu fermé"],
  ["gb302", "Clavier et reflet"],
  ["gb305", "Pédalier"],
  ["gb304", "Cadre intérieur"],
];
const close = [
  ["touches", "Biseaux des touches"],
  ["feutre", "Étouffoirs"],
  ["nervure", "Jonction des nervures"],
  ["fonte", "Ouïes et visserie"],
  ["attaches", "Boucles de fixation"],
  ["spires", "Spires de cuivre"],
  ["table", "Vernis de la table"],
  ["socle", "Console"],
  ["roulette", "Sabot et roulette"],
];
const photo = { width: 1000, height: 750, dpr: 1 };
const dir = await destination();
const browser = await launch();
const errors = [],
  series = [],
  survey = [],
  direct = [];
try {
  for (const [view, label] of [...plates, ...close]) {
    const isPlate = view.startsWith("gb");
    const device = isPlate ? photo : desktop;
    const url = `capture&v=D&vue=${view}`;
    const page = await open(browser, device, errors, url);
    const context = await renderer(page);
    const pose = await camera(page);
    const images = [];
    const capture = async (p, version, name) => {
      const actual = await camera(p);
      identical(
        pose,
        actual,
        `Different lens or bounds for ${view} ${version}`,
      );
      const query = new URL(p.url());
      query.searchParams.delete("inspect");
      const path = `${name}-${view}.png`;
      const shot = await p.screenshot({
        path: join(dir, path),
        animations: "disabled",
        type: "png",
      });
      images.push({
        version,
        pose: actual,
        path,
        query: query.search,
        state: query.searchParams.get("etat"),
      });
      return shot;
    };
    const initial = await capture(page, "D", "photod");
    if (isPlate) {
      assert.deepEqual(pose.buffer, [1000, 750]);
      survey.push(reprojection(view, pose));
    }
    await page.keyboard.press("c");
    await settle(page);
    await capture(page, "C", "photoc");
    await page.keyboard.press("d");
    await settle(page);
    const after = await page.screenshot({
      animations: "disabled",
      type: "png",
    });
    const same = initial.equals(after);
    direct.push({ view, same });
    if (!same) errors.push(`${view} changed after C`);
    await page.close();
    if (isPlate) {
      const studio = await open(
        browser,
        device,
        errors,
        `${url}&lumiere=studio`,
      );
      await capture(studio, "D-studio", "studio");
      await studio.close();
    }
    const record = { id: `photo${view}`, view, label, device, images, context };
    series.push(record);
    console.log(view, images.length, same);
  }
  assert.deepEqual(errors, []);
} finally {
  await save(dir, "extras.json", {
    browser: browser.version(),
    direct,
    series,
    survey,
    errors,
  });
  await browser.close();
}
