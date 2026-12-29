import { fmt, graph, preview } from "./graph.mjs";
import { Player } from "./player.mjs";

const $ = (id) => document.getElementById(id);
const buttons = (selector) => [...document.querySelectorAll(selector)];
const text = (id, content) => {
  const el = $(id);
  if (el.textContent !== content) el.textContent = content;
};
const mib = (b) => `${fmt(b / 1048576, 2)} Mio`;
const label = { flac: "A", m4a: "B", mp3: "témoin" };
const versions = { flac: "A", m4a: "B", mp3: "temoin" };
const pressed = (selector, key, value) => {
  for (const b of buttons(selector))
    b.setAttribute("aria-pressed", String(b.dataset[key] === value));
};
const clock = (n) => `${fmt(n, 1)} ms`;
const alive = matchMedia("(prefers-reduced-motion: reduce)");

async function main() {
  const data = await (await fetch("/mesures.json")).json();
  const items = new Map();
  for (const note of data.notes)
    for (const kind of Object.keys(versions)) {
      if (!note[kind]) continue;
      const id = `${note.key}-${kind}`;
      items.set(id, {
        ...note[kind],
        key: note.key,
        midi: note.midi,
        id,
        kind,
        label: `${note.name} ${label[kind]}`,
        analysis: data.results[id],
      });
    }
  const params = new URLSearchParams(location.search);
  let kind =
    Object.keys(versions).find((k) => versions[k] === params.get("version")) ??
    "flac";
  let key =
    kind === "mp3"
      ? "C4"
      : (data.notes.find((n) => n.name === params.get("note"))?.key ?? "A0");
  let view =
    buttons("[data-view]").find((el) => el.dataset.view === params.get("vue"))
      ?.dataset.view ?? "decroissance";
  let other = params.get("autre");
  const current = () => items.get(`${key}-${kind}`);
  const group = () =>
    kind === "mp3" ? ["C4-mp3"] : data.notes.map((n) => `${n.key}-${kind}`);
  let animation;
  const player = new Player(items, refresh);
  const compare = graph();

  function transport() {
    cancelAnimationFrame(animation);
    const last = player.last;
    if (last?.play && player.voices.size && !alive.matches) {
      const ctx = player.ctx;
      const stamp = ctx.getOutputTimestamp?.();
      const elapsed = performance.now() - (stamp?.performanceTime ?? 0);
      // Une date de sortie valide comprend déjà les délais du sous-système audio.
      const output =
        stamp?.contextTime > 0 && Math.abs(elapsed) < 500
          ? stamp.contextTime + elapsed / 1000
          : ctx.currentTime - (ctx.baseLatency || 0) - (ctx.outputLatency || 0);
      const time = output - last.when;
      const f = Math.max(0, Math.min(1, time / last.duration));
      compare.follow(time, last.ids);
      $("advance").style.transform = `scaleX(${f})`;
      if (f < 1) animation = requestAnimationFrame(transport);
    } else {
      $("advance").style.transform = "scaleX(0)";
      compare.follow(0, []);
    }
  }
  function metrics() {
    const total = player.bytes;
    text("usage", `${player.cache.size} en mémoire · ${mib(total)}`);
    if (!$("mesures").open) return;
    const last = player.last;
    let message =
      "La première demande charge uniquement les fichiers nécessaires.";
    if (last) {
      const names = last.ids.map((id) => items.get(id).label).join(", ");
      const output =
        last.estimated == null
          ? "sortie non estimée"
          : `sortie estimée à ${clock(last.estimated)} après la commande`;
      message =
        names +
        " · " +
        (last.cold.length ? "avec chargement" : "déjà en mémoire") +
        " · prêt en " +
        clock(last.prepared) +
        (last.play ? ` · ${output}` : " · sans lecture") +
        ".";
    }
    text("timing", message);
    text(
      "resident",
      "Tampons audio décodés · " +
        mib(total) +
        " sur 64 Mio. Fichiers décodés depuis l’ouverture · " +
        fmt(player.count) +
        " octets cumulés, hors en-têtes et tentatives interrompues.",
    );
    for (const entry of items.values()) {
      const stats = player.loads.get(entry.id);
      const s = entry.analysis;
      const fields = [
        entry.label,
        fmt(entry.bytes),
        fmt(s.frames / s.rate, 2),
        fmt(s.pcm / 1048576, 2),
        stats ? fmt(stats.decode, 1) : "—",
      ];
      const tr = $(entry.id);
      for (let j = 0; j < fields.length; j++)
        tr.children[j].textContent = fields[j];
      tr.classList.toggle("loaded", player.cache.has(entry.id));
    }
  }

  function refresh() {
    const playing = new Set([...player.voices].map((v) => v.id));
    const job = player.job;
    const names = (ids) => ids.map((id) => items.get(id).label).join(", ");
    const join = (ids) =>
      ids.length === 4 ? `les quatre prises ${label[kind]}` : names(ids);
    for (const b of buttons(".note")) {
      const id = `${b.dataset.key}-${kind}`;
      b.classList.toggle("playing", playing.has(id));
      b.setAttribute("aria-busy", String(!!job?.ids.includes(id)));
    }
    for (const [el, id] of [
      [$("solo"), current().id],
      [$("second"), other],
    ]) {
      const on =
        (playing.size === 1 && playing.has(id)) ||
        (job?.play && job.ids.length === 1 && job.ids[0] === id);
      el.setAttribute(
        "aria-label",
        (on ? "Arrêter " : "Écouter ") +
          items.get(id).label +
          " sur le graphique",
      );
      el.setAttribute("aria-busy", String(!!job?.ids.includes(id)));
      el.classList.toggle("playing", !!on);
      el.querySelector("path").setAttribute(
        "d",
        on ? "M8 8h8v8H8z" : "M10 7.5 17 12l-7 4.5Z",
      );
    }
    const message =
      player.error ||
      (job
        ? `Préparation · ${join(job.ids)}…`
        : playing.size
          ? `Lecture · ${join([...playing])}`
          : player.ready.length
            ? player.last?.play
              ? "Lecture terminée."
              : `Prêt · ${join(player.ready)}.`
            : kind === "mp3"
              ? "Écoutez le Do4 de la visite, sans ses effets."
              : "Choisissez une note pour l’écouter.");
    text("status", message);
    $("status").classList.toggle("error", !!player.error);
    $("stop").setAttribute("aria-disabled", String(!player.busy));
    transport();
    metrics();
  }
  function render() {
    const a = current();
    if (!items.has(other) || other === a.id) {
      other =
        kind === "mp3" ? "C4-flac" : `${key === "A5" ? "A0" : "A5"}-${kind}`;
    }
    pressed("[data-kind]", "kind", kind);
    pressed("[data-view]", "view", view);
    for (const b of buttons(".note")) {
      const k = b.dataset.key;
      const item = items.get(`${k}-${kind}`);
      b.disabled = !item;
      b.classList.toggle("current", k === key);
      if (k === key) b.setAttribute("aria-current", "true");
      else b.removeAttribute("aria-current");
      const source = item ?? items.get(`${k}-flac`);
      preview(b.querySelector("svg"), source.analysis.preview);
      b.setAttribute(
        "aria-label",
        item
          ? "Écouter " +
              source.label +
              " · " +
              fmt(source.analysis.frames / source.analysis.rate, 2) +
              " secondes"
          : `${source.label} indisponible en témoin`,
      );
    }
    $("all").disabled = kind === "mp3";
    text(
      "prepare",
      kind === "mp3" ? "Préparer le témoin" : "Préparer sans jouer",
    );
    const packed = group().reduce((sum, id) => sum + items.get(id).bytes, 0);
    text(
      "version",
      kind === "mp3"
        ? "MP3 de la visite · Do4 seul, sans effets"
        : kind === "flac"
          ? `Prises originales · ${fmt(packed / 1e6, 2)} Mo pour quatre`
          : `Copies légères · ${fmt(packed / 1e3)} ko pour quatre`,
    );
    text("active", a.label);
    const options = [...items.values()]
      .filter((o) => o.id !== a.id)
      .sort(
        (l, r) =>
          Number(r.key === key) - Number(l.key === key) ||
          Number(r.kind === kind) - Number(l.kind === kind),
      );
    $("other").replaceChildren(
      ...options.map((i) => new Option(i.label, i.id)),
    );
    $("other").value = other;
    compare(view, a, items.get(other));
    const next = new URL(location.href);
    next.search = new URLSearchParams({
      note: data.notes.find((n) => n.key === key).name,
      version: versions[kind],
      vue: view,
      autre: other,
    });
    history.replaceState(null, "", next);
    refresh();
  }

  for (const note of data.notes) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "note";
    button.dataset.key = note.key;
    button.innerHTML =
      '<span class="name"><strong></strong><small></small></span><svg aria-hidden="true" class="mini" viewBox="0 0 192 44" preserveAspectRatio="none"></svg><svg class="play" width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="14.5" fill="none" stroke="currentColor"/><path d="M13 10.5 22 16l-9 5.5Z" fill="currentColor"/></svg>';
    button.querySelector("strong").textContent = note.name;
    button.querySelector("small").textContent =
      `${fmt(440 * 2 ** ((note.midi - 69) / 12), 2)} Hz`;
    button.addEventListener("click", () => {
      const prev = current();
      key = note.key;
      if (other === current().id) other = prev.id;
      else if (
        prev.key !== key &&
        items.get(other)?.key === prev.key &&
        items.get(other)?.kind !== "mp3"
      )
        other = `${key}-${items.get(other).kind}`;
      player.request([current().id]);
      if (prev.key !== key) render();
    });
    $("notes").append(button);
  }
  for (const button of buttons("[data-kind]"))
    button.addEventListener("click", () => {
      if (kind === button.dataset.kind) return;
      const prev = current();
      player.stop(false);
      kind = button.dataset.kind;
      if (kind === "mp3") key = "C4";
      other = kind === "mp3" && prev.key !== "C4" ? "C4-flac" : prev.id;
      render();
    });
  for (const b of buttons("[data-view]"))
    b.addEventListener("click", () => {
      view = b.dataset.view;
      render();
    });
  function audition(id) {
    if (
      (player.voices.size === 1 && [...player.voices][0].id === id) ||
      (player.job?.play &&
        player.job.ids.length === 1 &&
        player.job.ids[0] === id)
    )
      player.stop();
    else player.request([id]);
  }
  $("solo").addEventListener("click", () => audition(current().id));
  $("second").addEventListener("click", () => audition(other));
  $("other").addEventListener("change", (e) => {
    if (player.last?.ids[0] === other || player.job?.ids[0] === other)
      player.stop(false);
    other = e.target.value;
    render();
  });
  $("all").addEventListener("click", () => player.request(group()));
  $("prepare").addEventListener("click", () => player.request(group(), false));
  $("stop").addEventListener("click", () => player.stop());
  $("release").addEventListener("click", () => player.release());
  $("level").addEventListener("input", (e) => {
    player.volume(Number(e.target.value));
    text("levelValue", `${fmt(player.level)} %`);
    if (player.level > 0 && player.error.startsWith("Volume")) player.stop();
  });
  const interrupt = () => {
    if (player.busy) player.stop();
  };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) interrupt();
  });
  window.addEventListener("blur", interrupt);
  window.addEventListener("pagehide", interrupt);
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") interrupt();
    if (
      event.repeat &&
      event.target instanceof HTMLButtonElement &&
      ["Enter", " "].includes(event.key)
    )
      event.preventDefault();
  });
  alive.addEventListener("change", transport);
  const table = document.createElement("table");
  table.innerHTML =
    "<caption>Prises à 48 kHz · décodage de cette visite</caption><thead><tr><th>Note</th><th>Octets</th><th>Durée<br>(s)</th><th>PCM<br>(Mio)</th><th>Décodage<br>(ms)</th></tr></thead>";
  const list = table.createTBody();
  for (const entry of items.values()) {
    const row = list.insertRow();
    row.id = entry.id;
    const name = document.createElement("th");
    name.scope = "row";
    row.append(name);
    for (const title of ["Octets", "Durée (s)", "PCM (Mio)", "Décodage (ms)"])
      row.insertCell().dataset.title = title;
  }
  $("tables").append(table);
  text(
    "method",
    "Durée et mémoire PCM calculées sur les trames décodées par " +
      data.engine +
      " à 48 kHz. Un tiret indique un décodage non observé ici. Les délais sont ponctuels. Les valeurs d’attaque sont les premiers franchissements de −45 puis −35 dB sous le maximum RMS, sur deux fenêtres de suite.",
  );
  $("mesures").addEventListener("toggle", metrics);
  function openSection() {
    if (!["#mesures", "#sources"].includes(location.hash)) return;
    const details = $(location.hash.slice(1));
    details.open = true;
    metrics();
    details.querySelector("summary").focus({ preventScroll: true });
    details.scrollIntoView();
  }
  for (const a of buttons("nav a"))
    a.addEventListener("click", () => {
      if (location.hash === a.hash) openSection();
    });
  window.addEventListener("hashchange", openSection);
  $("startup").hidden = true;
  document.querySelector("main").hidden = false;
  render();
  openSection();
}
main().catch((error) => {
  console.error(error);
  $("startup").hidden = false;
  text(
    "startup",
    "Mesures indisponibles. Vérifiez le serveur local puis rechargez la page.",
  );
});
