import { Cursor, lastMeasure, nameOf, stepMs } from "./cursor.mjs";
import {
  angles,
  composition,
  dialogs,
  icon,
  poses,
  proof,
  top,
  variants,
} from "./parts.mjs";

const byId = (id) => document.getElementById(id);
const all = (s) => document.querySelectorAll(s);
const body = document.body;
const params = new URLSearchParams(parent.location.search);
const keys = Object.keys(variants);
const cursor = Cursor.fromParams(params);
const state = {
  variant: keys.includes(params.get("variant"))
    ? params.get("variant")
    : keys[0],
  analysis: params.get("vue") === "analyse",
  library: params.get("jeu") !== "libre",
  pose: Object.hasOwn(poses, params.get("geste"))
    ? params.get("geste")
    : "repos",
  guides: params.get("reperes") !== "0",
  hidden: false,
};
let camera = Object.hasOwn(angles, params.get("camera"))
  ? params.get("camera")
  : state.analysis
    ? "d"
    : "e";
let freeCamera = "c";
let timer;
const now = () => performance.now();

// A demonstration of one motion. The visual index never controls the model.
export function illustrate(positions) {
  if (!state.library || !state.analysis) return;
  positions[60 - 21] = {
    down: state.pose !== "repos",
    lift: state.pose !== "repos",
    hammer: state.pose === "frappe" ? 1 : 0,
    flash: false,
  };
}

function pressed(button, on) {
  button.setAttribute("aria-pressed", String(on));
}
function label(button, text) {
  button.title = text;
  button.setAttribute("aria-label", text);
}
function locate() {
  const url = new URL(parent.location.href);
  for (const [k, v] of Object.entries({
    variant: state.variant,
    vue: state.analysis ? "analyse" : null,
    jeu: state.library ? null : "libre",
    ...cursor.query,
    camera: camera === (state.analysis ? "d" : "e") ? null : camera,
    geste: state.pose === "repos" ? null : state.pose,
    reperes: state.guides ? null : "0",
  })) {
    if (v === null) url.searchParams.delete(k);
    else url.searchParams.set(k, v);
  }
  parent.history.replaceState(null, "", url);
}
function refreshCursor() {
  const { at, first, last, running, finished, rate, loop, turn } = cursor;
  const title = nameOf(at);
  byId("measure").innerHTML =
    at === 0 ? "Levée" : `<span>Mes. </span>${at} / ${lastMeasure}`;
  byId("measure").setAttribute("aria-label", title);
  byId("round").textContent = finished ? "Fin" : loop ? `Tour ${turn}` : "";
  const run = byId("run");
  const glyph = running ? "pause" : finished ? "reset" : "start";
  if (run.dataset.glyph !== glyph) {
    run.dataset.glyph = glyph;
    run.innerHTML = icon(glyph);
    label(
      run,
      running
        ? "Suspendre le parcours"
        : finished
          ? "Reparcourir les mesures"
          : "Parcourir les mesures",
    );
  }
  byId("previous").disabled = at === first;
  byId("next-measure").disabled = at === last;
  const seek = byId("seek");
  seek.value = String(at);
  seek.setAttribute("aria-valuetext", title);
  seek.style.setProperty("--value", `${(at / lastMeasure) * 100}%`);
  const passage = cursor.whole ? "Passage" : `${first || "L"}–${last || "L"}`;
  byId("pass").querySelector("span").textContent = passage;
  label(
    byId("pass"),
    (cursor.whole ? "Choisir le passage" : `Passage ${passage} inclus`) +
      (loop ? " · Répétition activée" : " · Régler la répétition"),
  );
  pressed(byId("again"), loop);
  byId("rate").value = String(rate);
  body.toggleAttribute("data-loop", loop);
  body.toggleAttribute("data-running", running);
  document.querySelectorAll(".ticks i").forEach((el, i) => {
    el.classList.toggle("outside", i < first || i > last);
    el.classList.toggle("marked", !cursor.whole && i >= first && i <= last);
  });
  for (const b of all("[data-measure]")) {
    const n = Number(b.dataset.measure);
    b.toggleAttribute("data-range", !cursor.whole && n >= first && n <= last);
    if (n === at) {
      b.setAttribute("aria-current", "step");
      const strip = b.parentElement;
      if (
        strip.classList.contains("numbers") &&
        strip.scrollWidth > strip.clientWidth
      )
        strip.scrollLeft =
          b.offsetLeft - (strip.clientWidth - b.offsetWidth) / 2;
    } else b.removeAttribute("aria-current");
  }
  if (byId("mark")) {
    const marks = {
      0: "Levée",
      1: "Largo",
      16: "Stretto",
      17: "Forte",
      18: "Diminuendo",
      19: "Piano",
      24: "Pianissimo",
    };
    byId("mark").textContent = marks[at] || title;
  }
  clearTimeout(timer);
  if (running)
    timer = setTimeout(
      () => {
        cursor.tick(now());
        refreshCursor();
      },
      Math.ceil((stepMs - cursor.elapsed) / rate),
    );
  locate();
}
function pause() {
  cursor.pause(now());
  refreshCursor();
}
function go(n) {
  cursor.seek(n);
  refreshCursor();
}

