import { plate } from "./plate";
import { sample, type Pose } from "../piano-v2/regulation";
import { studio } from "./view";
import { attempt, contacts, release, Trace } from "./motion";
const el = <T extends HTMLElement = HTMLButtonElement>(id: string) =>
  document.getElementById(id) as T;
const canvas = document.querySelector("canvas");
const overlay = document.querySelector("svg");
if (!canvas || !overlay) throw Error("Vue 3D absente");
const draw = studio(canvas, overlay);
const rise = el<HTMLInputElement>("rise");
const examples = document.querySelectorAll<HTMLButtonElement>("[data-rise]");
const params = new URLSearchParams(location.search);
let replay = false,
  firstHits = 0,
  holdUntil = 0,
  previous = "";
let angle = 0,
  zoom = false,
  tags = true;
let steps = matchMedia("(prefers-reduced-motion: reduce)").matches;
let trace: Trace | undefined,
  amount = 0,
  hits = 0,
  pose: Pose = sample(0),
  frame = 0,
  last = 0,
  elapsed = 0;
let state: "start" | "first" | "choose" | "second" | "end" = "start";
function render() {
  draw(pose, angle, zoom, tags);
}
function pressed(b: HTMLButtonElement, value: boolean) {
  b.setAttribute("aria-pressed", String(value));
}
function explain(title: string, description: string) {
  el("title").textContent = title;
  el("hint").textContent = description;
}
function refresh() {
  const busy = state === "first" || state === "second";
  const done = state === "end";
  const c = contacts(pose);
  el("score").textContent = `${hits} frappe${hits > 1 ? "s" : ""}`;
  document.querySelectorAll("i").forEach((i, n) => {
    i.classList.toggle("on", n < hits);
  });
  el("phase").textContent =
    busy && replay
      ? "Relecture · Total conservé"
      : state === "start" || state === "first"
        ? "01 / Première frappe"
        : state === "choose"
          ? "02 / Relâchement"
          : state === "second"
            ? "03 / Seconde pression"
            : "Résultat de l’essai";
  if (busy) {
    const point = trace?.current;
    const label = point?.label;
    if (replay && point && point.time <= 900)
      explain(
        "Retour choisi",
        "La touche remonte jusqu’à la position de départ du second essai.",
      );
    else if (label === "Frappe")
      explain(
        "Contact avec les cordes",
        "Le marteau termine son vol libre. La frappe est comptée ici.",
      );
    else if (label === "Échappement")
      explain(
        "Le bâton s’échappe",
        "Le bâton vient de pousser le rouleau. Il pivote pour laisser voler le marteau.",
      );
    else if (label === "Rebond")
      explain(
        "Le marteau rebondit",
        "L’attrape reçoit la queue du marteau. Le bâton reste sur le côté.",
      );
    else if (pose.phase > 0.44 && pose.phase < 0.65)
      explain(
        "Le marteau rebondit",
        "Le marteau quitte les cordes et retombe vers l’attrape.",
      );
    else if (pose.phase >= 0.34 && pose.phase < 0.44)
      explain(
        "Vol libre",
        "Le bâton est dégagé. Le marteau poursuit seul sa course.",
      );
    else if (state === "second" && !contacts(release(amount)).ready)
      explain(
        "Le bâton reste décalé",
        "La touche redescend sans relancer le marteau.",
      );
    else
      explain(
        "Le bâton pousse le rouleau",
        "Le marteau monte vers les cordes. Suivez la pointe du bâton.",
      );
  } else if (state === "start")
    explain(
      "Comment rejouer la note ?",
      "Frappez le Do4, puis laissez remonter la touche juste assez pour relancer le marteau.",
    );
  else if (done) {
    if (hits === 2)
      explain(
        amount === 1 ? "Retour complet" : "Deux frappes, retour partiel",
        amount === 1
          ? "Le marteau repart du repos. Essayez maintenant de moins relever la touche."
          : "Le bâton a retrouvé sa place avant le retour complet. Il a pu relancer le marteau.",
      );
    else
      explain(
        "Pas de seconde frappe",
        amount
          ? "Le bâton était encore décalé. Laissez remonter la touche davantage avant de réappuyer."
          : "La touche est restée au fond. L’attrape retient toujours le marteau.",
      );
  } else if (c.caught)
    explain(
      "Marteau retenu",
      "L’attrape retient le marteau. Remontez la touche ou tentez de réappuyer dès maintenant.",
    );
  else if (amount === 1)
    explain(
      "Retour au repos",
      "La touche est en haut. Le bâton est replacé sous le rouleau, prêt pour une nouvelle frappe.",
    );
  else if (c.ready)
    explain(
      "Bâton en place",
      "Le levier soutient le rouleau. Le bâton est revenu dessous avant le retour complet de la touche.",
    );
  else
    explain(
      "Bâton encore décalé",
      "L’attrape a lâché le marteau. Le levier soutient le rouleau, mais le bâton reste sur le côté.",
    );
  const locked = state === "start" || busy;
  rise.disabled = locked;
  rise.value = String(Math.round(amount * 100));
  el("value").textContent = `${rise.value} %`;
  for (const b of examples) {
    b.disabled = locked;
    pressed(b, !locked && b.dataset.rise === rise.value);
  }
  pressed(el("step"), steps);
  el("go").textContent = busy
    ? steps
      ? "Étape suivante"
      : frame
        ? "Pause"
        : "Continuer"
    : state === "start"
      ? "Frapper et tenir"
      : done
        ? "Revoir l’essai"
        : "Réappuyer";
  render();
}
function pause() {
  cancelAnimationFrame(frame);
  frame = 0;
  last = 0;
}
function advance(t: number) {
  if (!trace) return;
  if (!steps && t < holdUntil) {
    last = t;
    frame = requestAnimationFrame(advance);
    return;
  }
  if (last) elapsed += t - last;
  last = t;
  const n = trace.hits;
  trace.advance(elapsed, steps);
  if (!replay) hits += trace.hits - n;
  if (steps) elapsed = trace.current.time;
  if (trace.hits > n && !steps) holdUntil = t + 420;
  pose = trace.current.pose;
  if (trace.done) {
    pause();
    if (state === "first") firstHits = hits;
    state = state === "first" ? "choose" : "end";
    trace = undefined;
  } else if (!steps) frame = requestAnimationFrame(advance);
  const key = [
    state,
    steps,
    frame !== 0,
    pose.phase >= 0.34,
    pose.phase >= 0.44,
    pose.phase > 0.44,
    trace?.current.label,
    replay && elapsed <= 900,
  ].join();
  if (previous === key && !steps) render();
  else refresh();
  previous = key;
}
function start() {
  if (frame) {
    pause();
    refresh();
    return;
  }
  previous = "";
  if (!trace) {
    replay = state === "end";
    holdUntil = 0;
    const stroke = attempt(state === "start" ? undefined : amount);
    if (replay) {
      const back = Array.from({ length: 181 }, (_, i) => ({
        pose: release((amount * i) / 180),
        label: i === 180 ? "Position choisie" : "",
        time: i * 5,
      }));
      trace = new Trace([
        ...back,
        ...stroke.slice(1).map((s) => ({ ...s, time: s.time + 900 })),
      ]);
    } else trace = new Trace(stroke);
    state = state === "start" ? "first" : "second";
    elapsed = 0;
  }
  last = 0;
  advance(performance.now());
}
function choose(n: number) {
  pause();
  trace = undefined;
  hits = firstHits;
  state = "choose";
  amount = n;
  pose = release(n);
  refresh();
}
el("reset").onclick = () => {
  pause();
  trace = undefined;
  hits = 0;
  amount = 0;
  state = "start";
  pose = sample(0);
  refresh();
};
el("step").onclick = () => {
  pause();
  holdUntil = 0;
  steps = !steps;
  refresh();
};
el("go").onclick = start;
rise.oninput = () => choose(Number(rise.value) / 100);
for (const b of examples)
  b.onclick = () => choose(Number(b.dataset.rise) / 100);
function view(a: number, z: boolean) {
  angle = a;
  zoom = z;
  pressed(el("profile"), !a && !z);
  pressed(el("zoom"), z);
  pressed(el("angle"), !!a && !z);
  render();
}
el("profile").onclick = () => view(0, false);
el("angle").onclick = () => view(0.44, false);
el("zoom").onclick = () => view(0, true);
el("tags").onclick = () => {
  tags = !tags;
  pressed(el("tags"), tags);
  render();
};
let origin = 0;
canvas.onpointerdown = (e) => {
  origin = e.clientX - angle * 320;
  canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove = (e) => {
  if (canvas.hasPointerCapture(e.pointerId))
    view(Math.max(-0.65, Math.min(0.65, (e.clientX - origin) / 320)), zoom);
};
window.onblur = () => {
  if (frame) {
    pause();
    refresh();
  }
};
if (params.has("planche")) plate(canvas, draw);
else {
  new ResizeObserver(render).observe(canvas);
  const preset = Number(params.get("retour"));
  if ([10, 45, 100].includes(preset)) {
    const first = new Trace(attempt());
    while (!first.done) first.advance(Infinity);
    firstHits = first.hits;
    choose(preset / 100);
  } else refresh();
}
