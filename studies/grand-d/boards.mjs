import assert from "node:assert/strict";
import {
  copyFile,
  readdir,
  readFile,
  realpath,
  writeFile,
} from "node:fs/promises";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { identical } from "./browser.mjs";

process.umask(0o077);
const [proof, extra, demo, folder] = process.argv.slice(2);
const work = await realpath(folder),
  root = fileURLToPath(new URL("../../", import.meta.url));
assert(
  relative(root, work).startsWith(".."),
  "Store the private board outside Git",
);
const templates = fileURLToPath(new URL("./review/", import.meta.url));
const data = async (dir, file) =>
  JSON.parse(await readFile(join(dir, file), "utf8"));
const read = (file) => readFile(join(templates, file), "utf8");
const write = (file, content) =>
  writeFile(join(work, file), content, { mode: 0o600 });
const base = await data(proof, "captures.json"),
  more = await data(extra, "extras.json");
assert(!base.errors.length && !more.errors.length);
assert.equal((await data(proof, "witness.json")).length, 19);
const labels = {
  gb300: [
    "Couvercle ouvert à 27,8°",
    "Suivre le bord du couvercle, la béquille et le contour de la joue droite. La roulette du pied aigu se trouve très près du bord inférieur dans les deux images.",
    "Le galbe reste un peu plus plein à droite. Les pédales sont nues. Le parquet, les cloisons et les sources lumineuses sont construits en 3D.",
  ],
  gb306: [
    "Le retour du clavier",
    "Le grand couvercle et le cylindre sont fermés. Comparer la joue gauche et la courbe du cylindre au-dessus du clavier.",
    "Les axes sont un peu plus longs sur D. La pièce voisine et son mobilier ne sont pas modélisés.",
  ],
  gb307: [
    "Reflets dans le couvercle fermé",
    "Le reflet du plafond, les lignes de la cloison et l’éclairage se déplacent dès la rotation. Les deux lames de la charnière se replient dans le joint. La lumière sur la laque reste plus diffuse sur D.",
    "Le décor est estimé. La patine du vernis et le désordre de la salle restent absents.",
  ],
  gb308: [
    "Profil du côté aigu",
    "Comparer le décrochement du sommier, le cintre et l’alignement du pied arrière. La courbure et les reflets du rideau restent plus réguliers sur D.",
    "Les écarts de l’arrière-plan ne sont pas compris dans les distances entre les repères du piano.",
  ],
  gb302: [
    "Le clavier dans le cylindre",
    "Examiner les dièses, le filet de feutre et la seconde image comprimée dans la moulure. Les pointages suivent les nez des dièses et la ligne de fond du clavier.",
    "L’inscription Sourceae est originale. Le blanc de la photo sature davantage et les reflets du sol sont plus irréguliers.",
  ],
  gb305: [
    "La lyre et ses trois pédales",
    "Regarder les montants, la moulure supérieure et les attaches. Les sachets qui enveloppent les pédales sur le cliché limitent le pointage des extrémités.",
    "Laiton plus chaud sur D. Le parquet est reconstruit par lames. Sa brillance et ses marques d’usage diffèrent du cliché.",
  ],
  gb304: [
    "Intérieur · rapprochement indicatif",
    "La fourche en fonte, les étouffoirs et l’arête du couvercle donnent les repères principaux. La deuxième ouïe reste décalée. Les ancrages, le croisement des basses et les supports du pupitre suivent une autre géométrie.",
    "Les 212 fils, le croisement des nappes et la coupure des registres suivent le laboratoire. La rosace sur la table est un dessin original. La vue ne permet pas de déduire le plan de cordes Yamaha.",
  ],
};
const notes = {
  photoopen:
    "La hauteur de l’instrument ouvert diminue. La ligne des épaules, les reflets du pupitre et l’appui de la lyre se lisent séparément.",
  photoclosed:
    "Regarder le reflet des grandes sources et la transition entre les deux volets. Le clavier reste visible dans cette paire historique.",
  photokeys:
    "Les dièses ont une face inclinée et une arête arrondie. La position du cylindre change la profondeur de l’image réfléchie.",
  photostrings:
    "Le chevalet, les deux nappes et les étouffoirs conservent le plan pédagogique. La courbure et les raccords du cadre sont repris.",
  photopins:
    "Comparer les rangées de chevilles, laiteuses ou plus sombres selon l’angle, et la zone de pression du feutre.",
  photocopper:
    "La gaine de cuivre s’arrête avant le chevalet. L’âme nue passe entre les pointes puis tourne autour de l’attache.",
  photolyre:
    "Comparer le profil de chaque pédale, les logements garnis de feutre et le reflet des becs sur la lyre.",
  photowheel:
    "Le déplacement du pied place la roulette D près du bord droit. La paire « Sabot et roulette » donne davantage de marge.",
  photohinge:
    "Les deux éléments fixes et mobiles gardent le même axe lors de l’ouverture. Repérer le raccord sous le débord de la laque.",
  photoside:
    "L’écart d’angle du couvercle reste visible en profil. Le panneau ne change pas d’échelle entre les deux vues.",
  phototop:
    "Couvercle, pupitre et béquille déposés. Le tracé de la ceinture et les branches du cadre suivent la nouvelle implantation.",
  photofront:
    "Le reflet près du clavier et la position des pieds changent. La caméra est restée en place.",
  phototurn:
    "Suivre la source latérale sur le galbe et les joues. Le film permet d’évaluer le déplacement des reflets.",
  photoback:
    "L’éclairage du plateau fermé sur lui-même est plus sombre sous cet angle. Les valeurs de noir restent une réserve.",
  photolens:
    "La perspective est commune. Les points d’appui au sol permettent de juger les écarts de position.",
  photorecital:
    "Comparer le relief des dièses et le reflet des touches dans la laque.",
  photopc:
    "Le menu de D ouvre les sept angles photographiques et les neuf cadrages de détail. Les dimensions du canevas restent les mêmes.",
  phototablet:
    "Tablette paysage simulée sur le Mac. Les gestes de rotation et de pincement ont été exercés dans Chrome.",
  photophone:
    "Téléphone simulé sur le Mac. La hauteur du canevas historique est conservée malgré le changement de barre d’outils.",
  phototouches:
    "Observer la couronne des dièses et la douceur du raccord entre face, épaulement et dessus de la touche.",
  photofeutre:
    "La couche rouge, les patins en laine claire et les bois des étouffoirs ont des réponses différentes à la lumière.",
  photonervure:
    "La diagonale et son renfort forment une seule pièce. Contrôler le raccord au passage au-dessus des basses.",
  photofonte:
    "Les ouïes sont percées, avec lèvres arrondies. Les vis hexagonales ont une tête fendue et une portée moulée.",
  photoattaches:
    "Le fil d’acier change de pente sur la pointe du chevalet, contourne l’attache et se referme sur lui-même en une torsade.",
  photospires:
    "Les tours sont géométriques aux deux extrémités. Le corps du fil prolonge l’hélice avec des normales filtrées.",
  phototable:
    "Comparer les veines sous les cordes et les variations d’aspect de la table. Le transfert Sourceae est original.",
  photosocle:
    "Le raccord courbe de la console se poursuit dans le pied fuselé. Le sabot métallique précède la fourche.",
  photoroulette:
    "Le déplacement de l’axe et l’orientation du sabot sont visibles sur ce cadre élargi.",
};
const photos = [],
  compare = [];
