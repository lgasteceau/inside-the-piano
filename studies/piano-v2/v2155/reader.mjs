import { project, course } from "../v2152/transport.mjs";
import { Clock, cases } from "../v2154b/score.mjs";
import { Acoustic } from "./acoustic.mjs";
import { Piano, keys, key } from "../../jouer/piano";
const el = (id) => document.getElementById(id);
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
function text(id, value) {
  if (el(id).textContent !== value) el(id).textContent = value;
}
export function mount({ piano, wake, refresh, stop, resize, draw }) {
  const audio = new Acoustic(piano, wake);
  el("mute").setAttribute("aria-pressed", "true");
  el("mute").onclick = () => {
    pause();
    audio.muted = !audio.muted;
    if (audio.muted) piano.mute();
    text("mute", audio.muted ? "Sans son" : "Avec son");
    el("mute").setAttribute("aria-pressed", String(!audio.muted));
  };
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
    el("sound").hidden = on;
    document.body.classList.toggle("reading", on);
    el("board").inert = on;
    el("reader").hidden = !on;
    el("free").setAttribute("aria-pressed", String(!on));
    el("library").setAttribute("aria-pressed", String(on));
    signature = "";
  }
  function load() {
    audio.pause(clock, true);
    clock = new Clock(cases[+choose.value]);
    clock.rate(+el("rate").value, performance.now());
    // Keep input bounds synchronous even before the next animation frame.
    seek.min = clock.from;
    seek.max = clock.to;
    seek.value = clock.from;
    for (const id of ["first", "last"]) {
      el(id).replaceChildren();
      for (let i = clock.score.first; i <= clock.count; i++)
        el(id).add(new Option(i || "Levée", i));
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
    audio.pause(clock, true);
    panel.hidePopover();
    clock = null;
    piano.delay = delay;
    mode(false);
  }
  function pause() {
    if (active) audio.pause(clock);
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
    if (clock.running || audio.pending) pause();
    else audio.start(clock);
    wake();
  };
  seek.oninput = () => {
    audio.pause(clock, true);
    clock.seek(+seek.value);
    wake();
  };
  el("rate").onchange = (e) => {
    const resume = clock.running || audio.pending;
    pause();
    clock.rate(+e.target.value, 0);
    if (resume) audio.start(clock);
    wake();
  };
  panel.onbeforetoggle = (e) => {
    if (e.newState === "open") {
      pause();
      el("first").value = clock.first;
      el("last").value = clock.last;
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
      audio.pause(clock, true);
      if (id === "all") clock.passage(clock.score.first, clock.count, false);
      else {
        clock.passage(+el("first").value, +el("last").value, id === "repeat");
        audio.start(clock);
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
      const t = audio.sample(clock);
      const end = t === clock.to;
      project(piano, clock.score, end ? clock.score.length : t);
      const poses = keys.map((k) =>
        Piano.prototype.pose.call(piano, k.midi, t, reduced.matches),
      );
      // During the initial audio lead-in, hold a boundary strike just below contact.
      if (!audio.muted && clock.running && audio.now() < clock.anchor)
        for (const [n, at] of piano.hits)
          if (at === t) poses[n - 21].hammer = 0.98;
      draw(poses);
      if (audio.trace && clock.running)
        audio.trace.frames.push({
          t,
          now: audio.now(),
          hits: keys.filter((k, i) => poses[i].hammer === 1).map((k) => k.midi),
        });
      const notes = [...piano.held.values()];
      const count = poses.filter((p) => p.lift).length;
      const forte = piano.pedals.size > 0;
      const next = [piano.last, count, forte, ...notes].join();
      if (next !== signature) {
        signature = next;
        refresh();
        text(
          "notes",
          notes.length > 6
            ? notes.length +
                " touches · " +
                key(Math.min(...notes)).name +
                " – " +
                key(Math.max(...notes)).name
            : notes.map((n) => key(n).name).join(" · ") || "Touches libres",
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
      text(
        "time",
        clock.score.length >= 60000
          ? Math.floor(t / 60000) +
              ":" +
              String(Math.floor(t / 1000) % 60).padStart(2, "0")
          : "" + (t / 1000).toFixed(2).replace(".", ",") + " s",
      );
      text(
        "run",
        audio.pending
          ? "Annuler"
          : audio.error
            ? "Réessayer"
            : clock.running
              ? "Pause"
              : end
                ? "Rejouer"
                : t === clock.from
                  ? "Lire"
                  : "Reprendre",
      );
      text(
        "state",
        audio.error ||
          (audio.pending
            ? "Préparation"
            : clock.running
              ? "Lecture"
              : end
                ? "Fin"
                : t === clock.from
                  ? "Prêt"
                  : "En pause"),
      );
      const index = Math.min(
        clock.score.bounds.filter((x) => x <= t).length - 1 + clock.score.first,
        clock.last,
      );
      text("section", index ? "M. " + index + "/" + clock.count : "Levée");
      text(
        "pass",
        clock.loop || clock.from || clock.to !== clock.score.length
          ? (clock.loop ? "↻ " : "§ ") + clock.first + "–" + clock.last
          : "Passage",
      );
      if (clock.running) wake();
    },
  };
}
