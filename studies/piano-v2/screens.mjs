import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { join } from "node:path";
import {
  destination,
  devices,
  home,
  launch,
  navigate,
  pageFor,
  renderer,
  save,
  settle,
} from "./browser.mjs";

const dir = await destination();
const browser = await launch(),
  errors = [],
  report = {};
const phases = [
  ["repos", "Repos", 0, "balance"],
  ["transmission", "Transmission", 0.21, "balance"],
  ["echappement", "Échappement", 0.34, "escape"],
  ["frappe", "Frappe", 0.44, "strike"],
  ["rebond", "Rebond", 0.54, "check"],
  ["tenue", "Touche maintenue", 0.65, "mute"],
  ["retour", "Relâchement partiel", 0.79, "escape"],
  ["relachement", "Relâchement complet", 1, "mute"],
];
const source = [
  "repos",
  "transmission",
  "comprendre",
  "frappe",
  "rebond",
  "tenue",
  "partiel",
  "retour",
];
const cases = [
  ["observer", "Piano ouvert", "", "observer"],
  ["ferme", "Piano fermé", "configuration=ferme", "ferme"],
  ["demonte", "Piano démonté", "configuration=demonte", "demonte"],
  ["eclate", "Piano éclaté", "configuration=eclate", "eclate"],
  ["profil", "Profil", "vue=profil"],
  ["dessus", "Dessus", "vue=dessus"],
  ["clavier", "Do4 au clavier", "piece=keys&macro=1"],
  ["isolercordes", "Cordes isolées", "piece=strings&isoler=1"],
  [
    "fantome",
    "La mécanique dans le piano",
    "mode=comprendre&phase=frappe&plan=ghost",
  ],
  [
    "cordes",
    "Cordes et chevalet",
    "mode=comprendre&phase=rebond&plan=detail&detail=length",
  ],
  [
    "attache",
    "Les trois cordes du Do4",
    "mode=comprendre&phase=frappe&plan=detail&detail=vibration",
  ],
];
for (const [i, [id, label, , detail]] of phases.entries()) {
  const url = `mode=comprendre&phase=${id}`;
  cases.push(
    [`m${i + 1}`, label, url, source[i]],
    [`c${i + 1}`, `${label} · coupe`, `${url}&plan=coupe`],
    [`d${i + 1}`, `${label} · détail`, `${url}&plan=detail&detail=${detail}`],
  );
}
try {
  for (const layout of ["desktop", "tablet", "mobile"]) {
    // Match the static DA's one CSS pixel per image pixel. Native emulated
    // densities are measured separately in verify.mjs and measure.mjs.
    const device = { ...devices[layout], dpr: 1 };
    const page = await pageFor(browser, device, errors);
    await navigate(page);
    const gpu = await renderer(page);
    const label = layout === "mobile" ? "mobile" : "tablette";
    const shots =
      layout === "desktop"
        ? cases
        : [
            [`${label}obs`, "Observer", "", `${label}Obs`],
            [
              `${label}exp`,
              "Échappement",
              "mode=comprendre&phase=echappement",
              `${label}Exp`,
            ],
            [
              `${label}coupe`,
              "Échappement · coupe",
              "mode=comprendre&phase=echappement&plan=coupe",
            ],
            [
              `${label}levier`,
              "Relâchement partiel",
              "mode=comprendre&phase=retour",
            ],
            [
              `${label}detail`,
              "Frappe · détail",
              "mode=comprendre&phase=frappe&plan=detail&detail=strike",
            ],
          ];
    for (const [id, title, url, da] of shots) {
      if (url) await navigate(page, url);
      await settle(page);
      const result = await page.evaluate(() => {
        const v = window.pianoVisit;
        const box = document.querySelector(".stage").getBoundingClientRect();
        const {
          position,
          orientation,
          zoom,
          target,
          projection,
          buffer,
          draws,
          triangles,
          partWorld,
          moving,
          key,
          phase,
          step,
          gap,
          travel,
          lifter,
          clearance,
          seconds,
        } = v.api.read();
        const svg = document.querySelector(".engraving");
        const inset = document.querySelector(".return-view");
        return {
          mode: v.nav.mode,
          reading: v.nav.reading,
          key,
          phase,
          step,
          gap,
          travel,
          lifter,
          clearance,
          seconds,
          moving,
          partWorld,
          draws,
          triangles,
          buffer,
          camera: { position, orientation, zoom, target, projection },
          sheet: svg && { ...svg.dataset },
          preview: inset?.clientWidth ? inset.width * inset.height : 0,
          active: v.spot.id,
          selected: document.querySelector(".stops [aria-pressed=true]")
            ?.dataset.at,
          size: [document.body.scrollWidth, document.body.scrollHeight],
          rects: { ".stage": [box.x, box.y, box.width, box.height] },
          tags: [...document.querySelectorAll(".reference")]
            .filter((el) => el.style.visibility === "visible")
            .map((el) => [el.dataset.id, el.textContent, el.dataset.active]),
          controls: [...document.querySelectorAll(".stops button")].map(
            (b) => b.lastChild.textContent,
          ),
          copy: document.querySelector(".notice .prose")?.textContent,
        };
      });
      assert.equal(result.size[0], device.width);
      assert.equal(result.moving, false);
      if (result.mode === "comprendre") {
        assert.equal(result.sheet.phase, result.active);
        assert.equal(result.selected, result.active);
        assert.equal(Number(result.sheet.gap), result.gap);
        assert.equal(Number(result.sheet.lift), result.lifter);
        assert.equal(result.phase, phases[result.step][2]);
        if (result.reading === "coupe") {
          // Only the visible 3D return button can render over the section.
          assert.equal(result.preview > 0, layout !== "mobile");
          assert.equal(result.draws > 0, result.preview > 0);
          assert(result.preview <= result.buffer[0] * result.buffer[1] * 0.24);
          assert.deepEqual(
            result.partWorld,
            report[`m${result.step + 1}`].partWorld,
          );
        }
        if (layout !== "desktop") {
          assert.deepEqual(result.controls, report.m3.controls);
          assert.equal(result.copy, report[`m${result.step + 1}`].copy);
        }
      }
      if (["mobilelevier", "tablettelevier", "m7"].includes(id))
        assert(
          result.tags.some(
            ([part, , active]) => part === "fork" && active === "true",
          ),
        );
      const path = `${id}.png`;
      const bytes = await page.screenshot({
        path: join(dir, path),
        scale: "css",
        animations: "disabled",
        fullPage: false,
      });
      assert.equal(bytes.readUInt32BE(16), device.width);
      assert.equal(bytes.readUInt32BE(20), device.height);
      report[id] = {
        title,
        url: home + (url ? `?${url}` : ""),
        da,
        layout,
        device,
        gpu: gpu.renderer,
        path,
        sha256: createHash("sha256").update(bytes).digest("hex"),
        ...result,
      };
      console.log(
        id,
        result.active,
        result.size.join(" × "),
        result.tags.map((a) => a[0]).join(" "),
      );
    }
    await page.close();
  }
  assert.deepEqual(errors, []);
  assert.equal(Object.values(report).filter((r) => r.da).length, 16);
} finally {
  await save(dir, "report.json", {
    browser: browser.version(),
    phases,
    errors,
    report,
  });
  await browser.close();
}
