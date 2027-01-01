import "./study.css";
import "./hybrid.css";
import { Acoustic } from "./acoustic.mjs";
import { Piano, keys as keyboard } from "../../jouer/piano";
import { project, course } from "./transport.mjs";
import { lastMeasure, nameOf, Cursor } from "./cursor.mjs";
import { angles, dialogs, icon, top } from "./parts.mjs";
import {
  bounds,
  rangeLabel,
  installNavigation,
  layout,
  marker,
  updateIndex,
} from "./programme.mjs";
import { readSettings, Session, writeSettings } from "./session.mjs";

const byId = (id) => document.getElementById(id);
const all = (s) => document.querySelectorAll(s);
const body = document.body;
export function mount({
  piano,
  stop,
  resize,
  wake,
  windowAt,
  select,
  refresh,
  render,
  reduced,
}) {
  const params = readSettings(new URL(parent.location.href));
  const audio = new Acoustic(piano, wake);
  const state = Object.assign(new Session(params, new Cursor(params, audio)), {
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
  const cameras = { programme: "e", analyse: "d", contemplation: "e" };
  let freeCamera = "c",
    freeStart,
    freeFocus,
    freeLast;
  let lastStatus, lastKeys;
  function pressed(button, on) {
    button.setAttribute("aria-pressed", String(on));
  }
  function label(button, text) {
    button.title = text;
    button.setAttribute("aria-label", text);
  }
  function locate() {
    if (
      self !== parent &&
      (!window.frameElement || !parent.document.querySelector(".play-space"))
    )
      return;
    const url = new URL(parent.location.href);
    writeSettings(url, {
      ...state.query,
      detail: state.hidden ? "immersion" : byId("record").open ? "fiche" : null,
      camera: camera === (state.analysis ? "d" : "e") ? null : camera,
      reperes: state.guides ? null : "0",
    });
    if (!state.library && !params.size && !url.searchParams.has("rep-jeu"))
      return;
    if (parent.location.href !== url.href)
      parent.history.replaceState(parent.history.state, "", url);
  }
  function transportStatus() {
    return [
      cursor.at,
      cursor.turn,
      cursor.running,
      audio.pending,
      cursor.finished,
      audio.error,
    ].join("/");
  }
  function refreshCursor() {
    // A warm restart may finish before the next frame. Compare against
    // the last rendered label, including synchronous input handlers.
    lastStatus = transportStatus();
    byId("play-error").textContent = audio.error;
    wake();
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
    byId("round").textContent = audio.pending
      ? "Chargement"
      : finished
        ? "Fin"
        : loop
          ? `Tour ${turn}`
          : "";
    const run = byId("run");
    const paused = !running && !finished && cursor.time > cursor.clock.from;
    if (!loop && paused) byId("round").textContent = "Pause";
    const glyph = running ? "pause" : finished ? "reset" : "start";
    if (run.dataset.glyph !== glyph) {
      run.dataset.glyph = glyph;
      run.innerHTML = icon(glyph);
    }
    label(
      run,
      audio.pending
        ? "Annuler le chargement"
        : running
          ? "Mettre en pause"
          : finished
            ? "Relire avec son"
            : paused
              ? "Reprendre avec son"
              : "Lire avec son",
    );
    byId("previous").disabled = at === first;
    byId("next-measure").disabled = at === last;
    const seek = byId("seek");
    seek.value = String(at);
    seek.setAttribute("aria-valuetext", title);
    seek.style.setProperty("--value", `${(at / lastMeasure) * 100}%`);
    const pass = byId("pass");
    pass.querySelector("span").textContent =
      cursor.whole && !loop ? "Passage" : bounds(cursor);
    label(
      pass,
      cursor.whole && !loop
        ? "Choisir un passage ou une boucle"
        : rangeLabel(cursor) + " · Modifier",
    );
    pass.toggleAttribute("data-selected", !cursor.whole || loop);
    pressed(byId("again"), loop);
    byId("rate").value = String(rate);
    document.querySelectorAll(".ticks i").forEach((el, i) => {
      el.classList.toggle("outside", i < first || i > last);
      el.classList.toggle("marked", !cursor.whole && i >= first && i <= last);
    });
    if (state.analysis) updateIndex(cursor);
    locate();
  }
  function pause() {
    cursor.pause();
    refreshCursor();
  }
  function go(n) {
    cursor.seek(n);
    refreshCursor();
  }

  const lab = byId("lab");
  const instrument = document.querySelector(".instrument");
  lab.insertAdjacentHTML(
    "afterbegin",
    `${top}<section id="repertoire" aria-label="Répertoire"></section>`,
  );
  lab.insertAdjacentHTML("beforeend", dialogs);
  installNavigation(lab);
  const error = document.createElement("div");
  error.id = "play-error";
  error.setAttribute("role", "alert");
  lab.append(error);

  const page = byId("repertoire");
  const header = lab.querySelector("header");
  const host = parent.document.documentElement;
  const fitIndex = () => {
    if (state.library && state.analysis && !state.hidden) updateIndex(cursor);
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
    if (!state.enter(screen)) return;
    cameras[previous] = camera;
    camera = cameras[screen];
    compose();
    resize();
    showCamera(camera, true);
    if (!focus) return;
    // Keep keyboard focus on a visible control when its original page disappears.
    const target = state.landing
      ? page.querySelector(`[data-enter="${previous}"]`)
      : byId("run");

    target.focus({ preventScroll: true });
  }
  function branch(library, first = false) {
    if (!first && library === state.library) return;
    if (!first && library) {
      freeCamera = body.dataset.view;
      freeStart = +byId("range").value;
      freeLast = piano.last;
      freeFocus = Number(
        byId("board").querySelector('[tabindex="0"]')?.dataset.midi,
      );
    }
    state.switchActivity(library);
    stop();
    piano.delay = 0;
    lastKeys = null;
    byId("latch").checked = false;
    if (body.classList.contains("clean")) byId("hide").click();
    if (state.hidden) hide(false);
    body.classList.toggle("reading", library);
    byId("board").inert = library;
    page.hidden = !library;
    pressed(byId("library"), library);
    pressed(byId("free"), !library);
    for (const p of all(":popover-open")) p.hidePopover();
    if (library) {
      refreshCursor();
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
      if (freeStart !== undefined) {
        piano.last = freeLast;
        windowAt(freeStart);
        const key = byId("board").querySelector(
          '[data-midi="' + freeFocus + '"]',
        );
        if (key && !key.hidden) windowAt(freeStart, freeFocus);
      }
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
    if (d.record !== undefined) return modal("record");
    if (d.measure !== undefined) return go(Number(d.measure));
    switch (button.id) {
      case "free":
        return branch(false);
      case "library":
        if (state.library) return enter("programme", e.detail === 0);
        branch(true);
        if (e.detail === 0)
          byId(state.landing ? "exercise" : "run").focus({
            preventScroll: true,
          });
        return;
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
        cursor.start();
        refreshCursor();
        break;
      case "previous":
        return go(cursor.at - 1);
      case "next-measure":
        return go(cursor.at + 1);
      case "rewind":
        return go(cursor.first);
      case "again":
        cursor.repeat();
        refreshCursor();
        break;
      case "pass":
        modal("excerpt");
        byId("single").textContent = cursor.at
          ? "Boucler la mesure " + cursor.at
          : "Boucler la levée";
        byId("from").value = String(cursor.first);
        byId("to").value = String(cursor.last);
        byId("loop").checked = cursor.loop;
        byId("issue").textContent = "";
        break;
      case "single":
        byId("from").value = byId("to").value = String(cursor.at);
        byId("loop").checked = true;
        byId("issue").textContent = "";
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
    const from = +byId("from").value,
      to = +byId("to").value,
      loop = byId("loop").checked;
    if (from === cursor.first && to === cursor.last && !cursor.finished) {
      if (loop !== cursor.loop) cursor.repeat();
    } else if (!cursor.range(from, to, loop)) {
      byId("issue").textContent =
        "La fin doit suivre le début ou coïncider avec lui.";
      byId("to").focus();
      return;
    }
    byId("excerpt").close();
    refreshCursor();
  };
  page.addEventListener("change", (e) => {
    if (e.target.id !== "exercise") return;
    cursor.choose(e.target.value);
    compose();
    byId("exercise").focus();
    resize();
  });
  page.addEventListener("input", (e) => {
    if (e.target.id === "seek") go(Number(e.target.value));
    if (e.target.id === "rate") {
      cursor.speed(Number(e.target.value));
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
      e.key === "Escape" &&
      state.library &&
      cursor.running &&
      !e.repeat &&
      !e.target.matches?.("input,select")
    ) {
      e.preventDefault();
      pause();
      byId("run").focus({ preventScroll: true });
    }
  };
  document.addEventListener("keydown", hotkey);
  parent.document.addEventListener("keydown", hotkey);
  window.addEventListener("pagehide", () => {
    window.removeEventListener("resize", fitIndex);
    host.removeAttribute("data-calm");
    parent.document.removeEventListener("keydown", hotkey);
  });
  return {
    get active() {
      return state.library;
    },
    pause() {
      if (state.library && cursor.running) pause();
    },
    draw() {
      const t = cursor.sample();
      if (transportStatus() !== lastStatus) {
        refreshCursor();
      }
      if (state.landing) {
        piano.held.clear();
        piano.hits.clear();
        piano.pedals.clear();
      } else project(piano, cursor.clock.score, t);
      const keys = [...piano.held.values(), piano.pedals.size, piano.last].join(
        "/",
      );
      if (lastKeys !== keys) {
        refresh();
        lastKeys = keys;
      }
      piano.delay = course;
      const still = reduced();
      const poses = keyboard.map((k) =>
        Piano.prototype.pose.call(piano, k.midi, t, still),
      );
      render(poses);
      if (!state.landing) {
        page.dataset.position = String(t);
        const contacts = poses.filter((p) => p.hammer === 1).length;
        if (+page.dataset.contacts !== contacts)
          page.dataset.contacts = String(contacts);
        const progress = byId("progress");
        const fraction = cursor.progress;
        if (!still) progress.style.transform = "scaleX(" + fraction + ")";
        if (state.analysis) {
          const mark = byId("mark");
          const beat = cursor.finished
            ? "Fin"
            : cursor.at === 0
              ? "Levée"
              : "Temps " + (1 + Math.floor(fraction * 4)) + " / 4";
          if (mark.textContent !== beat) mark.textContent = beat;
        }
        const held = byId("held"),
          forte = byId("forte");
        const count = piano.held.size;
        const message = count
          ? count + " touche" + (count === 1 ? "" : "s")
          : "Touches libres";
        if (held.textContent !== message) held.textContent = message;
        const down = piano.pedals.size > 0;
        if (!forte.textContent || forte.hasAttribute("data-down") !== down) {
          forte.toggleAttribute("data-down", down);
          forte.textContent = down ? "Forte enfoncée" : "Forte relâchée";
        }
      }
      if (cursor.clock.running) wake();
    },
  };
}
