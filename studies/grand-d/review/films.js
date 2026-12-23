const { timings, sampling, reels, device } = window.movies;
const pick = (id) => document.getElementById(id);
const video = document.querySelector("video");
const list = pick("list");
const fmt = (x, n = 2) =>
  x.toLocaleString("fr-FR", {
    minimumFractionDigits: n,
    maximumFractionDigits: n,
  });
const diff = (a, b) => `${b > a ? "+" : ""}${fmt((b / a - 1) * 100, 1)} %`;
function display(reel, clicked = false) {
  const url = new URL(location.href);
  url.searchParams.set("film", reel.id);
  history.replaceState(null, "", url);
  for (const button of list.children)
    button.setAttribute("aria-pressed", String(button.value === reel.id));
  const { title, note, id, width, height, bytes } = reel;
  video.dataset.pair = String(!!reel.pair);
  video.setAttribute("aria-label", title);
  video.poster = `${id}.jpg`;
  video.src = `${id}.webm`;
  pick("title").textContent = title;
  pick("description").textContent = `${note} ${width} × ${height} px.`;
  pick("direct").href = video.src;
  pick("direct").textContent = `WebM · ${fmt(bytes / 1e6, 1)} Mo ↓`;
  if (clicked) {
    video.play().catch(() => {});
    if (video.getBoundingClientRect().top < 0)
      video.scrollIntoView({ block: "start" });
  }
}
for (const reel of reels) {
  const button = document.createElement("button"),
    thumb = new Image(),
    label = document.createElement("span"),
    time = document.createElement("small");
  button.type = "button";
  button.value = reel.id;
  thumb.src = `${reel.id}.jpg`;
  thumb.alt = "";
  label.textContent = reel.title;
  time.textContent = `${reel.duration} s · ${reel.fps} i/s`;
  label.append(time);
  button.append(thumb, label);
  button.addEventListener("click", () => display(reel, true));
  list.append(button);
}
display(
  reels.find(
    (f) => f.id === new URLSearchParams(location.search).get("film"),
  ) || reels[0],
);
function table(id, headers, rows) {
  const t = pick(id),
    head = t.createTHead().insertRow(),
    body = t.createTBody();
  for (const h of headers) {
    const th = document.createElement("th");
    th.scope = "col";
    th.textContent = h;
    head.append(th);
  }
  for (const values of rows) {
    const tr = body.insertRow();
    for (const v of values) tr.insertCell().textContent = v;
  }
}
table(
  "timing",
  [
    "Cadrage",
    "C méd.",
    "D méd.",
    "Écart",
    "C p95",
    "D p95",
    "i/s C",
    "i/s D",
    ">25 ms C / D",
  ],
  timings.map(({ label, C, D }) => [
    label,
    fmt(C.gpu.median),
    fmt(D.gpu.median),
    diff(C.gpu.median, D.gpu.median),
    fmt(C.gpu.p95),
    fmt(D.gpu.p95),
    fmt(C.fps, 1),
    fmt(D.fps, 1),
    `${C.over25} / ${D.over25}`,
  ]),
);
table(
  "shimmer",
  ["Cadrage", "RMS C", "RMS D", "Écart", "p99 C", "p99 D", "≥12 C", "≥12 D"],
  sampling.map(({ label, C, D }) => [
    label,
    fmt(C.rms),
    fmt(D.rms),
    diff(C.rms, D.rms),
    C.p99,
    D.p99,
    `${fmt(C.pct12, 3)} %`,
    `${fmt(D.pct12, 3)} %`,
  ]),
);
const { C, D } = timings[0];
pick("cost").textContent =
  `En plan large sur le Mac M5, la médiane passe de ${fmt(C.gpu.median)} à ${fmt(D.gpu.median)} ms par image. D affiche ${fmt(D.fps, 1)} i/s. La fréquence de rafraîchissement limite la comparaison des cadences.`;
pick("rig").textContent =
  `Chrome ${device.browser} · Apple M5 · ANGLE Metal · WebGL 2 · MSAA ×${device.gpu.samples}. Bureau à 1 440 × 900. Tablette à 1 024 × 768 et téléphone à 390 × 844. La densité du canevas tactile est plafonnée à 1,5.`;
const down = sampling.filter((s) => s.D.rms < s.C.rms);
const worst = sampling.slice().sort((a, b) => b.D.rms - a.D.rms)[0];
pick("finding").textContent =
  `La variation de l’erreur baisse sur ${down.length} des ${sampling.length} cadrages mesurés. Pour D, le résidu le plus élevé est sur « ${worst.label} » à ${fmt(worst.D.rms)} niveaux.`;
pick("sampling").textContent =
  "Chaque série compte 32 images de 1 440 × 900, espacées de 0,224° autour de la vue initiale. La référence est produite pour chaque version à 2 880 × 1 800. La comparaison porte sur toute l’image, y compris le fond. Le fond transparent de C est ramené à 239 sur 255. Ce test estime une erreur d’échantillonnage, sans seuil de perception humaine.";
