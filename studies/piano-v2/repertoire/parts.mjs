import { lastMeasure, nameOf, speeds } from "./cursor.mjs";

export const angles = { e: "Piano entier", c: "Au clavier", d: "Mécanique" };
const paths = {
  left: '<path d="m15 5-7 7 7 7"/>',
  right: '<path d="m9 5 7 7-7 7"/>',
  next: '<path d="m6 5 10 7-10 7zM18 5v14"/>',
  prev: '<path d="m18 5-10 7 10 7zM6 5v14"/>',
  start: '<path d="M7 4.8 19 12 7 19.2Z" fill="currentColor"/>',
  pause:
    '<path d="M7 5h3v14H7zM14 5h3v14h-3z" fill="currentColor" stroke="none"/>',
  reset: '<path d="M3 11a9 9 0 1 1 3 8M3 4v7h7"/>',
  eye: '<path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  hide: '<path d="M3 3l18 18M9 5a11 11 0 0 1 13 7 17 17 0 0 1-3 4m-3 2Q8 21 2 12l3-4M10 10a3 3 0 0 0 4 4"/>',
  exit: '<path d="M3 8h5V3m8 0v5h5m0 8h-5v5M8 21v-5H3"/>',
  close: '<path d="M6 6l12 12M6 18 18 6"/>',
  book: '<path d="M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14"/>',
  range: '<path d="M6 4H3v16h3M18 4h3v16h-3M7 12h10M7 9v6m10-6v6"/>',
  repeat:
    '<path d="M3 10V8c0-2 1-3 3-3h14m-4-3 4 3-4 3M21 14v2c0 2-1 3-3 3H4m4-3-4 3 4 3"/>',
  camera: '<path d="M3 7h4l2-3h6l2 3h4v13H3Z"/><circle cx="12" cy="13" r="4"/>',
  scope:
    '<circle cx="12" cy="12" r="7"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/><circle cx="12" cy="12" r="1"/>',
  down: '<path d="m5 9 7 7 7-7"/>',
  grid: '<path d="M3 3h6v6H3zM15 3h6v6h-6zM3 15h6v6H3zM15 15h6v6h-6z"/>',
  score: '<path d="M4 5h16M4 19h16M9 3v18m6-18v18M4 12h16"/>',
};
export const icon = (key) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${paths[key]}</svg>`;
const tool = (id, glyph, label) =>
  `<button type="button" class="icon" id="${id}" title="${label}" aria-label="${label}">${icon(glyph)}</button>`;
const options = Array.from(
  { length: lastMeasure + 1 },
  (_, n) => `<option value="${n}">${n || "Levée"}</option>`,
).join("");
const close = `<form method="dialog"><button class="icon" aria-label="Fermer">${icon("close")}</button></form>`;

export const top = `
<div id="subnav">
  <div class="branches" role="group" aria-label="Activité dans Jouer">
    <button id="free">Jeu libre</button><button id="library">Répertoire</button>
  </div>
  <label class="compact-camera">
    <select id="angle" aria-label="Point de vue du piano">
      ${Object.entries(angles)
        .map(([v, name]) => `<option value="${v}">${name}</option>`)
        .join("")}
    </select>
    ${icon("down")}
  </label>
  <div class="lenses" role="group" aria-label="Mode d’observation">
    <button id="contemplation">Contemplation</button><button id="analyse">Analyse</button>
    <label class="compact-view"><select id="approach" aria-label="Mode d’observation"><option value="contemplation">Contemplation</option><option value="analyse">Analyse</option></select>${icon("down")}</label>
  </div>
  <div class="actions">
    ${tool("plain", "hide", "Masquer les commandes")}
    ${tool("shrink", "exit", "Quitter le plein écran")}
  </div>
</div>
${tool("reveal", "eye", "Afficher les commandes")}
`;

export const dialogs = `
<dialog id="record" aria-labelledby="record-title">
  ${close}
  <h2 id="record-title">Exercices synthétiques originaux</h2>
  <h3>Accords et pédale</h3><p>Observez les cinq marteaux puis levez les yeux vers les étouffoirs. La pédale forte prolonge le son après le retour des touches.</p>
  <h3>Répétitions</h3><p>Douze frappes du do central par mesure. Ralentissez pour suivre le retour du marteau.</p>
  <p>La lecture active le son. Changez de vue pendant la lecture. Sélectionner une mesure ou revenir au programme met en pause. Au clavier, utilisez les flèches dans l’index puis Entrée. Échap suspend la lecture. Espace sur le bouton de lecture la reprend.</p>
  <p class="credit">Salamander Grand Piano V3 · Alexander Holm, édition de kinwie, CC BY 3.0.</p>
  <p>En vue Piano entier, faites glisser pour tourner ou utilisez les flèches sur le piano. Pincez ou utilisez + et − pour zoomer. Échap réaffiche les commandes.</p>
  <form method="dialog"><button class="primary">Retour au piano</button></form>
