const { series, tokens, rows, description, chapters } = window.review;
const node = (id) => document.getElementById(id);
const select = node("pick"),
  board = node("canvas"),
  handle = document.querySelector("#grip input");
const movie = document.querySelector("video");
const mm = (n) => Math.max(0, n).toFixed(2).replace(".", ",");
const sheet = "http://127.0.0.1:5469/";
const sections = [
  [
    "Cycle",
    [
      "dkchain",
      "dkfront",
      "dkbalance",
      "dkescape",
      "dkstrike",
      "dkcheck",
      "dkvibe",
      "dkreturn",
      "dkmute",
    ],
  ],
  ["Repères", ["dklane", "dkprofile", "dktop", "dklength"]],
  [
    "Comparer à D",
    [
      "dkextract",
      "dkghost",
      "photokeys",
      "photostrings",
      "photoopen",
      "phototurn",
    ],
  ],
];
const stories = {
  dkchain:
    "Le nez de la touche descend. Suivez le pilote en laiton, le chevalet et le bâton jusqu’au feutre du marteau.",
  dkfront:
    "Le Do4 se trouve juste à gauche du groupe de deux touches noires. Comparez sa hauteur à celle des touches voisines.",
  dkbalance:
    "La touche pivote sur la pointe du balancier. À droite, la tête bombée du pilote pousse le talon du chevalet.",
  dkescape:
    "Au départ, le talon du bâton vient contre le bouton de réglage. Le bâton se dérobe sous le rouleau avant la frappe.",
  dkstrike:
    "Le marteau termine librement les derniers 1,35 mm. Le feutre de l’étouffoir s’est déjà écarté des trois cordes.",
  dkcheck:
    "Après la frappe, le marteau retombe. Sa queue en bois rencontre la garniture de l’attrape. La touche reste enfoncée.",
  dkvibe:
    "Les trois brins sont animés sur leur longueur vibrante. Le déplacement est amplifié et ralenti pour le rendre visible.",
  dkreturn:
    "Au relâchement, l’attrape libère la queue du marteau. Le levier de répétition soutient le rouleau pendant le retour du bâton.",
  dkmute:
    "La queue de la touche redescend. La tige verticale accompagne le retour du feutre au contact des cordes.",
  dklane:
    "Regardez la hauteur du capot noir de Do4 parmi les étouffoirs voisins. La touche est tenue dans l’image B.",
  dkprofile:
    "De profil, les leviers restent lisibles les uns par rapport aux autres. La ligne des cordes est fixe à l’instant de la frappe.",
  dktop:
    "Vue du dessus, la touche rejoint le rang de cordes décalé dans le piano. Le marteau est rattrapé dans l’image B.",
  dklength:
    "Repérez à gauche les chevilles et le point d’appui, puis suivez chaque brin jusqu’au chevalet de table à droite.",
  dkextract:
    "D fournit la façade de touche, une ébauche de marteau, les cordes et l’étouffoir. L’image B complète la chaîne et ses appuis.",
  dkghost:
    "Le reste de l’instrument est estompé. L’extrait témoin et la mécanique active occupent le même emplacement dans D.",
  photokeys:
    "Le Do4 est enfoncé dans la vue B. La laque du cylindre reflète la touche. Passez au nez de touche pour voir toute la course.",
  photostrings:
    "Le piano est ouvert et son couvercle déposé. L’étouffoir du Do4 est levé sur la seconde vue. Le plan de cordes reste celui de D.",
  photoopen:
    "D est la référence validée. À cette échelle la modification est discrète. En transparence, la chaîne complète apparaît sous le pupitre.",
  phototurn:
    "La caméra est tournée de 0,28 radian par rapport à la vue d’ensemble. Vérifiez le galbe du meuble et l’alignement du clavier.",
};
const text = (tag, string) => {
  const el = document.createElement(tag);
  el.textContent = string;
  return el;
};
const list = sections.flatMap(([, ids]) =>
  ids.map((id) => series.find((s) => s.id === id)),
);
const pad = (time) => String(time).padStart(2, "0");
let index = 0,
  mode = "split",
  variant = false;
