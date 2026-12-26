import { KeyStroke } from "./gesture";
import { plate } from "./plate";
import { sample, type Pose } from "../piano-v2/regulation";
import { studio } from "./view";
import { attempt, contacts, release, Trace } from "./motion";
import type { WebGLRenderer } from "three";

function referenceHits() {
  const first = new Trace(attempt());
  while (!first.done) first.advance(Infinity);
  return first.hits;
}
export function mount(
  root: ShadowRoot | Document,
  canvas: HTMLCanvasElement,
  embedded?: {
    renderer: WebGLRenderer;
    initial: number | null;
    reduced: boolean;
    save: (amount: number | null) => void;
  },
) {
  const el = <T extends HTMLElement = HTMLButtonElement>(id: string) =>
    root.getElementById(id) as T;

  const overlay = root.querySelector("svg");
  if (!canvas || !overlay) throw Error("Vue 3D absente");
  const draw = studio(canvas, overlay, embedded?.renderer);
  const rise = el<HTMLInputElement>("rise");
  const examples = root.querySelectorAll<HTMLButtonElement>("[data-rise]");
  const params = new URLSearchParams(location.search);
  let replay = false,
    firstHits = 0,
    holdUntil = 0,
    previous = "";
  let angle = 0,
    zoom = false,
    tags = true;
  let steps =
    embedded?.reduced ?? matchMedia("(prefers-reduced-motion: reduce)").matches;
  let trace: Trace | undefined,
    amount = 0,
    hits = 0,
    pose: Pose = sample(0),
    frame = 0,
    last = 0,
    elapsed = 0;
  let state: "start" | "first" | "choose" | "second" | "end" = "start";
  const key = el("key");
  const parts = root.querySelectorAll<HTMLButtonElement>("#parts button");
  const words: Record<string, string> = {
    Rouleau:
      "Petit cylindre fixé au manche du marteau. Il reçoit la poussée du bâton et repose sur le levier.",
    Bâton:
      "Il pousse le rouleau puis pivote pour libérer le marteau. Il doit revenir dessous avant la reprise.",
    Levier:
      "Le levier de répétition soutient le rouleau pendant la remontée. Le bâton peut ainsi reprendre sa place.",
    Attrape:
      "Elle retient le marteau après le rebond. Elle le libère quand la touche remonte.",
  };
  let definition = "",
    compare = false;
  function render() {
    const canCompare = state === "choose" && zoom;
    el("compare").hidden = !canCompare;
    const over = canCompare && compare && tags;
    pressed(el("compare"), over);
    const ready = contacts(pose).ready;
    const ghost = over ? release(ready ? 0.1 : 0.45) : undefined;
    el("legend").hidden = !over;
    if (over)
      el("legend").textContent = ready ? "Bleu · avant" : "Bleu · après";
    const layout = draw(pose, angle, zoom, tags, ghost);
    if (!layout) return;
    const { positions, left, right, top } = layout;
    key.hidden = zoom;
    key.disabled = state === "first" || state === "second";
    key.style.left = `${left}px`;
    key.style.top = `${top}px`;
    key.style.width = `${Math.max(52, right - left)}px`;
    for (const b of parts) {
      const name = b.textContent || "";
      const pos = positions.get(name);
      b.hidden = !pos;
      if (!pos) continue;
      pressed(b, name === definition);
      b.style.left = `${pos[0]}px`;
      b.style.top = `${pos[1]}px`;
      b.classList.toggle("end", name === "Levier" || name === "Attrape");
    }
  }
  function pressed(b: HTMLButtonElement, value: boolean) {
    b.setAttribute("aria-pressed", String(value));
  }
  function explain(title: string, description: string) {
    if (el("title").textContent !== title) el("title").textContent = title;
    if (el("hint").textContent !== description)
      el("hint").textContent = description;
  }
  function refresh() {
    const busy = state === "first" || state === "second";
    const done = state === "end";
    const c = contacts(pose);
    const score = `${hits} frappe${hits > 1 ? "s" : ""}`;
    if (el("score").textContent !== score) el("score").textContent = score;
    root.querySelectorAll("i").forEach((i, n) => {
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
        "Appuyez sur Do4 dans la vue 3D. Touchez le nom d’une pièce pour découvrir son rôle.",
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
        "Glissez Do4 vers le haut. Réappuyez pour tenter la reprise ou comparez les positions à la loupe.",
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
    const level =
      amount === 0
        ? "Au fond"
        : amount === 1
          ? "Complète"
          : contacts(release(amount)).ready
            ? "Partielle"
            : "Insuffisante";
    el("value").textContent =
      state === "start" ? "Au repos" : state === "first" ? "En cours" : level;
    rise.setAttribute("aria-valuetext", el("value").textContent || level);
    if (definition) {
      el("phase").textContent = "Repère · toucher pour fermer";
      explain(definition, words[definition]);
    }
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
      if (state === "first") {
        firstHits = hits;
        embedded?.save(0);
      }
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
    definition = "";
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
    definition = "";
    pause();
    trace = undefined;
    hits = firstHits;
    state = "choose";
    amount = n;
    embedded?.save(n);
    pose = release(n);
    refresh();
  }
  el("reset").onclick = () => {
    definition = "";
    compare = false;
    pause();
    trace = undefined;
    hits = 0;
    amount = 0;
    state = "start";
    embedded?.save(null);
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
    definition = "";
    if (!z) compare = false;
    angle = a;
    zoom = z;
    pressed(el("profile"), !a && !z);
    pressed(el("zoom"), z);
    pressed(el("angle"), !!a && !z);
    refresh();
  }
  el("profile").onclick = () => view(0, false);
  el("angle").onclick = () => view(0.44, false);
  el("zoom").onclick = () => view(0, true);
  el("tags").onclick = () => {
    definition = "";
    tags = !tags;
    if (!tags) compare = false;
    pressed(el("tags"), tags);
    refresh();
  };
  for (const b of parts)
    b.onclick = () => {
      pause();
      definition = definition === b.textContent ? "" : b.textContent || "";
      refresh();
    };
  el("compare").onclick = () => {
    definition = "";
    compare = !compare;
    if (compare) {
      angle = 0;
      tags = true;
      pressed(el("tags"), true);
    }
    refresh();
  };
  let stroke: KeyStroke | undefined;
  function tapKey() {
    if (state === "end") {
      choose(0);
      start();
    } else if (state === "start" || state === "choose") start();
  }
  key.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0 || key.disabled) return;
    key.setPointerCapture(e.pointerId);
    stroke = new KeyStroke(
      e.pointerId,
      e.clientY,
      state === "choose" ? amount : 0,
      Math.min(innerHeight * 0.24, 165),
    );
  };
  key.onpointermove = (e) => {
    if (
      !stroke ||
      stroke.id !== e.pointerId ||
      state === "first" ||
      state === "second"
    )
      return;
    const lift = stroke.read(e.clientY);
    if (lift !== undefined && state !== "start") choose(lift / 100);
  };
  key.onpointerup = (e) => {
    if (stroke?.id !== e.pointerId) return;
    const tap = stroke.tap;
    stroke = undefined;
    if (tap) tapKey();
  };
  key.onclick = (e) => {
    if (e.detail === 0) tapKey();
  };
  key.onlostpointercapture = key.onpointercancel = () => {
    stroke = undefined;
  };
  function dismissDefinition(e: KeyboardEvent) {
    if (e.key === "Escape" && definition) {
      definition = "";
      refresh();
    }
  }
  let origin = 0;
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0 || stroke) return;
    origin = e.clientX - angle * 320;
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (canvas.hasPointerCapture(e.pointerId) && !compare)
      view(Math.max(-0.65, Math.min(0.65, (e.clientX - origin) / 320)), zoom);
  };
  function quiet() {
    stroke = undefined;
    if (frame) {
      pause();
      refresh();
    }
  }
  const watch = new ResizeObserver(render);
  const events = new AbortController();
  const options = { signal: events.signal };
  window.addEventListener("keydown", dismissDefinition, options);
  window.addEventListener("blur", quiet, options);
  window.addEventListener("pagehide", quiet, options);
  window.addEventListener("piano:quiet", quiet, options);
  window.addEventListener(
    "piano:reduce",
    () => {
      quiet();
      steps = true;
      refresh();
    },
    options,
  );
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) quiet();
    },
    options,
  );
  if (!embedded && params.has("planche")) plate(canvas, draw);
  else {
    watch.observe(canvas);
    const preset = Number(params.get("retour"));
    if (embedded ? embedded.initial !== null : [10, 45, 100].includes(preset)) {
      firstHits = referenceHits();
      if (params.get("superposer") === "1") {
        zoom = true;
        compare = true;
        pressed(el("profile"), false);
        pressed(el("zoom"), true);
      }
      choose(embedded?.initial ?? preset / 100);
    } else refresh();
  }

  if (embedded) {
    const dialog = el<HTMLDialogElement>("plate");
    const cases = el("cases");
    el("summary").onclick = () => {
      quiet();
      if (!cases.childElementCount) {
        plate(canvas, draw, {
          main: cases,
          labels: el("leaders"),
          choose: (n) => {
            dialog.close();
            firstHits = referenceHits();
            choose(n);
          },
        });
        render();
      }
      dialog.showModal();
    };
    el("dismiss").onclick = () => dialog.close();
  }
  return {
    render,
    felts(look: Parameters<typeof draw.felts>[0]) {
      draw.felts(look);
      render();
    },
    dispose() {
      pause();
      events.abort();
      watch.disconnect();
      canvas.onpointerdown = canvas.onpointermove = null;
      draw.dispose();
    },
  };
}
