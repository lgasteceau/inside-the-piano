import assert from "node:assert/strict";
import { constants } from "node:fs";
import {
  copyFile,
  readdir,
  readFile,
  realpath,
  writeFile,
} from "node:fs/promises";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { destination } from "./browser.mjs";
import { indexWebM } from "./index-webm.mjs";
import { collect, dashboard } from "./results.mjs";

const local = fileURLToPath(new URL("./review/", import.meta.url));
const run = await realpath(process.argv[3]);
assert(
  relative(fileURLToPath(new URL("../../", import.meta.url)), run).startsWith(
    "..",
  ),
  "Expected a private run directory",
);
const dir = await destination();
const put = (name, data) =>
  writeFile(join(dir, name), data, { flag: "wx", mode: 0o600 });
const copy = (from, to) =>
  copyFile(from, join(dir, to), constants.COPYFILE_EXCL);
const { data, film } = await collect(run);
const assets = await readdir(join(run, "demo/assets"));
function font(stem) {
  const name = assets.find((s) => s.startsWith(stem) && s.endsWith(".woff2"));
  assert(name);
  return name;
}
const css = await readFile(join(local, "review.css"), "utf8");
await put(
  "review.css",
  css
    .replace("@geistsans@", font("Geist-Variable-"))
    .replace("@geistmono@", font("GeistMono-Variable-")),
);
await copy(join(local, "review.js"), "review.js");
await put("data.js", `window.review=${JSON.stringify(dashboard(data))}\n`);
for (const group of data.series) {
  for (const { path } of group.images) {
    assert(/^[a-z0-9-]+\.png$/.test(path));
    await copy(join(run, "paired", path), path);
  }
}
const { output, summary } = indexWebM(
  await readFile(join(run, "film/do4.webm")),
);
await put("do4.webm", output);
const time = (ms) => new Date(Math.max(0, ms)).toISOString().slice(11, 23);
let vtt = "WEBVTT\n\n";
for (const { index } of film.chapters) {
  const event = (name) =>
    film.events.find((s) => s.shot === index && s.type === name).t;
  const hit = event("strike"),
    seat = event("seated");
  vtt += `${time(hit)} --> ${time(seat)}\n[Un Do4 résonne.]\n\n${time(seat)} --> ${time(seat + 510)}\n[Le son s’atténue.]\n\n`;
}
const html = await readFile(join(local, "index.html"), "utf8");
await put(
  "index.html",
  html.replace(
    "@captions@",
    `data:text/vtt;charset=utf-8,${encodeURIComponent(vtt)}`,
  ),
);
const groups = new Map(data.series.map((s) => [s.id, s]));
const cover = (key, index, label, caption) => {
  const image = groups.get(key).images[index];
  return `<article><img src="${image.path}" width="1440" height="900" alt="${label}"><h2>${label}</h2><p>${caption}</p></article>`;
};
function pair(key, title, caption) {
  const s = groups.get(key);
  return `<article class="pair"><div>${s.images.map(({ path }, i) => `<figure><img src="${path}" width="1440" height="900" alt="${s.label}"><figcaption>${i ? `B · ${s.after}` : `A · ${s.before}`}</figcaption></figure>`).join("")}</div><h2>${title}</h2><p>${caption}</p></article>`;
}
function sheet(part, headline, sub, content) {
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><link rel="icon" href="data:,"><link rel="stylesheet" href="review.css"><title>Do4 · ${headline}</title><style>
 body{padding:52px 62px 38px;width:2048px}
 .sheethead{display:flex;justify-content:space-between;font:29px Georgia;letter-spacing:-.02em;color:#116457;margin-bottom:25px}
 .sheethead span{font:500 19px Mono;letter-spacing:.015em}
 .lead{border-top:1px solid #c9c1b6;display:flex;align-items:baseline;justify-content:space-between;padding:27px 0 35px}
 h1{font-size:62px}h2{font:550 26px Geist;letter-spacing:-.018em;margin:19px 0 3px}
 p{font-size:21px}
 .gallery{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:38px 44px}
 article img{display:block;width:100%;height:auto;border-radius:12px}
 .pair>div{display:grid;grid-template-columns:1fr 1fr;gap:8px}
 figcaption{font-size:17px;padding:4px 11px;top:10px;left:10px}
 figure+figure figcaption{background:#116457;color:white}
 footer{margin:38px 0 0;padding:24px 0 0;width:100%;font-size:19px}
 footer b{color:#116457;font-weight:510}
 </style></head><body>
 <div class="sheethead">Inside the Piano <span>PIANO À QUEUE　 /　 DO4　 /　 ${part} SUR 02</span></div>
 <div class="lead"><h1>${headline}</h1><p>${sub}</p></div>
 <div class="gallery">${content.join("")}</div>
 <footer><span><b>Sourceae</b>　 ·　 Étude locale en revue　 ·　 Rendus procéduraux du 23 décembre 2026</span><span>Mesures du modèle, sans relevé de mécanique du Yamaha GB1K</span></footer>
 </body></html>`;
}
await put(
  "planche.html",
  sheet(
    "01",
    "Une touche dans le piano D",
    "Do4 · MIDI 60　 /　 Trois cordes d’acier　 /　 Une seule attaque",
    [
      cover(
        "dkghost",
        1,
        "Sous le pupitre",
        "La caisse est estompée. La mécanique conserve sa position réelle dans D.",
      ),
      cover(
        "dkchain",
        1,
        "À l’instant de la frappe",
        "La touche est enfoncée de 10,1 mm. L’étouffoir est levé de 5,86 mm.",
      ),
      pair(
        "dkextract",
        "Une transmission complète",
        "Le témoin isole les pièces de Do4 présentes dans D avant l’étude.",
      ),
      pair(
        "dkfront",
        "Le départ du geste",
        "Seul le Do4 descend, juste à gauche du groupe de deux touches noires.",
      ),
      pair(
        "dkprofile",
        "De profil",
        "Le marteau monte tandis que le feutre de l’étouffoir libère les cordes.",
      ),
      pair(
        "dklength",
        "Jusqu’au chevalet de table",
        "Les trois brins de l’unisson restent fixés à leurs deux appuis.",
      ),
    ],
  ),
);
await put(
  "details.html",
  sheet(
    "02",
    "Les contacts de la mécanique",
    "Chaque paire conserve la même caméra　 /　 Les distances sont exprimées en millimètres",
    [
      pair(
        "dkbalance",
        "01　Le pilote soulève le chevalet",
        "La tête de la vis reste sous le talon du chevalet pendant la bascule.",
      ),
      pair(
        "dkescape",
        "02　Le bâton s’échappe",
        "Le bâton quitte le rouleau avant le contact avec les cordes.",
      ),
      pair(
        "dkstrike",
        "03　Le marteau frappe",
        "Le marteau parcourt les derniers 1,35 mm sans la poussée du bâton.",
      ),
      pair(
        "dkcheck",
        "04　L’attrape reçoit le marteau",
        "L’attrape retient la queue. La couronne revient à 15 mm des cordes.",
      ),
      pair(
        "dkreturn",
        "05　Le mécanisme se réarme",
        "La fourche soutient le rouleau. Le bâton amorce son retour.",
      ),
      pair(
        "dkmute",
        "06　Le son s’éteint",
        "Le feutre se repose sur les cordes. Le moteur audio relâche le Do4.",
      ),
    ],
  ),
);
await put("review-info.js", `window.filmInfo=${JSON.stringify(summary)}\n`);
console.log(
  data.build,
  summary.vFrames,
  summary.cues,
  summary.duration,
  output.length,
);
