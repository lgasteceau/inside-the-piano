const { sets, points, pairs, screens, phases, runs, environment, instants } =
  window.pianoReport;
const $ = (id) => document.getElementById(id);
const node = (tag, value) => {
  const el = document.createElement(tag);
  if (value !== undefined) el.textContent = value;
  return el;
};
const query = new URLSearchParams(location.search);
const numeric = (x, n = 1) =>
  Number.isFinite(x)
    ? x.toLocaleString("fr-FR", {
        minimumFractionDigits: n,
        maximumFractionDigits: n,
      })
    : "—";
const mm = (n) => `${numeric(n, 2)} mm`;
const ordered = (n) => String(n + 1).padStart(2, "0");
const set = (name, value) => {
  query.set(name, value);
  const url = new URL(location.href);
  url.search = query;
  history.replaceState(null, "", url);
};
function figure(badge, caption, src) {
  const f = node("figure");
  const label = node("figcaption");
  label.append(node("b", badge), caption);
  const pic = node("img");
  pic.alt = `${badge} · ${caption}`;
  pic.src = src;
  const link = node("a");
  link.href = src;
  link.target = "_blank";
  link.rel = "noreferrer";
  link.title = "Ouvrir la capture d’origine";
  link.append(pic);
  f.append(label, link);
  return f;
}
function options(select, items, current) {
  for (const [id, title] of items) {
    const o = node("option", title);
    o.value = id;
    select.add(o);
  }
  if (items.some(([id]) => current === id)) select.value = current;
}
const pressed = (button, on) => button.setAttribute("aria-pressed", String(on));
const observation = {
  levee:
    "Au seuil de levée, la touche a parcouru 4,02 mm. Comparez les ombres dans les trois entailles du feutre.",
  echappement:
    "Le bâton atteint la butée. Dans ce scénario, il reste deux millisecondes avant la frappe. Le marteau termine sa montée en vol libre.",
  frappe:
    "Le marteau atteint les trois cordes. L’étouffoir reste à distance dans les deux versions.",
  retour:
    "Le doigt a commencé à se relever. Le levier de répétition soutient le rouleau. Les cordes vibrent encore.",
  etouffement:
    "La touche repasse à 4,02 mm. Le feutre rejoint les trois cordes. La décroissance audio continue après ce contact.",
};
function showInstant(i) {
  const s = instants[i];
  for (const [j, b] of [...$("times").children].entries()) pressed(b, i === j);
  $("times").dataset.current = s.id;
  $("instant").textContent = observation[s.id];
  $("regulation").replaceChildren(
    ...[s.A, s.B].map((p, j) => {
      const f = figure(
        j ? "V2.1.1" : "V2.1",
        `Marteau à ${mm(Math.max(0, p.gap))} des cordes`,
        p.path,
      );
      const dl = node("dl");
      for (const [title, qty] of [
        ["Levée du feutre", p.lifter],
        ["Course de touche", p.travel],
      ]) {
        dl.append(node("dt", title), node("dd", mm(qty)));
      }
      const link = node("a", "Ouvrir cette caméra ↗");
      link.href = p.url;
      link.rel = "noreferrer";
      link.target = "_blank";
      f.append(dl, link);
      return f;
    }),
  );
  $("reg-live").href =
    `/?mode=comprendre&phase=${s.id}&plan=detail&detail=${s.id === "frappe" || s.id === "echappement" ? "strike" : "mute"}`;
  set("instant", s.id);
}
for (const [i, s] of instants.entries()) {
  const b = node("button");
  b.type = "button";
  b.append(
    node("b", `${s.ms} ms`),
    ["Levée", "Échappement", "Frappe", "Retour partiel", "Contact"][i],
  );
  b.onclick = () => showInstant(i);
  $("times").append(b);
}
function stop(i) {
  const [id, title] = phases[i];
  for (const [j, btn] of [...$("stops").children].entries())
    pressed(btn, i === j);
  const main = screens[`m${i + 1}`];
  const line = node("div");
  const cap = node(
    "p",
    `Phase ${ordered(i)} · ${mm(main.gap)} entre le marteau et les cordes`,
  );
  cap.className = "kicker";
  line.append(cap, node("h2", title));
  $("current").replaceChildren(line, node("p", main.text));
  $("lesson").replaceChildren(
    ...["m", "c", "d"].map((kind, j) =>
      figure(
        ordered(j),
        ["Mécanique", "Coupe", "Détail"][j],
        screens[kind + (i + 1)].path,
      ),
    ),
  );
  $("lesson-live").href = main.link;
  $("lesson-live").textContent = `Explorer · ${title} ↗`;
  $("stops").dataset.phase = id;
}
for (const [i, [id, title]] of phases.entries()) {
  const b = node("button");
  b.type = "button";
  b.title = title;
  b.append(
    node("b", ordered(i)),
    [
      "Repos",
      "Transmission",
      "Échappement",
      "Frappe",
      "Rebond",
      "Tenue",
      "Retour partiel",
      "Relâchement",
    ][i],
  );
  b.onclick = () => {
    stop(i);
    set("phase", id);
  };
  $("stops").append(b);
}
const select = $("pair");
options(
  select,
  pairs.map(({ id, label }) => [id, label]),
  query.get("paire") || "dkescape",
);