</dialog>
<dialog id="excerpt" aria-labelledby="excerpt-title">
  ${close}
  <h2 id="excerpt-title">Choisir un passage</h2>
  <p>Le début et la fin sont inclus. La lecture reste en pause.</p>
  <form id="bounds">
    <div class="picks">
      <label>Début<select id="from">${options}</select></label>
      <label>Fin<select id="to">${options}</select></label>
    </div>
    <button id="single" type="button"></button>
    <label class="loop-field"><input type="checkbox" id="loop"> Répéter ce passage</label>
    <p id="issue" role="alert"></p>
    <div class="resolve"><button id="entire" type="button">Tout l’exercice</button><button type="submit" class="primary">Appliquer</button></div>
  </form>
</dialog>`;

const intro = `<div class="work">
  <div class="flourish" aria-hidden="true"></div>
  <div><h1></h1>
    <p class="author">Exercice synthétique original</p>
    <p class="opus">120 bpm <span>·</span> <i>4/4</i></p>
  </div>
  <button data-record aria-label="Guide des exercices et crédits" title="Guide des exercices et crédits">${icon("book")}<span>Guide</span></button>
</div>`;
const camera = `<div class="cameras" role="group" aria-label="Point de vue du piano">
  ${Object.entries(angles)
    .map(([key, title]) => `<button data-camera="${key}">${title}</button>`)
    .join("")}
</div>`;
const focus = `<section class="study" aria-label="Mécanique en direct">
  <div class="pose-title"><h2>État du piano</h2>
  <button id="marks" aria-label="Afficher les repères mécaniques" title="Repères mécaniques">${icon("scope")}<span>Repères</span></button></div>
  <div id="explain"><span id="held"></span><span id="forte"></span></div>
</section>`;
const ruler = `<div class="position">
  <div class="line"><div class="ticks" aria-hidden="true">${Array.from({ length: lastMeasure + 1 }, (_, i) => `<i>${i === 0 ? "L" : i === 1 || i % 5 === 0 ? i : ""}</i>`).join("")}</div>
    <input id="seek" aria-label="Mesure courante" type="range" min="0" max="${lastMeasure}" step="1">
  </div>
</div>`;
const transport = `<div class="transport" role="group" aria-label="Lecture sonore">
  <div class="stepping">
    ${tool("previous", "prev", "Mesure précédente")}
    ${tool("run", "start", "Lire avec son")}
    ${tool("next-measure", "next", "Mesure suivante")}
  </div>
  <div class="current"><output id="measure" aria-live="off"></output><span id="round"></span><div class="phase" aria-hidden="true"><div id="progress"></div></div></div>
  ${ruler}
  <div class="tools-rep">
    <label class="speed"><select id="rate" aria-label="Vitesse de lecture">${speeds.map((x) => `<option value="${x}">${String(x).replace(".", ",")}×</option>`).join("")}</select>${icon("down")}</label>
    <button id="pass" aria-haspopup="dialog" title="Choisir un passage">${icon("range")}${icon("repeat")}<span>Passage</span></button>
    ${tool("again", "repeat", "Répéter le passage")}
    ${tool("rewind", "reset", "Revenir au début du passage")}
  </div>
</div>`;
const grid = `<section class="index" aria-label="Index des mesures">
  <div class="index-heading"><h2>Mesures</h2><button data-measure="0">Levée</button></div>
  <div class="numbers" role="group" aria-label="Accès direct aux mesures">
    ${Array.from({ length: lastMeasure }, (_, i) => `<button aria-label="${nameOf(i + 1)}" data-measure="${i + 1}">${i + 1}</button>`).join("")}
  </div>
  <p class="reference"><span id="mark"></span><span id="extent"></span></p>
</section>`;

export function composition(variant) {
  const stage = '<div class="stage-slot"></div>';
  if (variant === "programme")
    return `<aside class="programme">${intro}${focus}</aside><section class="plate" aria-label="Piano">${stage}${camera}</section>${transport}`;
  if (variant === "scene")
    return `<section class="theatre" aria-label="Scène">${stage}<div class="caption">${intro}${camera}</div>${transport}</section>${focus}`;
  return `<section class="desk" aria-label="Pupitre">${intro}${stage}${camera}${focus}</section><aside class="book">${grid}${transport}</aside>`;
}
