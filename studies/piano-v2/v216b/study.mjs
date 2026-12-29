// V2.16-B reuses the silent controls and visual clock of V2.16-A.
import { lastMeasure, nameOf, stepMs } from "../v216a/cursor.mjs";
import { angles, dialogs, icon, poses, top } from "../v216a/parts.mjs";
import {
  installNavigation,
  layout,
  marker,
  updateIndex,
} from "./programme.mjs";
import { readSettings, Session, writeSettings } from "./session.mjs";

const byId = (id) => document.getElementById(id);
const all = (s) => document.querySelectorAll(s);
const body = document.body;
const params = readSettings(new URL(parent.location.href));
const state = Object.assign(new Session(params), {
  pose: Object.hasOwn(poses, params.get("geste"))
    ? params.get("geste")
    : "repos",
  guides: params.get("reperes") !== "0",
  hidden: false,
});
const { cursor } = state;
let camera =
  !state.landing && Object.hasOwn(angles, params.get("camera"))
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
  writeSettings(url, {
    ...state.query,
    detail: state.hidden ? "immersion" : byId("record").open ? "fiche" : null,
    camera: camera === (state.analysis ? "d" : "e") ? null : camera,
    geste: state.pose === "repos" ? null : state.pose,
    reperes: state.guides ? null : "0",
  });
  if (parent.location.href !== url.href)
    parent.history.replaceState(parent.history.state, "", url);
}
function refreshCursor() {
  clearTimeout(timer);
  cursor.tick(now());
  body.toggleAttribute("data-loop", cursor.loop);
  body.toggleAttribute("data-running", cursor.running);
  if (state.landing) {
    byId("bookmark").textContent = marker(cursor);
    locate();
    return;
  }
  const { at, first, last, running, finished, rate, loop, turn } = cursor;
  const title = nameOf(at);
  byId("measure").innerHTML =
    at === 0
      ? "Levée"
      : `<span>Mes. </span>${at}<span class="of"> / ${lastMeasure}</span>`;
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
  document.querySelectorAll(".ticks i").forEach((el, i) => {
    el.classList.toggle("outside", i < first || i > last);
    el.classList.toggle("marked", !cursor.whole && i >= first && i <= last);
  });
  if (state.analysis) updateIndex(cursor, title);
  if (running)
    timer = setTimeout(
      refreshCursor,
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
  lab.insertAdjacentHTML("beforeend", dialogs);
  installNavigation(lab);
  const page = byId("repertoire");
  const header = lab.querySelector("header");
  const host = parent.document.documentElement;
  const fitIndex = () => {
    if (state.library && state.analysis && !state.hidden)
      updateIndex(cursor, nameOf(cursor.at));
  };
  window.addEventListener("resize", fitIndex);
  const restore = () => {
    if (state.hidden) hide(false);
  };
  function hide(hidden) {
    state.hidden = hidden;
    body.classList.toggle("calm", hidden);
    host.toggleAttribute("data-calm", hidden);
    byId(hidden ? "reveal" : "plain").focus({ preventScroll: true });
    locate();
  }
  function showCamera(id, reset = false) {
    camera = id;
    if (!state.landing) pressed(byId("marks"), state.guides && camera === "d");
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
  function compose() {
    body.dataset.variant = state.variant;
    body.classList.toggle("analysis", state.analysis);
    byId("library").title = state.landing
      ? "Répertoire"
      : "Retour au programme";
    byId("approach").value = state.screen;
    for (const mode of ["analyse", "contemplation"])
      pressed(byId(mode), state.screen === mode);
    layout(page, state);
    if (state.library) page.querySelector(".stage-slot").append(instrument);
    if (!state.landing) updatePose();
    refreshCursor();
  }
  function enter(screen, focus = false) {
    const previous = state.screen;
    if (!state.enter(screen, now())) return;
    camera = state.analysis ? "d" : "e";
    compose();
    resize();
    showCamera(camera, true);
    if (!focus) return;
    // Keep keyboard focus on a visible control when its original page disappears.
    let target = byId(screen);
    if (state.landing)
      target = page.querySelector(`[data-enter="${previous}"]`);
    else if (!target.offsetWidth) target = byId("approach");
    target.focus({ preventScroll: true });
  }
  function branch(library, first = false) {
    if (!first && library === state.library) return;
    if (!first && library) freeCamera = body.dataset.view;
    stop();
    byId("latch").checked = false;
    if (body.classList.contains("clean")) byId("hide").click();
    if (state.hidden) hide(false);
    state.switchActivity(library, now());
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
      fitIndex();
    } else {
      refreshCursor();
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
    locate();
  }
  byId("record").addEventListener("close", locate);
  byId("approach").onchange = (e) =>
    enter(e.target.value, e.target.value === "programme");
  byId("angle").onchange = (e) => showCamera(e.target.value);
  compose();
  branch(state.library, true);
  if (state.library && params.get("detail") === "fiche") modal("record");
  if (state.library && !state.landing && params.get("detail") === "immersion")
    hide(true);
  byId("options").addEventListener("click", (event) => {
    if (!state.library) return;
    event.preventDefault();
    modal("record");
  });
  lab.addEventListener("click", (e) => {
    const button = e.target.closest("button");
    if (!button || button.disabled) return;
    const d = button.dataset;
    if (d.enter) return enter(d.enter, e.detail === 0);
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
        if (state.library) return enter("programme", e.detail === 0);
        return branch(true);
      case "programme":
      case "contemplation":
      case "analyse":
        return enter(button.id, e.detail === 0);
      case "plain":
        return hide(true);
      case "reveal":
        return hide(false);
      case "shrink":
        return byId("full").click();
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
    window.removeEventListener("resize", fitIndex);
    host.removeAttribute("data-calm");
    parent.document.removeEventListener("keydown", hotkey);
  });
}
