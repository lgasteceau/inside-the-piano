import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { destination, home, launch, save } from "./browser.mjs";

const dir = await destination();
const gallery = process.env.PIANO_REVIEW;
const { phases, report } = JSON.parse(
  await readFile(
    join(process.env.PIANO_RUNS_DIR, "final-screens", "report.json"),
  ),
);
const browser = await launch(),
  errors = [],
  sheets = {};
const tag = (i) => String(i + 1).padStart(2, "0");
const metric = (x) => x.toFixed(2).replace(".", ",");
const layout = `
  *{box-sizing:border-box;margin:0}
  body{color:#221c18;background:linear-gradient(124deg,#f5eddd,#fffdf8 53%,#f6efe0);font:500 22px/1.38 Geist,sans-serif;padding:44px 60px 28px}
  header,footer,h2{display:flex;align-items:baseline;gap:23px}
  footer,header{justify-content:space-between}
  header{border-bottom:2px solid #bba076;padding-bottom:15px}
  b,.metrics,footer small{font:500 20px/1.35 Mono,monospace;color:#795022}
  header strong{font:580 35px Source,serif;letter-spacing:-.049em}
  header strong::before{content:"◆";color:#95332e;margin-right:13px;font-size:26px}
  h1{font:540 68px/1.05 Source,serif;letter-spacing:-.05em;margin:28px 0 11px}
  main{display:grid;gap:28px 22px}
  p{color:#655749;font-size:23px}
  body>p{margin:0 0 32px}
  h2{font:575 31px/1.14 Source,serif;letter-spacing:-.035em;margin:0 0 10px;gap:14px}
  h2 b{color:#95332e;font-size:22px}
  figure{min-width:0}
  img{width:100%;display:block}
  figure>img,.focus{border:1px solid #d5c6ab}
  .focus{position:relative;overflow:hidden}
  .focus img{position:absolute;height:auto;max-width:none}
  .metrics{font-size:19px;border-top:1px solid #c7b598;padding-top:12px}
  .step p{margin:12px 0 14px;min-height:64px;color:#31271f;font-size:21px;text-wrap:pretty}
  .step h2{font-size:32px}
  .step{margin-bottom:5px}
  .match h2{font:590 25px/1.24 Geist,sans-serif;letter-spacing:-.02em}
  footer{margin-top:27px;padding-top:15px;border-top:1px solid #bba076}
  footer small{font-size:17px}
`;
const flat = (code, title, path, kind = "") =>
  `<figure class="${kind}"><h2><b>${code}</b>${title}</h2><img alt="" src="${path}.png"></figure>`;