function url(image) {
  const u = new URLSearchParams(image.query);
  u.delete("capture");
  return `/?${u.toString()}`;
}
for (const pack of [base, more]) {
  for (const record of pack.series) {
    const { id, view, label, images } = record;
    const c = images.find((i) => i.version === "C"),
      d = images.find((i) => i.version === "D");
    identical(c.pose, d.pose, "Cannot pair different cameras");
    const dir = pack === base ? proof : extra;
    for (const i of images)
      await copyFile(join(dir, i.path), join(work, i.path));
    const s = images.find((i) => i.version === "D-studio");
    const [width, height] = new URLSearchParams(c.query).has("capture")
      ? c.pose.buffer
      : [
          record.device.width * record.device.dpr,
          record.device.height * record.device.dpr,
        ];
    if (labels[view]) {
      const [title, note, detail] = labels[view],
        survey = more.survey.find((i) => i.id === view);
      photos.push({
        width,
        height,
        view,
        label,
        demo: url(d),
        studioUrl: url(s),
        studio: s.path,
        left: `https://toyo-piano.com/wp-content/uploads/${view.slice(2)}.jpg`,
        right: d.path,
        title,
        note,
        detail,
        survey,
      });
    }
    const match = s || d;
    const baseId = pack === base ? "photoc" : "photocangles";
    // The existing private registry freezes the 19 historical split views.
    // The complementary reader enables the 16 newly verified lenses.
    const port = pack === base ? 5611 : 5613;
    const comparisonId = pack === base ? id.slice(5) : view;
    const timelineId = s ? `studio${view}` : id;
    compare.push({
      width,
      height,
      view: comparisonId,
      label,
      demo: url(match),
      left: c.path,
      right: match.path,
      title: label,
      note:
        notes[id] ||
        "Même perspective que le cliché Toyo Piano. Le fond de studio est conservé sur les deux versions.",
      detail: s
        ? c.state === "ferme"
          ? "Pour ces trois cadrages, D abaisse aussi le cylindre. C garde son clavier visible."
          : "Le mode GB1K et D donne accès à la photo et au rendu dans la salle."
        : "",
      pose: { ouvert: "Ouvert", ferme: "Fermé", atelier: "Atelier" }[d.state],
      lens:
        new URLSearchParams(c.query).get("optique") === "photo"
          ? "Perspective"
          : "Orthographique",
      timeline: `http://127.0.0.1:${port}/?a=${baseId}&b=photod&vue=${timelineId}&part=50`,
    });
  }
}
assert.equal(photos.length, 7);
assert.equal(compare.length, 35);
const fonts = await readdir(join(demo, "assets"));
const font = (prefix) =>
  `/assets/${fonts.find((name) => name.startsWith(prefix))}`;
await write(
  "atlas.js",
  `window.atlas=${JSON.stringify({ photos, compare })}\n`,
);
await write(
  "board.css",
  (await read("board.css"))
    .replace("__sans__", font("Geist-"))
    .replace("__mono__", font("GeistMono-")),
);
await write("board.js", await read("board.js"));
const template = await read("board.html");
for (const [file, mode, title] of [
  ["planche", "photo", "Photographies du GB1K et rendu D"],
  ["comparaison", "cd", "C et D à caméra identique"],
]) {
  await write(
    `${file}.html`,
    template.replace("__mode__", mode).replace("__title__", title),
  );
}
console.log("7 reference links and 35 paired cameras");
