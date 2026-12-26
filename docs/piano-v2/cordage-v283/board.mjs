import { views, notes, link } from "./views.mjs";

const dialog = document.querySelector("dialog");
const modes = [...dialog.querySelectorAll(".modes button")];
const slider = dialog.querySelector("input");
const front = dialog.querySelector("#front");
const after = dialog.querySelector("#after");
const stack = dialog.querySelector(".stack");
const openLink = dialog.querySelector("#open");
const nav = document.querySelector("nav");
const main = document.querySelector("main");
const index = (i) => String(i + 1).padStart(2, "0");
const labels = ["Photo", "A", "B", "C"];
const versions = ["Photographie", "A · Témoin", "B · Matières", "C · Relief"];
const pairs = [
  [1, 2],
  [2, 3],
  [1, 3],
];
const pair = (i) => pairs[i - versions.length];
const lab = (view, i) => link(view.query, labels[i]);
function images(v) {
  return [v.photo, ...labels.slice(1).map((l) => `${v.id}-${l}.webp`)];
}
function caption(v, i) {
  return i === 0 ? v.desc : `${v.name}, modèle D, ${versions[i]}. ${v.note}`;
}

let active, selected;
function slide() {
  const [left, right] = pair(selected);
  stack.style.setProperty("--divide", `${slider.value}%`);
  slider.setAttribute(
    "aria-valuetext",
    `${labels[left]} à gauche sur ${slider.value} %, ${labels[right]} à droite sur ${100 - slider.value} %`,
  );
}
function display(i) {
  selected = i;
  const split = pair(i);
  const [left, right] = split || [i, i];
  const v = active;
  const sources = images(v);
  dialog.querySelector("h2").textContent = v.name;
  for (const [j, b] of modes.entries()) b.setAttribute("aria-pressed", j === i);
  const large = 656,
    tall = 492;
  const ref = document.getElementById(`${v.id}-photo`);
  const ratio = i === 0 ? ref.naturalWidth / ref.naturalHeight : large / tall;
  stack.style.setProperty(
    "--ratio",
    Number.isFinite(ratio) ? ratio : large / tall,
  );
  front.src = sources[left];
  front.alt = split ? `Comparaison à cadrage fixe. ${v.note}` : caption(v, i);
  for (const el of [slider, after, dialog.querySelector(".handle")])
    el.hidden = !split;
  if (split) {
    after.src = sources[right];
    slider.setAttribute(
      "aria-label",
      `Part de ${labels[left]} à gauche, face à ${labels[right]}`,
    );
    slide();
  }
  dialog.querySelector("[role=status]").textContent = split
    ? `${labels[left]} à gauche · ${labels[right]} à droite`
    : i === 0
      ? `${v.model} · ${v.credit}`
      : `${versions[i]} · Modèle D`;
  openLink.href = i === 0 ? v.source : lab(v, right);
  openLink.textContent =
    i === 0 ? "Voir la source ↗" : `Ouvrir ${labels[right]} en 3D ↗`;
}
function enlarge(v, i) {
  active = v;
  slider.value = "50";
  modes[0].disabled = document
    .getElementById(`${v.id}-photo`)
    .closest("button").disabled;
  display(i);
  dialog.showModal();
  if (pair(i)) slider.focus();
}
for (const [i, v] of views.entries()) {
  const tab = document.createElement("a");
  tab.href = `#${v.id}`;
  tab.textContent = v.short;
  nav.append(tab);
  const row = document.createElement("section");
  row.id = v.id;
  row.setAttribute("aria-labelledby", `name-${v.id}`);
  const license = v.license
    ? ` · <a href="${v.license}" target="_blank" rel="noopener noreferrer">${v.license.includes("by-sa") ? "CC BY-SA 3.0" : "CC BY 2.0"}</a>`
    : "";
  row.innerHTML = `<div class="line intro"><h2 id="name-${v.id}"><span class="over">${index(i)}</span>${v.name}</h2>
  <button type="button" class="compare" aria-label="Comparer A, B et C · ${v.name}" aria-haspopup="dialog" aria-describedby="hint-${v.id}"><svg width="18" height="16" viewBox="0 0 18 16" aria-hidden="true"><path d="M1 2H7V14H1ZM11 2H17V14H11Z" fill="none" stroke="currentColor"/><path d="M9 0V16" stroke="currentColor"/></svg>Comparer les rendus</button></div>
  <p id="hint-${v.id}">${v.note}</p>
  <div class="grid"></div>
  <p class="limit">${v.limit}</p>`;
  row.querySelector(".compare").addEventListener("click", () => enlarge(v, 6));
  for (const [j, src] of images(v).entries()) {
    const item = document.createElement("figure");
    const action =
      j === 0
        ? `<a href="${v.source}" target="_blank" rel="noopener noreferrer">${v.credit} ↗</a>${license}`
        : `<a href="${lab(v, j)}" target="_blank" rel="noopener noreferrer" aria-label="Ouvrir ${v.name} en 3D, ${versions[j]}">Ouvrir en 3D ↗</a>`;
    item.innerHTML = `<h3>${versions[j]}</h3>
      <button class="photo" type="button" aria-haspopup="dialog" aria-label="Agrandir · ${v.name} · ${versions[j]}">
        <img alt="" referrerpolicy="no-referrer">
        <span aria-hidden="true">＋</span>
      </button>
      <figcaption>${j === 0 ? v.model : "Modèle D"} · ${action}</figcaption>`;
    const button = item.querySelector("button");
    button.addEventListener("click", () => enlarge(v, j));
    const image = item.querySelector("img");
    if (j === 0) {
      image.id = `${v.id}-photo`;
      image.addEventListener("error", () => {
        button.disabled = true;
        image.hidden = true;
        button.querySelector("span").textContent =
          "Photo indisponible · voir la source";
        button.setAttribute("aria-label", `Photo indisponible · ${v.name}`);
        button.removeAttribute("aria-haspopup");
        if (active === v) {
          modes[0].disabled = true;
          if (selected === 0) display(1);
        }
      });
      image.addEventListener(
        "load",
        () => {
          if (dialog.open && active === v && selected === 0) display(0);
        },
        { once: true },
      );
    }
    image.alt = caption(v, j);
    image.src = src;
    row.querySelector(".grid").append(item);
  }
  main.insertBefore(row, document.querySelector("#notes"));
}
const notesTab = document.createElement("a");
notesTab.href = "#notes";
notesTab.textContent = "Notes";
nav.append(notesTab);
for (const [i, n] of notes.entries()) {
  const cell = document.querySelectorAll("#notes tbody th")[i];
  const anchor = document.createElement("a");
  anchor.href = link(n.query, "C");
  anchor.target = "_blank";
  anchor.rel = "noopener noreferrer";
  anchor.textContent = `${n.name} ↗`;
  anchor.setAttribute("aria-label", `Situer ${n.name} sur D en 3D`);
  cell.replaceChildren(anchor);
}
function locate() {
  const start = nav.getBoundingClientRect().bottom + innerHeight * 0.29;
  const bottom =
    innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
  const current = bottom
    ? document.querySelector("#notes")
    : [...main.querySelectorAll("section")].findLast(
        (row) => row.getBoundingClientRect().top < start,
      );
  for (const a of nav.children) {
    if (a.hash === `#${current?.id}`)
      a.setAttribute("aria-current", "location");
    else a.removeAttribute("aria-current");
  }
}
function jump() {
  const target = document.getElementById(location.hash.slice(1));
  if (target?.tagName === "SECTION") target.scrollIntoView();
  locate();
}
window.addEventListener("scroll", locate, { passive: true });
window.addEventListener("resize", locate);
window.addEventListener("hashchange", jump);
jump();
dialog.querySelector("#close").addEventListener("click", () => dialog.close());
slider.addEventListener("input", slide);
for (const [i, b] of modes.entries()) {
  b.addEventListener("click", () => {
    display(i);
    if (pair(i)) slider.focus();
  });
}
dialog.addEventListener("keydown", (event) => {
  if (event.target === slider || event.altKey || event.metaKey || event.ctrlKey)
    return;
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    let next = selected;
    do {
      next =
        (next + (event.key === "ArrowLeft" ? -1 : 1) + modes.length) %
        modes.length;
    } while (modes[next].disabled);
    display(next);
    modes[next].focus();
  }
});
