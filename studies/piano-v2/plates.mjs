import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { destination, home, launch, save } from "./browser.mjs";

const dir = await destination();
const gallery = process.env.PIANO_REVIEW;
const data = await readFile(join(gallery, "data.js"), "utf8");
const { sets, instants } = JSON.parse(
  data.slice("window.pianoReport=".length).trim().slice(0, -1),
);
const { phases, report } = JSON.parse(
  await readFile(
    join(
      process.env.PIANO_RUNS_DIR,
      `${process.env.PIANO_PREFIX || "final"}-screens`,
      "report.json",
    ),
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
  .artboard .focus{aspect-ratio:4/3;background:#f0ebdf;box-shadow:0 0 0 1px #cabda8;border:0}
  .fibre .focus{height:526px}
  .fibre .focus img{width:1600px;height:1200px}
  .artboard h2{justify-content:space-between;font-size:30px}
  .artboard h2 b{font-size:20px}
  .artboard h2 i{font:500 19px/1.3 Mono,monospace;font-style:normal;color:#765021}
  .source{display:grid;grid-template-columns:1fr 1.65fr;gap:46px;color:#43372d}
  .source strong{font:580 27px/1.5 Source,serif;color:#241d16;letter-spacing:-.02em}
  .source span{display:block;font:480 21px/1.44 Geist,sans-serif}
  .source .file{font:500 16px/1.47 Mono,monospace;overflow-wrap:anywhere}
  .footer {align-items:baseline;gap:28px}
  .footer small:first-child{display:block;flex:1}
  .note{font-size:18px;margin-top:8px;line-height:1.55;display:flex;justify-content:space-between}
  .summary{font-size:22px;display:grid;gap:6px;grid-template-columns:1fr 1fr}
  .summary b{display:block;margin-bottom:3px}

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
    "V2.1",
    i ? "Comprendre · étude validée" : "Observer · étude validée",
    `before-${id}`,
  ),
  screen("V2.1.1", i ? "Comprendre · validée" : "Observer · validée", id),
]);
const matching = [
  ["dkextract", "Mécanique isolée"],
  ["dkescape", "Bâton et rouleau"],
  ["dkstrike", "Feutre et cordes"],
  ["dkmute", "Étouffoir en appui"],
].flatMap(([id, title]) =>
  ["A", "B"].map((kind, j) =>
    flat(["V2.1", "V2.1.1"][j], title, `${kind}-${id}`, "match"),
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
 <body><header><strong>Inside the Piano</strong><b>V2.1.1 · Étude privée · Planche ${code}</b></header>
 <h1>${clean(title)}</h1><p>${intro}</p>
 <main style="grid-template-columns:repeat(${columns},1fr)">${rows.join("")}</main>
 <footer class="footer"><small>${note}</small><small>Validée · Do4</small></footer></body></html>`;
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
    if (!url.startsWith(route) || !/^[-\w]+\.(?:png|css|jpg)$/.test(file)) {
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
      native: [...document.querySelectorAll(".fibre img")].every(
        (i) =>
          i.naturalWidth === i.width &&
          i.naturalHeight === i.height &&
          i.parentElement.clientWidth === 900,
      ),
      fonts: [...document.fonts].map((f) => [f.family, f.status]),
    };
  });
  assert.equal(proof.width, width);
  assert(proof.native);
  assert.equal(proof.count, rows.length);
  assert(proof.fonts.every(([, status]) => status === "loaded"));
  const path = join(dir, `${id}.png`);
  await page.screenshot({ path, fullPage: true, scale: "css" });
  sheets[id] = { title, code, ...proof };
  console.log(id, width, proof.height);
  await page.close();
}
const clean = (text) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
function triptych(item, n, i) {
  return ["R", "A", "B"].map((kind, k) => {
    const photo = kind === "R";
    const [l, t, w, h] = n.crop;
    const pos = photo
      ? `width:${100 / w}%;left:${(-100 * l) / w}%;top:${(-100 * t) / h}%`
      : "top:0;left:0";
    const src = photo ? item.photo : n[kind];
    const title = ["Photographie", "V2.1 validée", "V2.1.1 validée"][k];
    const num = photo ? `${tag(i)} · ${n.label}` : `Champ de ${metric(n.w)} mm`;
    const delta = Math.max(...n.deltas.map((d) => d.err));
    const help = photo
      ? `${n.deltas.length === 1 ? "1 point de centrage" : `${n.deltas.length} repères`} · écart max. ${metric(delta)} % de la largeur`
      : "Do4 au repos · projection orthographique";
    return `<figure class="artboard"><h2><b>${num}</b>${title}<i>×${metric(photo ? n.ratio : n.ratio3d)}</i></h2>
  <div class="focus"><img alt="" src="${src}" style="${pos}"></div>
  <p class="note"><span>${help}</span><span>${photo ? "" : "1 600 × 1 200"}</span></p></figure>`;
  });
}
try {
  for (const s of sets) {
    const first = s.levels[0];
    const rows = s.levels.flatMap((n, i) => triptych(s, n, i));
    const intro = `<span class="summary"><span><b>${clean(s.model)}</b>${clean(s.watch)}</span><span><b>Écarts à la photo</b>${clean(s.difference)}</span></span>`;
    const source = `<span class="source"><span><strong>${clean(s.credit)}</strong>
     <span>Recadrage et agrandissement. Les extraits conservent la licence de la photographie.</span>
     <span class="file">${clean(s.terms || "Domaine public · déclaration de l’auteur")}</span>
     </span><span><strong>${clean(s.title)}</strong><span class="file">${clean(s.source)}</span>
     <span>3D · azimut ${first.az}° · élévation ${first.el}° · même caméra par ligne. Le rapprochement photographique reste approximatif.</span>
     </span></span>`;
    await plate(`planche-${s.id}`, 2340, 3, s.topic, intro, rows, source);
  }
  const rows = instants.flatMap((s) =>
    [s.A, s.B].map(
      (p, j) =>
        `<figure class="match"><h2><b>${j ? "V2.1.1" : "V2.1"} · ${s.ms} ms</b>${s.title}</h2><img alt="" src="${p.path}"><p class="note"><span>Touche ↓ ${metric(p.travel)} mm</span><span>Marteau ↕ ${metric(Math.max(0, p.gap))} mm</span><span>Levée ↑ ${metric(p.lifter)} mm</span></p></figure>`,
    ),
  );
  await plate(
    "reglages",
    1840,
    2,
    "L’étouffoir et le marteau",
    "Une caméra fixe suit cinq instants du geste simulé. Le départ de levée à 23 mm des cordes correspond à 4,02 mm à l’avant de la touche.",
    rows,
    "Modèle du Do4 · Temps et dimensions calculés · Repères du manuel de réglage Kawai, p. 13, 15, 17, 20 et 24.",
  );
  await plate(
    "parcours",
    2140,
    2,
    "Du piano entier au geste du Do4",
    "Quatre moments du premier parcours. Les vues montrent l’interface réellement manipulée.",
    action,
    "PC · 1 440 × 900 · Captures de l’interface V2.1.1",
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
    2180,
    2,
    "V2.1 et V2.1.1 à caméra identique",
    "Les deux colonnes conservent le même point de vue et la même phase. Les réglages du marteau et de l’étouffoir sont identiques.",
    matching,
    "Projection orthographique · Cible, zoom et orientation vérifiées pour chaque ligne",
  );
  await plate(
    "interface",
    2140,
    2,
    "Ivoire & Papier dans la V2.1.1",
    "V2.1 à gauche, V2.1.1 à droite. La frise suit les huit phases du geste. L’horloge indique le temps simulé.",
    designs,
    "PC · 1 440 × 900 · DPR 1 · Même fenêtre et même étape",
  );
  const grains = [
    ["head-noyau", "Couronne et sous-feutre", 387, 94],
    ["levers-rouleau", "Cuir du rouleau et insert", 373, 194],
    ["levers-axe", "Sens du fil à l’assemblage", 367, 525],
    ["etouffoir-contact", "Entailles des trois cordes", 306, 527],
  ].flatMap(([stem, title, x, y]) =>
    ["A", "B"].map(
      (key) =>
        `<figure class="fibre"><h2><b>${key === "A" ? "V2.1" : "V2.1.1"}</b>${title}</h2><div class="focus"><img alt="" src="${key}-${stem}.png" style="left:-${x}px;top:-${y}px"></div></figure>`,
    ),
  );
  await plate(
    "matieres",
    1946,
    2,
    "Le bois, la laine et le cuir",
    "Extraits de 900 × 524 pixels, à taille native. Affichez la planche à 100 % pour examiner les fibres et leurs ombres.",
    grains,
    "Même caméra et mêmes réglages · Do4 au repos · Rendus indépendants des photographies",
  );
  assert.deepEqual(errors, []);
  await save(dir, "plates.json", { sheets, errors });
} finally {
  await browser.close();
}