const screen = (code, title, path) => flat(code, title, `screen-${path}`);
function focus(id) {
  const screen = report[id];
  const [x, y, w, h] = screen.rects[".stage"];
  // Keep the frame of the real stage. Exclude the masthead rule's tips.
  const dy = 5;
  return `<div class="focus" style="aspect-ratio:${w}/${h - dy}"><img alt="" src="screen-${id}.png" style="width:${(100 * screen.device.width) / w}%;top:${(-100 * (y + dy)) / (h - dy)}%;left:${(-100 * x) / w}%"></div>`;
}
const hints = [
  "Le bâton est sous le rouleau. L’étouffoir repose sur les cordes.",
  "Le pilote soulève le chevalet de mécanique. Le marteau monte.",
  "Le bâton se dérobe. Le marteau termine sa course librement.",
  "Le feutre atteint les trois cordes. Le Do4 commence à sonner.",
  "L’attrape reçoit la queue du marteau après le rebond.",
  "Le marteau reste à distance. Les cordes vibrent librement.",
  "Le levier de répétition soutient le rouleau. Le bâton se replace.",
  "L’étouffoir freine les cordes. La touche revient au repos.",
];
const stops = phases.map(([, name], i) => {
  const f = report[`m${i + 1}`];
  return `<figure class="step"><h2><b>${tag(i)}</b>${name}</h2>${focus(`m${i + 1}`)}<p>${hints[i]}</p><div class="metrics">Touche ↓ ${metric(f.travel)} mm · Écart ${metric(f.gap)} mm</div></figure>`;
});
const action = [
  screen("01", "Observer · choisir le clavier", "observer"),
  screen("02", "Comprendre · repérer l’échappement", "m3"),
  screen("03", "Détail · au contact des trois cordes", "d4"),
  screen("04", "Coupe · préparer une nouvelle frappe", "c7"),
];
const designs = ["observer", "m3"].flatMap((id, i) => [
  flat(
    "A + C",
    i ? "Comprendre · maquette" : "Observer · maquette",
    `art-${id}`,
  ),
  screen(
    "V2.0",
    i ? "Comprendre · mécanique 3D" : "Observer · piano manipulable",
    id,
  ),
]);
const matching = [
  ["photoopen", "Piano ouvert"],
  ["photokeys", "Clavier"],
  ["dkghost", "Au point de frappe"],
  ["dkextract", "Sous le pupitre"],
].flatMap(([id, title], i) =>
  ["D", "K", "V"].map((kind, j) =>
    flat(
      ["D", "Do4", "V2.0"][j],
      !j && i > 1 ? "Extrait du piano au repos" : title,
      `${kind}-${id}`,
      "match",
    ),
  ),
);
const details = [
  "Balancier et pilote",
  "Bâton et rouleau",
  "Frappe sous les cordes",
  "Queue du marteau et attrape",
  "Étouffoir levé",
  "Retour du bâton",
].map(
  (title, i) =>
    `<figure><h2><b>${tag(i)}</b>${title}</h2>${focus(["d2", "d3", "d4", "d5", "d6", "d7"][i])}</figure>`,
);
async function plate(id, width, columns, title, intro, rows, note) {
  const code = tag(Object.keys(sheets).length);
  const html = `<!doctype html><html lang="fr"><head><meta charset="UTF-8"><link rel="stylesheet" href="fonts.css"><style>${layout}</style></head>
 <body><header><strong>Inside the Piano</strong><b>V2.0 · Étude privée · Planche ${code}</b></header>
 <h1>${title}</h1><p>${intro}</p>
 <main style="grid-template-columns:repeat(${columns},1fr)">${rows.join("")}</main>
 <footer><small>${note}</small><small>En revue · Do4</small></footer></body></html>`;
  const page = await browser.newPage({
    viewport: { width, height: 200 },
    deviceScaleFactor: 1,
    locale: "fr-FR",
  });
  const route = `${home}review/`;
  await page.route("**/*", async (r) => {
    const url = r.request().url();
    if (url === `${route}board`)
      return r.fulfill({ contentType: "text/html; charset=utf-8", body: html });
    if (url.startsWith(`${home}assets/`) && url.endsWith(".woff2"))
      return r.continue();
    const file = url.slice(route.length);
    if (!url.startsWith(route) || !/^[-\w]+\.(?:png|css)$/.test(file)) {
      errors.push(url);
      return r.abort();
    }
    await r.fulfill({ path: join(gallery, file) });
  });
  await page.goto(`${route}board`);
  const proof = await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map((img) => img.decode()));
    return {
      width: document.body.scrollWidth,
      height: document.body.scrollHeight,
      count: document.images.length,
      fonts: [...document.fonts].map((f) => [f.family, f.status]),
    };
  });
  assert.equal(proof.width, width);
  assert.equal(proof.count, rows.length);
  assert(proof.fonts.every(([, status]) => status === "loaded"));
  const path = join(dir, `${id}.png`);
  await page.screenshot({ path, fullPage: true, scale: "css" });
  sheets[id] = { title, code, ...proof };
  console.log(id, width, proof.height);
  await page.close();
}
try {
  await plate(
    "parcours",
    2140,
    2,
    "Du piano entier au geste du Do4",
    "Quatre moments du premier parcours. Les vues montrent l’interface réellement manipulée.",
    action,
    "PC · 1 440 × 900 · Captures de l’interface V2.0",
  );
  await plate(
    "huit-phases",
    2496,
    4,
    "Un Do4 en huit phases",
    "Les distances proviennent du modèle. L’écart mesure la distance verticale entre le feutre du marteau et les cordes.",
    stops,
    "Même caméra · Arrêts pédagogiques de durées différentes · Pédales au repos",
  );
  await plate(
    "details",
    2200,
    3,
    "Les points de contact",
    "Les mêmes pièces en gros plan, du balancier à la remise en place du bâton d’échappement.",
    details,
    "Six extraits de la vue Détail · Mécanique isolée du Do4",
  );
  await plate(
    "comparaison",
    2220,
    3,
    "D, Do4 et V2.0 à caméra identique",
    "Le piano D est immobile. La même pose du Do4 est reprise dans la V2.0. Les deux dernières rangées montrent la caisse à l’échelle de l’action.",
    matching,
    "Projection orthographique · Cible, zoom et orientation vérifiées pour chaque ligne",
  );
  await plate(
    "interface",
    2140,
    2,
    "Ivoire & Papier dans la V2.0",
    "À gauche, la maquette validée. À droite, la même situation avec le piano et la mécanique générés en 3D.",
    designs,
    "PC · 1 440 × 900 · DPR 1 · Comparaison de mise en page, perspectives différentes",
  );
  assert.deepEqual(errors, []);
  await save(dir, "plates.json", { sheets, errors });
} finally {
  await browser.close();
}
