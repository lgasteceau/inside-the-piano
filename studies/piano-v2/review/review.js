const { pairs, screens, phases, runs, environment } = window.pianoReport;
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
      "Repos final",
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
let reference = query.get("source") === "D" ? "D" : "K";
const grid = $("grid"),
  slider = $("slider");
function position() {
  $("plate").style.setProperty("--fraction", `${Number(slider.value) / 10}%`);
  const part = Number(slider.value);
  slider.setAttribute(
    "aria-valuetext",
    part < 5
      ? "V2.0 seule"
      : part > 995
        ? "Témoin seul"
        : `Témoin à gauche, V2.0 à droite, séparation à ${Math.round(part / 10)} pour cent`,
  );
}
slider.oninput = position;
function match() {
  const i = pairs.findIndex((p) => p.id === select.value);
  const item = pairs[i];
  const left = reference === "D" && item.D ? "D" : "K";
  const showBoth = grid.getAttribute("aria-pressed") === "true";
  const name = left === "D" ? "Piano D" : "Do4 validé";
  $("D").disabled = !item.D;
  $("D").title = item.D
    ? ""
    : "La mécanique en mouvement apparaît au jalon Do4.";
  pressed($("D"), left === "D");
  pressed($("K"), left === "K");
  $("plate").hidden = showBoth;
  $("lineup").hidden = !showBoth;
  $("badge").textContent = name;
  $("left").src = item[left];
  $("left").alt = `${item.label} · ${name}`;
  $("right").src = item.V;
  $("right").alt = `${item.label} · V2.0`;
  $("lineup").replaceChildren(
    ...[
      ...(item.D ? [figure("D", "Piano D", item.D)] : []),
      figure("Do4", "Mécanique validée", item.K),
      figure("V2.0", "Étude en revue", item.V),
    ],
  );
  $("ordinal").textContent =
    `Vue ${ordered(i)} / ${pairs.length} · ${item.stop}`;
  $("subject").textContent = item.label;
  $("scope").textContent =
    left === "D"
      ? item.fragment
        ? "Le piano D occupe le même cadre, sans mécanisme isolé. Le cadrage découpe volontairement la caisse pour montrer l’emplacement de la note."
        : "Le piano D est immobile. À droite, la touche, le marteau et l’étouffoir du Do4 occupent la position indiquée."
      : "Le Do4 validé et la V2.0 ont la même pose. Cherchez les changements dans la fibre du bois, le grain des feutres et les reflets du métal.";
  $("dimensions").replaceChildren(
    ...[
      ["Touche enfoncée", mm(item.travel)],
      ["Écart aux cordes", mm(item.gap)],
      ["Étouffoir levé", mm(item.lifter)],
      ["Zoom", `${numeric(item.zoom)} px/m`],
    ].map(([label, value]) => {
      const line = node("div");
      line.append(node("dt", label), node("dd", value));
      return line;
    }),
  );
  $("live").href = item.link;
  $("calibrated").href = item.calibrated;
  $("timeline").textContent =
    left === "D" && item.fragment
      ? "Comparer Do4 et V2.0 dans Timeline"
      : "Comparer dans Timeline";
  $("timeline").href = left === "D" ? item.timelineD : item.timelineK;
  position();
}
select.onchange = () => {
  match();
  set("paire", select.value);
};
for (const key of ["K", "D"])
  $(key).onclick = () => {
    reference = key;
    match();
    set("source", key);
  };
grid.onclick = () => {
  pressed(grid, grid.getAttribute("aria-pressed") !== "true");
  match();
};
const art = $("interface");
options(
  art,
  Object.entries(screens)
    .filter(([, s]) => s.da)
    .map(([id, s]) => [id, `${s.layout} · ${s.title}`]),
  query.get("ecran"),
);
function drawDa() {
  const shot = screens[art.value];
  $("layouts").dataset.layout = shot.phone ? "mobile" : "other";
  $("layouts").replaceChildren(
    figure("A + C", "Maquette hybride", shot.da),
    figure("V2.0", "Étude manipulable", shot.path),
  );
  $("da-live").href = shot.link;
  $("da-caption").textContent =
    `${shot.title} · ${shot.resolution} · DPR 1 · Même fenêtre, sans recadrage. ${shot.phone ? "Le bas de page de la V2.0 se consulte par défilement." : ""}`;
}
art.onchange = () => {
  drawDa();
  set("ecran", art.value);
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
$("test-env").textContent = environment;
table(
  "bench",
  [
    "Format et vue",
    "D · ms",
    "Do4 · ms",
    "V2.0 · ms",
    "V2.0 · p95",
    "V2.0 · i/s",
    "Images par version",
  ],
  runs.bench,
  "Temps GPU en rotation",
);
table(
  "trips",
  [
    "Format",
    "Trajets",
    "Durée médiane",
    "Pire intervalle initial",
    "p95 au retour",
    "Images en 1 s au repos",
  ],
  runs.travel,
  "Transitions de la démonstration",
);
table(
  "audio",
  [
    "Vue et vitesse",
    "Cycles chauds",
    "Décalage médian",
    "p95",
    "Écart maximal absolu",
    "Cadence",
  ],
  runs.audio,
  "Soumission visuelle et attaque PCM",
);
$("movie").hidden = !window.pianoReport.movie;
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
  if (active.hash === "#temoins") match();
  if (active.hash === "#maquette") drawDa();
  document.title = `${active.textContent} · Revue de la V2.0`;
  if (loaded) active.focus({ preventScroll: true });
  loaded = true;
  window.scrollTo(0, 0);
}
window.addEventListener("hashchange", page);
page();