export function mount({ piano, stop, resize, wake, windowAt, select }) {
  const lab = byId("lab");
  const instrument = document.querySelector(".instrument");
  lab.insertAdjacentHTML(
    "afterbegin",
    `${top}<section id="repertoire" aria-label="Répertoire"></section>`,
  );
  lab.insertAdjacentHTML("beforeend", dialogs + proof);
  const page = byId("repertoire");
  const header = lab.querySelector("header");
  const host = parent.document.documentElement;
  const restore = () => {
    if (state.hidden) hide(false);
  };
  function hide(hidden) {
    state.hidden = hidden;
    body.classList.toggle("calm", hidden);
    host.toggleAttribute("data-calm", hidden);
    byId(hidden ? "reveal" : "plain").focus({ preventScroll: true });
  }
  function showCamera(id, reset = false) {
    camera = id;
    pressed(byId("marks"), state.guides && camera === "d");
    byId("angle").value = id;
    byId("angle").disabled = body.classList.contains("paper");
    if (
      !body.classList.contains("paper") &&
      (body.dataset.view !== id || reset)
    )
      byId(id).click();
    for (const b of all("[data-camera]")) {
      pressed(b, b.dataset.camera === id);
      b.disabled = body.classList.contains("paper");
    }
    wake();
    locate();
  }
  function updatePose() {
    for (const b of all("[data-pose]"))
      pressed(b, state.pose === b.dataset.pose);
    byId("explain").textContent = poses[state.pose][1];
    body.classList.toggle("marked", state.guides);
    pressed(byId("marks"), state.guides && camera === "d");
    wake();
  }
  function studio(on) {
    body.classList.toggle("analysis", on);
    state.analysis = on;
    pressed(byId("analyse"), on);
    byId("approach").value = on ? "analyse" : "contemplation";
    pressed(byId("contemplation"), !on);
    updatePose();
    if (state.library) requestAnimationFrame(resize);
  }
  function compose() {
    body.dataset.variant = state.variant;
    byId("design").innerHTML =
      `<span>${String.fromCharCode(65 + keys.indexOf(state.variant))}</span> ${variants[state.variant]}`;
    for (const b of all("#choices [data-variant]"))
      pressed(b, state.variant === b.dataset.variant);
    page.innerHTML = composition(state.variant);
    if (state.library) page.querySelector(".stage-slot").append(instrument);
    studio(state.analysis);
    if (state.library) showCamera(camera);
    refreshCursor();
  }
  function branch(library, first = false) {
    if (!first && library === state.library) return;
    if (!first && library) freeCamera = body.dataset.view;
    stop();
    byId("latch").checked = false;
    if (body.classList.contains("clean")) byId("hide").click();
    if (state.hidden) hide(false);
    state.library = library;
    body.classList.toggle("reading", library);
    byId("board").inert = library;
    page.hidden = !library;
    pressed(byId("library"), library);
    pressed(byId("free"), !library);
    for (const p of all(":popover-open")) p.hidePopover();
    if (library) {
      piano.last = 60;
      page.querySelector(".stage-slot").append(instrument);
      if (body.classList.contains("paper")) select("3d");
      resize();
      windowAt(
        Math.max(0, 23 - Math.floor((52 - Number(byId("range").max)) / 2)),
        60,
      );
      showCamera(camera, true);
    } else {
      pause();
      header.after(instrument);
      if (!body.classList.contains("paper") && body.dataset.view !== freeCamera)
        byId(freeCamera).click();
      if (body.classList.contains("wide")) byId("shrink").hidden = false;
    }
    resize();
    wake();
    locate();
  }
  function modal(id) {
    if (state.library) pause();
    byId(id).showModal();
  }
  function compare(next) {
    state.variant = next;
    if (byId("choices").open) byId("choices").close();
    cursor.tick(now());
    compose();
  }
  function cycle(sign) {
    compare(
      keys[(keys.indexOf(state.variant) + keys.length + sign) % keys.length],
    );
  }

  body.classList.toggle("proofing", params.get("revue") !== "0");
  byId("approach").onchange = (e) => byId(e.target.value).click();
  byId("angle").onchange = (e) => showCamera(e.target.value);
  compose();
  branch(state.library, true);
  byId("options").addEventListener("click", (event) => {
    if (!state.library) return;
    event.preventDefault();
    modal("record");
  });
  lab.addEventListener("click", (e) => {
    const button = e.target.closest("button");
    if (!button || button.disabled) return;
    const d = button.dataset;
    if (d.variant) return compare(d.variant);
    if (d.camera) return showCamera(d.camera, true);
    if (d.pose) {
      state.pose = d.pose;
      state.guides = true;
      showCamera("d");
      updatePose();
      return;
    }
    if (d.record !== undefined) return modal("record");
    if (d.measure !== undefined) return go(Number(d.measure));
    switch (button.id) {
      case "free":
        return branch(false);
      case "library":
        return branch(true);
      case "contemplation":
      case "analyse": {
        const on = button.id === "analyse";
        if (on !== state.analysis) {
          studio(on);
          showCamera(on ? "d" : "e");
        }
        break;
      }
      case "plain":
        return hide(true);
      case "reveal":
        return hide(false);
      case "shrink":
        return byId("full").click();
      case "design":
        return modal("choices");
      case "back-design":
        return cycle(-1);
      case "forward-design":
        return cycle(1);
      case "run":
        if (cursor.running) return pause();
        cursor.start(now());
        refreshCursor();
        break;
      case "previous":
        return go(cursor.at - 1);
      case "next-measure":
        return go(cursor.at + 1);
      case "rewind":
        return go(cursor.first);
      case "again":
        cursor.tick(now());
        cursor.loop = !cursor.loop;
        cursor.turn = 1;
        refreshCursor();
        break;
      case "pass":
        byId("from").value = String(cursor.first);
        byId("to").value = String(cursor.last);
        byId("loop").checked = cursor.loop;
        byId("issue").textContent = "";
        modal("excerpt");
        break;
      case "entire":
        cursor.range(0, lastMeasure);
        byId("excerpt").close();
        refreshCursor();
        break;
      case "marks":
        state.guides = camera !== "d" || !state.guides;
        showCamera("d");
        updatePose();
        break;
    }
  });
  byId("bounds").onsubmit = (e) => {
    e.preventDefault();
    if (
      !cursor.range(
        +byId("from").value,
        +byId("to").value,
        byId("loop").checked,
      )
    ) {
      byId("issue").textContent =
        "La fin doit suivre le début ou coïncider avec lui.";
      byId("to").focus();
      return;
    }
    byId("excerpt").close();
    refreshCursor();
  };
  page.addEventListener("input", (e) => {
    if (e.target.id === "seek") go(Number(e.target.value));
    if (e.target.id === "rate") {
      cursor.speed(Number(e.target.value), now());
      refreshCursor();
    }
  });
  const hotkey = (e) => {
    if (
      e.defaultPrevented ||
      e.metaKey ||
      e.altKey ||
      e.ctrlKey ||
      document.querySelector("dialog[open],:popover-open")
    )
      return;
    if (e.key === "Escape" && state.hidden) {
      e.preventDefault();
      restore();
      return;
    }
    if (
      !state.library ||
      state.hidden ||
      !body.classList.contains("proofing") ||
      e.target.closest(
        "input,textarea,select,canvas,button:not(#proof *),[contenteditable]",
      )
    )
      return;
    if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
      e.preventDefault();
      cycle(e.key === "ArrowLeft" ? -1 : 1);
    }
  };
  document.addEventListener("keydown", hotkey);
  parent.document.addEventListener("keydown", hotkey);
  const freeze = () => {
    if (cursor.running) pause();
  };
  window.addEventListener("blur", freeze);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) freeze();
  });
  window.addEventListener("pagehide", () => {
    clearTimeout(timer);
    host.removeAttribute("data-calm");
    parent.document.removeEventListener("keydown", hotkey);
  });
}