for (const [title, ids] of sections) {
  const node = document.createElement("optgroup");
  node.label = title;
  for (const id of ids) {
    const row = list.find((s) => s.id === id);
    const opt = text("option", `${pad(list.indexOf(row) + 1)}  ${row.label}`);
    opt.value = id;
    node.append(opt);
  }
  select.append(node);
}
const url = new URL(location.href);
function clip() {
  const part = Number(handle.value);
  board.style.setProperty("--part", `${part}%`);
  node("before").hidden = mode === "split" && part < 24;
  node("after").hidden = mode === "split" && part > 76;
  handle.setAttribute("aria-valuetext", `${Math.round(part)} % de l’image A`);
}
function render() {
  board.className = mode;
  board.classList.toggle("showing", variant);
  node("grip").hidden = mode !== "split";
  node("hint").hidden = mode !== "split";
  node("swap").hidden = mode !== "blink";
  node("swap").textContent = variant ? "Voir A" : "Voir B";
  for (const key of ["split", "double", "blink"])
    node(key).setAttribute("aria-pressed", String(mode === key));
  clip();
}
function choose(n) {
  index = (n + list.length) % list.length;
  const s = list[index],
    [a, b] = s.images;
  select.value = s.id;
  node("type").textContent =
    `${pad(index + 1)} / ${list.length}  ·  ${s.archive ? "Piano D et Do4" : a.version === "D" ? "Extrait D et Do4" : "Deux instants"}`;
  node("title").textContent = s.label;
  node("story").textContent = stories[s.id];
  for (const [key, image, label, heading] of [
    ["a", a, s.before, "before"],
    ["b", b, s.after, "after"],
  ]) {
    node(key).src = image.path;
    node(key).alt = `${s.label} · ${label}`;
    node(heading).textContent = `${key.toUpperCase()} · ${label}`;
  }
  const body = document.querySelector("#places tbody");
  body.replaceChildren();
  for (const [label, key] of [
    ["Touche", "travel"],
    ["Écart marteau", "gap"],
    ["Levée de l’étouffoir", "lifter"],
  ]) {
    const tr = document.createElement("tr"),
      left = text("td", a.version === "D" ? "—" : mm(a[key]));
    if (a.version === "D") left.className = "missing";
    tr.append(text("td", label), left, text("td", mm(b[key])));
    body.append(tr);
  }
  node("show").href = `/${b.query}`;
  node("timeline").href =
    sheet +
    (s.archive
      ? `?a=photod&b=grandkey&vue=${s.id}&part=50`
      : `?a=grandkey&b=grandkey&vue=${s.id}a&vueB=${s.id}b&part=50`);
  url.searchParams.set("paire", s.id);
  url.hash = location.hash;
  history.replaceState(null, "", url);
  variant = false;
  handle.value = 50;
  render();
}
for (const key of ["split", "double", "blink"])
  node(key).onclick = () => {
    mode = key;
    variant = false;
    render();
  };
node("swap").onclick = () => {
  variant = !variant;
  render();
};
node("prev").onclick = () => choose(index - 1);
node("next").onclick = () => choose(index + 1);
select.onchange = () => choose(list.findIndex((s) => s.id === select.value));
handle.oninput = clip;
choose(
  Math.max(
    0,
    list.findIndex((s) => s.id === url.searchParams.get("paire")),
  ),
);
for (const row of rows) {
  const tr = document.createElement("tr");
  for (const cell of row) tr.append(text("td", cell));
  document.querySelector(".bench tbody").append(tr);
}
for (const [n, title] of tokens) {
  const item = document.createElement("div");
  item.append(text("strong", n), text("p", title));
  node("tokens").append(item);
}
node("intro").textContent = description;
for (const { title, at } of chapters) {
  const li = document.createElement("li"),
    button = document.createElement("button");
  button.type = "button";
  button.append(
    text("span", `${pad(Math.floor(at / 60))}:${pad(Math.floor(at % 60))}`),
    title,
  );
  button.onclick = () => {
    movie.currentTime = at;
    movie.play().catch(() => {
      movie.focus();
    });
  };
  li.append(button);
  node("chapters").append(li);
}
movie.ontimeupdate = () => {
  const i = Math.max(
    0,
    chapters.findLastIndex((c) => c.at <= movie.currentTime + 0.05),
  );
  const buttons = document.querySelectorAll("#chapters button");
  for (const [k, b] of buttons.entries()) {
    if (i === k) b.setAttribute("aria-current", "step");
    else b.removeAttribute("aria-current");
  }
};