const grid = $("grid"),
  slider = $("slider");
function position() {
  $("plate").style.setProperty("--fraction", `${Number(slider.value) / 10}%`);
  const part = Number(slider.value);
  slider.setAttribute(
    "aria-valuetext",
    part < 5
      ? "V2.1.1 seule"
      : part > 995
        ? "V2.1 seule"
        : `V2.1 à gauche, V2.1.1 à droite, séparation à ${Math.round(part / 10)} pour cent`,
  );
}
slider.oninput = position;
function match() {
  const i = pairs.findIndex((p) => p.id === select.value);
  const item = pairs[i];
  const showBoth = grid.getAttribute("aria-pressed") === "true";
  $("plate").hidden = showBoth;
  $("lineup").hidden = !showBoth;
  $("badge").textContent = "V2.1";
  $("left").src = item.A;
  $("left").alt = `${item.label} · V2.1`;
  $("right").src = item.B;
  $("right").alt = `${item.label} · V2.1.1`;
  $("lineup").replaceChildren(
    figure("V2.1", "Étude validée", item.A),
    figure("V2.1.1", "Étude validée", item.B),
  );
  $("ordinal").textContent =
    `Vue ${ordered(i)} / ${pairs.length} · ${item.stop}`;
  $("subject").textContent = item.label;
  $("scope").textContent = item.identicalPixels
    ? "Les deux fichiers sont identiques."
    : "La mécanique conserve les mêmes réglages dans les deux versions. Les valeurs simulées ci-dessous leur sont communes.";
  const both = (key) => mm(item[key]);
  $("dimensions").replaceChildren(
    ...[
      ["Touche", both("travel")],
      ["Marteau", both("gap")],
      ["Levée", both("lifter")],
      ["Zoom", `${numeric(item.zoom)} px/m`],
    ].map(([label, value]) => {
      const line = node("div");
      line.append(node("dt", label), node("dd", value));
      return line;
    }),
  );
  $("live").href = item.link;
  $("original").href = item.reference.url;
  $("calibrated").href = item.calibrated;
  $("timeline").href = item.timeline;
  position();
}
select.onchange = () => {
  match();
  set("paire", select.value);
};
grid.onclick = () => {
  pressed(grid, grid.getAttribute("aria-pressed") !== "true");
  match();
};
const art = $("interface");
options(
  art,
  Object.entries(screens).map(([id, s]) => [id, `${s.layout} · ${s.title}`]),
  query.get("ecran"),
);
function drawDa() {
  const shot = screens[art.value];
  $("layouts").dataset.layout = shot.phone ? "mobile" : "other";
  $("layouts").replaceChildren(
    figure("V2.1", "Étude validée", shot.before),
    figure("V2.1.1", "Étude validée", shot.path),
  );
  $("da-live").href = shot.link;
  $("da-caption").textContent =
    `${shot.title} · ${shot.resolution} · DPR 1 · Même fenêtre, sans recadrage. ${shot.phone ? "Le bas de page se consulte par défilement." : ""}`;
}
art.onchange = () => {
  drawDa();
  set("ecran", art.value);
};
function link(text, href) {
  const el = node("a", text);
  el.href = href;
  el.rel = "noreferrer";
  el.target = "_blank";
  return el;
}
function attribution(item) {
  const box = node("p");
  box.append(link(item.title, item.source), node("br"), item.credit, " · ");
  if (item.terms) box.append(link("Licence", item.terms), " · ");
  box.append("Extrait recadré et agrandi.");
  return box;
}
const requested = query.get("photo") || "levers-rouleau";
const firstSet =
  sets.find((s) => s.levels.some((l) => l.id === requested)) || sets[0];
