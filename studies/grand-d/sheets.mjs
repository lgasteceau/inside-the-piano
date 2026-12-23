import assert from "node:assert/strict";
import { realpath } from "node:fs/promises";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { home, launch } from "./browser.mjs";

// These plates contain only rendered assets. The true photographic comparison
// remains a separate network-dependent document with an original source link.
const target = await realpath(process.argv[2]);
assert(
  relative(
    fileURLToPath(new URL("../../", import.meta.url)),
    target,
  ).startsWith(".."),
);
const browser = await launch();
const pages = [
  [
    "volume",
    "Silhouette et laque",
    [
      [
        "open",
        "Couvercle ouvert",
        "Comparer le contour du pupitre et la jonction du couvercle.",
      ],
      [
        "closed",
        "Couvercle baissé",
        "Observer le passage des reflets sur les deux volets.",
      ],
      [
        "turn",
        "Rotation vers le côté aigu",
        "Suivre la lumière qui marque la courbe de la ceinture.",
      ],
      [
        "lyre",
        "Lyre et pédales",
        "Retrouver les trois becs dans la laque du boîtier.",
      ],
    ],
  ],
  [
    "detail",
    "Clavier et intérieur",
    [
      [
        "keys",
        "Clavier",
        "Les dièses se reflètent dans le cylindre et sa moulure.",
      ],
      [
        "strings",
        "Plan de cordes",
        "Le cadre conserve les deux nappes croisées du laboratoire.",
      ],
      [
        "fonte",
        "Fonte",
        "Observer les lèvres des ouïes et les têtes de vis fendues.",
      ],
      [
        "copper",
        "Cordes filées",
        "Suivre les attaches et les entailles du chevalet.",
      ],
    ],
  ],
  [
    "salle",
    "Sept vues de D",
    [
      ["gb300", "Trois quarts ouvert"],
      ["gb306", "Côté grave fermé"],
      ["gb307", "Couvercle et charnières"],
      ["gb308", "Côté aigu fermé"],
      ["gb302", "Clavier et reflets"],
      ["gb305", "Pédalier sans protections"],
      ["gb304", "Cadre intérieur · rapprochement indicatif"],
    ],
  ],
];
const errors = [];
try {
  const page = await browser.newPage({
    viewport: { width: 1200, height: 900 },
    deviceScaleFactor: 2,
    locale: "fr-FR",
  });
  await page.route("**/*", (route) =>
    route.request().url().startsWith(home) ? route.continue() : route.abort(),
  );
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("requestfailed", (request) => errors.push(request.url()));
  await page.goto(`${home}review/comparaison.html`);
  const pic = (v, view) => `<img alt="" src="photo${v}-${view}.png">`;
  for (const [id, title, shots] of pages) {
    const room = id === "salle";
    const body = shots
      .map(([view, name, tip], i) =>
        room
          ? `<figure><div><b>${view.slice(2)}</b>${name}</div>${pic("d", view)}</figure>`
          : `<section><div><b>0${i + 1}</b>${name}<span>${tip}</span></div><article>${pic("c", view)}${pic("d", view)}</article></section>`,
      )
      .join("");
    const story = room
      ? "Rendus procéduraux uniquement. La planche en ligne permet la comparaison avec les clichés du GB1K J3049585 chez Toyo Piano."
      : "Mêmes matrices de caméra dans chaque paire. Les éclairages, les matériaux et les géométries propres à chaque version sont conservés.";
    await page.setContent(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><base href="${home}review/"><link rel="icon" href="data:,"><link rel="stylesheet" href="board.css"><style>
   body{padding:42px 49px 26px;background:#fcfaf6}header{justify-content:space-between;padding-bottom:24px}h1{font-size:48px;letter-spacing:-.03em}
   header p{max-width:462px;font-size:15px;line-height:1.55;color:var(--muted);margin:0}small,b{font:500 13px/1.3 Mono;color:var(--warm)}
   img{width:100%;display:block;border-radius:4px}article,main{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
   section,figure{margin:0 0 7px}section div,figure div{display:flex;align-items:center;font-size:18px;font-weight:550;letter-spacing:-.03em;gap:12px;margin:17px 0 10px}
   span{margin-left:auto;font-size:14px;color:var(--muted);font-weight:400;letter-spacing:0}
   aside{font:500 14px Mono; text-transform:uppercase;letter-spacing:.07em;margin-top:22px; color:var(--warm)}
   main{row-gap:1px}figure:first-child{grid-column:1/-1}figure:first-child img{width:82%;margin:auto}
   footer{margin-top:24px;border-top:1px solid var(--line);font-size:12px}footer span{font-size:12px;text-transform:none}
   </style></head><body>
   <header><div><small>Inside the Piano  <i>/</i>  Étude privée</small><h1>${title}</h1></div><p>${story}</p></header>
   ${room ? `<main>${body}</main>` : `<aside><article><div>C <i>/</i> Témoin</div><div>D <i>/</i> Candidat</div></article></aside>${body}`}
   <footer>Sourceae <i>/</i> Three.js r188 <span>${home}review/${room ? "planche" : "comparaison"}.html</span></footer>
   </body></html>`);
    const h = await page.evaluate(async () => {
      await Promise.all([...document.images].map((i) => i.decode()));
      await document.fonts.ready;
      return document.documentElement.scrollHeight;
    });
    assert.deepEqual(errors, []);
    await page.screenshot({
      path: join(target, `${id}.jpg`),
      type: "jpeg",
      quality: 96,
      fullPage: true,
    });
    console.log(id, 2400, h * 2);
  }
} finally {
  await browser.close();
}
