const { photos, compare } = window.atlas;
const photo = document.documentElement.dataset.mode === "photo";
const items = photo ? photos : compare;
const query = new URLSearchParams(location.search);
const find = (id) => document.getElementById(id);
const frame = find("frame"),
  slider = find("position"),
  menu = find("view");
const formats = [...document.querySelectorAll("#mode button")];
const studio = find("environment");
let mode = query.get("mode") || (innerWidth <= 780 ? "rideau" : "paire");
if (!formats.some((b) => b.value === mode)) mode = "paire";
let current = Math.max(
  0,
  items.findIndex((i) => i.view === query.get("vue")),
);
let alternate = query.get("lumiere") === "studio" && photo;
let available = true;
if (query.has("part")) slider.value = query.get("part");
const number = (n) =>
  n.toLocaleString("fr-FR", {
    maximumFractionDigits: 1,
    minimumFractionDigits: 1,
  });
for (const [i, row] of items.entries()) {
  const opt = document.createElement("option");
  opt.value = row.view;
  opt.textContent = row.label;
  menu.append(opt);
  if (i === current) opt.selected = true;
}
function updateAddress() {
  const url = new URL(location.href);
  url.search = "";
  url.searchParams.set("vue", items[current].view);
  url.searchParams.set("mode", mode);
  if (mode !== "paire") url.searchParams.set("part", slider.value);
  if (alternate) url.searchParams.set("lumiere", "studio");
  history.replaceState(null, "", url);
}
function part() {
  frame.style.setProperty("--part", `${slider.value}%`);
  frame.style.setProperty("--opacity", String(+slider.value / 100));
  slider.setAttribute(
    "aria-valuetext",
    `${slider.value} % ${photo ? "photo" : "C"}`,
  );
}
function layout() {
  frame.dataset.view = available ? mode : "paire";
  for (const b of formats) {
    b.disabled = !available && b.value !== "paire";
    b.setAttribute("aria-pressed", String(b.value === frame.dataset.view));
  }
  part();
  updateAddress();
}
function draw(group, points, projected) {
  group.replaceChildren();
  if (!photo || !find("marks").checked) return;
  for (const p of points) {
    const dot = document.createElementNS(
      "http://www.w3.org/2000/svg",
      projected ? "path" : "circle",
    );
    const [x, y] = projected ? p.pixel : p.observed;
    if (projected) {
      dot.setAttribute("d", `M${x - 8} ${y}h16 M${x} ${y - 8}v16`);
    } else {
      dot.setAttribute("cx", x);
      dot.setAttribute("cy", y);
      dot.setAttribute("r", 7.5);
    }
    dot.setAttribute("stroke", projected ? "#ff8b38" : "#fff");
    dot.setAttribute("stroke-width", 3);
    dot.setAttribute("fill", "none");
    group.append(dot);
  }
}
function marks() {
  const survey = items[current].survey;
  frame.classList.toggle("annotated", photo && find("marks").checked);
  if (!survey) return;
  draw(document.querySelector("#a svg"), survey.points, false);
  draw(document.querySelector("#b svg"), survey.points, true);
}
function readout(entries) {
  const values = find("values");
  values.replaceChildren();
  for (const [label, value] of entries) {
    const text = document.createElement("span"),
      datum = document.createElement("b");
    datum.textContent = value;
    text.append(`${label} `, datum);
    values.append(text);
  }
}
const remote = find("reference"),
  local = find("render");