let tier = Math.max(
  0,
  firstSet.levels.findIndex((l) => l.id === requested),
);
const theme = $("theme"),
  glass = $("glass"),
  strip = $("strips"),
  restore = $("restore"),
  pins = $("pins");
options(
  theme,
  sets.map(({ id, topic }, i) => [id, `${ordered(i)}  ${topic}`]),
  firstSet.id,
);
for (const s of sets) {
  $("all-sheets").append(link(s.topic, `planche-${s.id}.png`));
  $("credits").append(attribution(s));
}
let x = 0,
  y = 0,
  prev;
function magnify(dx = 0, dy = 0) {
  const ratio = Number(glass.value) / 100;
  const limit = (ratio - 1) * 0.5;
  const constrain = (v) => Math.min(limit, Math.max(-limit, v));
  x = constrain(x + dx);
  y = constrain(y + dy);
  $("multiple").value = `×${numeric(ratio, 2)}`;
  glass.setAttribute("aria-valuetext", `${numeric(ratio, 2)} fois`);
  strip.style.setProperty("--glass", ratio);
  strip.style.setProperty("--dx", `${x * 100}%`);
  strip.style.setProperty("--dy", `${y * 100}%`);
  restore.disabled = ratio === 1;
  for (const f of strip.querySelectorAll(".viewport")) {
    f.tabIndex = ratio === 1 ? -1 : 0;
    f.dataset.zoom = String(ratio !== 1);
  }
}
function normalSize() {
  glass.value = "100";
  x = y = 0;
  prev = undefined;
  magnify();
}
glass.oninput = () => magnify();
restore.onclick = () => {
  normalSize();
  glass.focus({ preventScroll: true });
};
function pan(area) {
  area.onpointerdown = (e) => {
    if (restore.disabled || !e.isPrimary || e.button !== 0) return;
    area.setPointerCapture(e.pointerId);
    prev = e;
  };
  area.onpointermove = (e) => {
    if (!prev || !area.hasPointerCapture(e.pointerId)) return;
    magnify(
      (e.clientX - prev.clientX) / area.clientWidth,
      (e.clientY - prev.clientY) / area.clientHeight,
    );
    prev = e;
  };
  area.onlostpointercapture = () => {
    prev = undefined;
  };
  area.onkeydown = (e) => {
    const delta = {
      ArrowLeft: [0.07, 0],
      ArrowRight: [-0.07, 0],
      ArrowUp: [0, 0.07],
      ArrowDown: [0, -0.07],
    }[e.key];
    if (delta) {
      e.preventDefault();
      magnify(...delta);
    }
    if (e.key === "Home") {
      e.preventDefault();
      magnify(-x, -y);
    }
  };
}
for (const el of $("mobile-compare").children) {
  el.onclick = () => {
    strip.dataset.panel = el.dataset.panel;
    for (const b of $("mobile-compare").children) pressed(b, b === el);
  };
}
function view(s, n, k) {
  const real = k === "R";
  const f = node("figure"),
    cap = node("figcaption"),
    title = real ? "Photo" : k === "A" ? "V2.1" : "V2.1.1";
  f.dataset.panel = k;
  const factor = real ? n.ratio : n.ratio3d;
  const badge = node("b", title);
  const badgeText = real ? "Référence" : k === "A" ? "Témoin" : "Validée";
  cap.append(badge, badgeText, node("small", `×${numeric(factor, 2)}`));
  const area = node("div"),
    plane = node("div"),
    img = node("img");
  area.className = "viewport";
  plane.className = "plane";
  area.setAttribute("role", "group");
  area.setAttribute(
    "aria-label",
    `Loupe · ${title} · Flèches pour naviguer, Origine pour recentrer`,
  );
  img.src = real ? s.photo : n[k];
  img.alt = `${title} · ${s.topic} · ${n.label} · ${real ? s.model : "Mécanique isolée du Do4"}`;
  img.draggable = false;
  if (real) {
    const [l, t, w, h] = n.crop;
    Object.assign(img.style, {
      width: `${100 / w}%`,
      left: `${(-100 * l) / w}%`,
      top: `${(-100 * t) / h}%`,
    });
  }
  plane.append(img);
  for (const [i, d] of n.deltas.entries()) {
    const [px, py] = real ? d.ref : d.render;
    const dot = node("span", String(i + 1));
    dot.className = "point";
    dot.title = points[d.id];
    dot.style.left = `${100 * px}%`;
    dot.style.top = `${100 * py}%`;
    dot.setAttribute("aria-hidden", "true");
    plane.append(dot);
  }
  area.append(plane);
  pan(area);
  const actions = node("div");
  actions.className = "source-actions";
  actions.append(
    link(real ? "Original intégral ↗" : "Capture 1 600 × 1 200 ↗", img.src),
    link(
      real ? "Fiche source ↗" : "Vue 3D ↗",
      real ? s.source : k === "A" ? n.linkA : n.linkB,
    ),
  );
  f.append(cap, area, actions);
  return f;
}
function showPhoto() {
  const s = sets.find((v) => v.id === theme.value);
  const n = s.levels[tier];
  if (strip.dataset.set !== s.id) {
    $("levels").replaceChildren(
      ...s.levels.map((o, i) => {
        const b = node("button", o.label);
        b.type = "button";
        b.onclick = () => {
          tier = i;
          showPhoto();
        };
        return b;
      }),
    );
  }
  for (const [i, b] of [...$("levels").children].entries())
    pressed(b, i === tier);
  strip.dataset.set = s.id;
  strip.dataset.photo = n.id;
  strip.replaceChildren(...["R", "A", "B"].map((k) => view(s, n, k)));
  $("timeline-focus").href = n.timeline;
  const sheet = $("sheet");
  sheet.href = `planche-${s.id}.png`;
  sheet.target = "_blank";
  sheet.rel = "noreferrer";
  $("source-name").textContent = s.model;
  $("provenance").replaceChildren(attribution(s));
  $("look").textContent = s.watch;
  $("limits").textContent = s.difference;
  const delta = n.deltas.map((d) => d.err);
  const range =
    delta.length === 1 ? "1 point de centrage" : `${delta.length} repères`;
  $("setup").textContent =
    `${s.location} Caméras 3D à ${n.az}° d’azimut et ${n.el}° d’élévation. Champ de ${numeric(n.w, 1)} mm. ${range} · écart maximal de ${numeric(Math.max(...delta), 1)} % de la largeur.`;
  $("legend").replaceChildren(
    ...n.deltas.map((d, i) => {
      const p = node("span");
      p.append(
        node("b", String(i + 1)),
        points[d.id],
        node("small", `${numeric(d.err, 1)} %`),
      );
      return p;
    }),
  );
  normalSize();
  set("photo", n.id);
}
theme.onchange = () => showPhoto();
pins.onclick = () => {
  const on = pins.getAttribute("aria-pressed") !== "true";
  pressed(pins, on);
  strip.dataset.marks = String(on);
  $("legend").hidden = !on;
};

