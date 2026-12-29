import { Clock, cases, section, project, course } from "./transport.mjs";
import { keys, key } from "../../jouer/piano";
const el = (id) => document.getElementById(id);
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
function text(id, value) {
  if (el(id).textContent !== value) el(id).textContent = value;
}
export function mount({ piano, wake, refresh, stop, resize, draw }) {
  let clock,
    active = false,
    signature = "",
    delay;
  const choose = el("case"),
    seek = el("seek"),
    panel = el("passage");
  cases.forEach((s, i) => choose.add(new Option(s.label, i)));
  function mode(on) {
    active = on;
    document.body.classList.toggle("reading", on);
    el("board").inert = on;
    el("reader").hidden = !on;
    el("free").setAttribute("aria-pressed", String(!on));
    el("library").setAttribute("aria-pressed", String(on));
    signature = "";
  }
  function load() {
    clock = new Clock(cases[+choose.value]);
    clock.rate(+el("rate").value, performance.now());
    for (const id of ["first", "last"]) {
      el(id).replaceChildren();
      for (let i = 1; i <= clock.score.length / section; i++)
        el(id).add(new Option(i, i));
    }
    wake();
  }
  function open() {
    if (active) return;
    stop();
    el("latch").checked = false;
    delay = piano.delay;
    piano.delay = course;
    mode(true);
    load();
    resize();
  }
  function close() {
    if (!active) return;
    panel.hidePopover();
    clock = null;
    piano.delay = delay;
    mode(false);
  }
  function pause() {
    if (active) clock.seek(clock.position(performance.now()));
    wake();
  }
  el("free").onclick = () => {
    if (active) stop();
  };
  el("library").onclick = open;
  el("halt").onclick = () => {
    stop();
    el("free").focus();
  };
  choose.onchange = load;
  el("run").onclick = () => {
    if (clock.running) pause();
    else clock.play(performance.now());
    wake();
  };
  seek.oninput = () => {
    clock.seek(+seek.value);
    wake();
  };
  el("rate").onchange = (e) => {
    clock.rate(+e.target.value, performance.now());
    wake();
  };
  panel.onbeforetoggle = (e) => {
    if (e.newState === "open") {
      pause();
      el("first").value = clock.from / section + 1;
      el("last").value = clock.to / section;
    }
  };
  el("first").onchange = () => {
    if (+el("first").value > +el("last").value)
      el("last").value = el("first").value;
  };
  el("last").onchange = () => {
    if (+el("last").value < +el("first").value)
      el("first").value = el("last").value;
  };
  for (const id of ["once", "repeat", "all"])
    el(id).onclick = () => {
      if (id === "all") clock.passage(1, clock.score.length / section, false);
      else {
        clock.passage(+el("first").value, +el("last").value, id === "repeat");
        clock.play(performance.now());
      }
      panel.hidePopover();
      el("pass").focus();
      wake();
    };
  return {
    open,
    close,
    pause,
    get active() {
      return active;
    },
    draw() {
      const t = clock.position(performance.now());
      const end = t === clock.to;
      project(piano, clock.score, end ? clock.score.length : t);
      const poses = keys.map((k) => piano.pose(k.midi, t, reduced.matches));
      draw(poses);
      const notes = [...piano.held.values()];
      const count = poses.filter((p) => p.lift).length;
      const forte = piano.pedals.size > 0;
      const next = [piano.last, count, forte, ...notes].join();
      if (next !== signature) {
        signature = next;
        refresh();
        text(
          "notes",
          notes.map((n) => key(n).name).join(" · ") || "Touches libres",
        );
        text("damp", count + " / 68 étouffoirs levés");
        text("foot", forte ? "Forte active" : "Forte au repos");
        el("foot").classList.toggle("on", forte);
      }
      seek.min = clock.from;
      seek.max = clock.to;
      seek.value = Math.floor(t);
      seek.style.setProperty(
        "--value",
        (100 * (t - clock.from)) / (clock.to - clock.from) + "%",
      );
      text("time", (t / 1000).toFixed(2).replace(".", ",") + " s");
      text(
        "run",
        clock.running
          ? "Pause"
          : end
            ? "Rejouer"
            : t === clock.from
              ? "Lire"
              : "Reprendre",
      );
      text(
        "state",
        clock.running
          ? "Lecture"
          : end
            ? "Fin"
            : t === clock.from
              ? "Prêt"
              : "En pause",
      );
      const index = Math.min(Math.floor(t / section) + 1, clock.to / section);
      text("section", "§ " + index + "/" + clock.score.length / section);
      text(
        "pass",
        clock.loop || clock.from || clock.to !== clock.score.length
          ? (clock.loop ? "↻ " : "§ ") +
              (clock.from / section + 1) +
              "–" +
              clock.to / section
          : "Passage",
      );
      if (clock.running) wake();
    },
  };
}