remote.addEventListener("error", () => {
  available = false;
  remote.hidden = true;
  document.querySelector(".unavailable").hidden = false;
  layout();
});
remote.addEventListener("load", () => {
  available = true;
  remote.hidden = false;
  document.querySelector(".unavailable").hidden = true;
  layout();
});
function render() {
  const row = items[current],
    survey = row.survey;
  menu.value = row.view;
  find("rank").textContent =
    `${String(current + 1).padStart(2, "0")} / ${items.length}`;
  find("title").textContent = row.title;
  find("comment").textContent = row.note;
  find("offer").textContent = photo
    ? row.detail
    : row.detail ||
      "La bascule dans la scène 3D conserve l’angle, le point de visée et le zoom.";
  find("demo").href = alternate ? row.studioUrl : row.demo;
  find("labelA").textContent = photo
    ? `Photo · Toyo Piano ${row.view.slice(2)}`
    : "C · Témoin";
  find("labelB").textContent =
    alternate || !photo ? "D · Studio" : "D · Salle procédurale";
  find("origin").href = row.left;
  find("origin").textContent = photo ? "Original ↗" : "PNG ↗";
  studio.hidden = !photo;
  find("markControl").hidden = !photo;
  find("timeline").hidden = photo || !row.timeline;
  find("protocol").hidden = !photo;
  frame.dataset.tall = String(row.height > row.width);
  frame.style.setProperty("--aspect", row.width / row.height);
  studio.textContent = alternate ? "Voir en salle" : "Voir en studio";
  studio.setAttribute("aria-pressed", String(alternate));
  remote.alt = photo
    ? `Yamaha GB1K J3049585, ${row.label}, cliché de Toyo Piano`
    : `Rendu C, ${row.label}`;
  if (remote.getAttribute("src") !== row.left) remote.src = row.left;
  local.src = alternate ? row.studio : row.right;
  local.alt = `Rendu procédural D, ${row.label}`;
  if (photo) {
    readout([
      ["Champ horizontal", `${number(survey.horizontalFov)}°`],
      ["Repères", survey.n],
      ["Médiane", `${number(survey.median)} px`],
      ["Maximum", `${number(survey.maximum)} px`],
    ]);
  } else {
    find("rightsTitle").textContent = "Comparaison à caméra identique";
    find("rightsText").textContent =
      "Même position, même visée, même roulis et même matrice de projection. Les matériaux et les lumières de chaque version sont conservés. Les images C de la campagne initiale restent intactes dans Timeline.";
    find("timeline").href = row.timeline || "";
    readout([
      ["Image", `${row.width} × ${row.height}`],
      ["Projection", row.lens],
      ["État", row.pose],
    ]);
  }
  marks();
  layout();
}
function change(index) {
  current = (index + items.length) % items.length;
  available = true;
  render();
}
find("marks").addEventListener("change", marks);
find("previous").addEventListener("click", () => change(current - 1));
find("next").addEventListener("click", () => change(current + 1));
menu.addEventListener("change", () => change(menu.selectedIndex));
studio.addEventListener("click", () => {
  alternate = !alternate;
  render();
});
for (const b of formats)
  b.addEventListener("click", () => {
    mode = b.value;
    layout();
  });
slider.addEventListener("input", part);
slider.addEventListener("change", updateAddress);
addEventListener("keydown", (event) => {
  if (
    event.ctrlKey ||
    event.metaKey ||
    event.altKey ||
    event.target.closest("select,input")
  )
    return;
  if (event.key === "ArrowLeft") change(current - 1);
  if (event.key === "ArrowRight") change(current + 1);
});
if (photo) {
  const table = document.createElement("table");
  const head = table.createTHead().insertRow();
  for (const field of [
    "Photo",
    "Repères",
    "Médiane",
    "Maximum",
    "Champ horizontal",
  ]) {
    const th = document.createElement("th");
    th.textContent = field;
    head.append(th);
  }
  const body = table.createTBody();
  for (const { survey: r, label, view } of photos) {
    const line = body.insertRow();
    for (const text of [
      `${view.slice(2)} · ${label}`,
      r.n,
      `${number(r.median)} px`,
      `${number(r.maximum)} px`,
      `${number(r.horizontalFov)}°`,
    ]) {
      line.insertCell().textContent = text;
    }
  }
  const control = document.createElement("p");
  const extras = photos[0].survey.additional;
  const labels = [
    "bord aigu de la ceinture",
    "seconde coupelle",
    "centre de l’inscription",
  ];
  control.textContent =
    "Trois contrôles complémentaires sur la vue 300, tenus à l’écart du réglage initial de la caméra. " +
    extras.map((p, i) => `${labels[i]} à ${number(p.distance)} px`).join(", ") +
    ". Les contours arrondis et les reflets limitent la précision du pointage.";
  find("table").append(table, control);
}
render();