function table(id, headers, rows, description) {
  const scroll = node("div");
  scroll.className = "table";
  const t = node("table"),
    head = node("tr"),
    body = node("tbody");
  t.setAttribute("aria-label", description);
  for (const h of headers) {
    const th = node("th", h);
    th.scope = "col";
    head.append(th);
  }
  t.createTHead().append(head);
  for (const row of rows) {
    const tr = node("tr");
    for (const [i, cell] of row.entries()) {
      const el = node(i ? "td" : "th", cell);
      if (!i) el.scope = "row";
      tr.append(el);
    }
    body.append(tr);
  }
  t.append(body);
  scroll.append(t);
  $(id).append(scroll);
}
$("rotation").hidden = !window.pianoReport.rotation;
$("test-env").textContent = environment;
const rotationTitles = [
  "Format et vue",
  "GPU 2.1 · ms",
  "GPU 2.1.1 · ms",
  "GPU 2.1.1 · p95",
  "2.1 · i/s",
  "2.1.1 · i/s",
  "> 25 ms",
  "Images par version",
];
table("bench", rotationTitles, runs.bench, "Temps GPU en rotation");
table("repeat", rotationTitles, runs.repeat, "Contre-épreuve sur PC");
table(
  "burst",
  [
    "Vue",
    "GPU 2.1 · ms",
    "GPU 2.1.1 · ms",
    "p95 2.1",
    "p95 2.1.1",
    "2.1 · i/s",
    "2.1.1 · i/s",
    "Appels 2.1 / 2.1.1",
    "Images par version",
  ],
  runs.burst,
  "Rotation sans limite de fréquence sur PC",
);
table(
  "sampling",
  [
    "Vue",
    "RMS 2.1",
    "RMS 2.1.1",
    "Forts 2.1",
    "Forts 2.1.1",
    "p99 2.1",
    "p99 2.1.1",
    "Contraste 2.1 / 2.1.1",
    "Erreur spatiale 2.1 / 2.1.1",
  ],
  runs.sampling,
  "Variation temporelle de l’erreur de luminance",
);
table(
  "config",
  [
    "Format et vue",
    "Trajets",
    "Pire p95",
    "Pic",
    "Plus de 25 ms",
    "Intervalles",
  ],
  runs.config,
  "Passages entre configurations",
);
table(
  "trips",
  [
    "Format",
    "Trajets par version",
    "Durée 2.1",
    "Durée 2.1.1",
    "Pic initial 2.1",
    "Pic initial 2.1.1",
    "> 25 ms",
    "Images au repos",
  ],
  runs.travel,
  "Transitions de la démonstration",
);
table(
  "audio",
  [
    "Vue et vitesse",
    "Cycles chauds",
    "Médiane 2.1",
    "Médiane 2.1.1",
    "p95 en 2.1.1",
    "Maximum absolu 2.1.1",
    "i/s 2.1 / 2.1.1",
  ],
  runs.audio,
  "Soumission visuelle et attaque PCM",
);
if (window.pianoReport.movie) $("movie").hidden = false;
else $("movie").remove();
if (window.pianoReport.movieDelay) {
  $("movie-note").textContent =
    `Pour compenser le délai de capture des images, le film décale sa piste sonore de ${window.pianoReport.movieDelay} ms. La démo et les mesures utilisent le son direct.`;
}
const tabs = [...document.querySelectorAll("nav a")];
let loaded = false;
function page() {
  const active = tabs.find((a) => a.hash === location.hash) ?? tabs[0];
  for (const a of tabs) {
    $(a.hash.slice(1)).hidden = a !== active;
    if (a === active) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
  if (active.hash === "#phases")
    stop(
      Math.max(
        0,
        phases.findIndex(
          ([id]) => id === (query.get("phase") || "echappement"),
        ),
      ),
    );
  if (active.hash === "#photos") showPhoto();
  if (active.hash === "#temoins") match();
  if (active.hash === "#reglage")
    showInstant(
      Math.max(
        0,
        instants.findIndex((s) => s.id === query.get("instant")),
      ),
    );
  if (active.hash === "#maquette") drawDa();
  document.title = `${active.textContent} · Revue de la V2.1.1`;
  if (loaded) active.focus({ preventScroll: true });
  loaded = true;
  window.scrollTo(0, 0);
}
window.addEventListener("hashchange", page);
page();
