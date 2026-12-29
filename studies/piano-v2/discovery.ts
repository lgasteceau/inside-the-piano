import { radiationFrom } from "./radiation-state";
import { softFields, softFrom } from "./soft-state";
import { sostenutoFields, sostenutoFrom } from "./sostenuto-state";
import { registerFields, registersFrom } from "../registers/state";
import { phaseFrom } from "./course";
import { stops } from "./trail";
import { focusViews, navFrom, pedalFrom, type Visit } from "./visit";

export const courses = [
  {
    id: "geste",
    name: "Le geste",
    question: "Qu’est-ce qui lance le marteau ?",
    active: (v: Visit) =>
      !v.nav.repeating && !v.nav.registers && !v.nav.sustain && !v.nav.after,
    open: (v: Visit) => v.chooseCourse(false),
  },
  {
    id: "apres",
    name: "Après la frappe",
    question: "Comment la vibration atteint-elle l’air ?",
    active: (v: Visit) => !!v.nav.after,
    open: (v: Visit) => v.chooseCourse(true),
  },
  {
    id: "pedale",
    name: "Les pédales",
    question: "Que changent les trois pédales de ce piano ?",
    active: (v: Visit) => v.nav.sustain,
    open: (v: Visit) => v.choosePedal(v.pedalChoice),
  },
  {
    id: "registres",
    name: "Du grave à l’aigu",
    question: "Pourquoi de longues cordes dans le grave ?",
    active: (v: Visit) => v.nav.registers,
    open: (v: Visit) => v.chooseRegisters(),
  },
  {
    id: "repetition",
    name: "La répétition",
    question: "Jusqu’où relever la touche ?",
    active: (v: Visit) => v.nav.repeating,
    open: (v: Visit) => v.chooseRepetition(),
  },
] as const;
export type Course = (typeof courses)[number];
export const currentCourse = (v: Visit) =>
  courses.find((c) => c.active(v)) ?? courses[0];
// The catalogue asks the broad question. A view can narrow it to the
// current experiment without losing the name of the parent lesson.
export function questionFor(v: Visit) {
  const { sustain, pedalView, registers, strings } = v.nav;
  if (sustain) {
    if (pedalView === "sostenuto")
      return "Peut-on prolonger une note sans prolonger les suivantes ?";
    if (pedalView === "soft") return "Où frappe le marteau ?";
    return "Pourquoi le son persiste-t-il ?";
  }
  if (registers) {
    if (strings.view === 3) return "Où passent les cordes ?";
    if (strings.view === 2) return "De quoi dépend la hauteur du son ?";
    if (strings.view === 1) return "Que voit-on sous la loupe ?";
  }
  return currentCourse(v).question;
}
const key = "inside-piano.comprendre.v1";
const fields = [
  "parcours",
  "etape",
  "rayonnement",
  "mesure",
  "remontee",
  "comparatif",
  "plan",
  "detail",
  "phase",
  "vitesse",
  ...registerFields,
  ...softFields,
  ...sostenutoFields,
];
function recall() {
  try {
    const q = new URLSearchParams(localStorage.getItem(key) ?? "");
    if (courses.some((c) => c.id === q.get("parcours"))) return q;
  } catch {
    /* Private browsing may disable storage. */
  }
  return null;
}
// Ordinary links always start with the approved C finish. The experiment
// and earlier A/B review links are available on the local preview only.
export function previewQuery(params: URLSearchParams, hostname: string) {
  const q = new URLSearchParams(params);
  const local = ["127.0.0.1", "localhost", "[::1]"].includes(hostname);
  if (
    local &&
    (q.get("etude") === "feutres" ||
      ["A", "B", "interieur"].includes(q.get("rendu") ?? ""))
  ) {
    q.set("etude", "feutres");
  } else {
    q.delete("etude");
    q.delete("rendu");
  }
  return q;
}
export function entry(params: URLSearchParams, saved = recall()) {
  const q = new URLSearchParams(params);
  const direct = [...fields, "cadre", "grand", "temoin", "capture"].some((k) =>
    q.has(k),
  );
  const welcome = !direct && (q.get("visite") === "premiere" || !saved);
  if (!direct && !welcome && saved && q.get("mode") === "comprendre") {
    for (const name of fields) {
      const value = saved.get(name);
      if (value) q.set(name, value);
    }
  }
  return { q, welcome, direct };
}
export function courseQuery(v: Visit, landing: boolean, camera = false) {
  if (landing) return new URLSearchParams("mode=comprendre&visite=premiere");
  const q = v.query(camera);
  if (v.nav.mode === "comprendre") q.set("parcours", currentCourse(v).id);
  return q;
}

export function remember(q: URLSearchParams) {
  if (!q.has("parcours") || q.get("mode") !== "comprendre") return;
  const data = new URLSearchParams();
  for (const name of fields) {
    const value = q.get(name);
    if (value) data.set(name, value);
  }
  const text = data.toString();
  try {
    if (localStorage.getItem(key) !== text) localStorage.setItem(key, text);
  } catch {
    /* Continue without persistence. */
  }
}
export function resume(v: Visit, q = recall()) {
  const course = courses.find((c) => c.id === q?.get("parcours"));
  if (!q || !course) {
    v.toggle("comprendre");
    return;
  }
  if (course.id === "pedale") {
    const view = pedalFrom(q);
    v.choosePedal(view);
    if (view === "soft") v.editShift(softFrom(q));
    else if (view === "sostenuto") v.patch({ sostenuto: sostenutoFrom(q) });
    else v.patch({ panorama: q.get("plan") === "piano" });
    return;
  }
  course.open(v);
  if (v.nav.registers) {
    v.editStrings(registersFrom(q));
    return;
  }
  if (v.nav.repeating) {
    const { preparation, comparative } = navFrom(q);
    v.patch({ preparation, comparative });
  }
  if (v.nav.after) {
    const stop = stops.find((k) => k === q.get("etape")) ?? "marteau";
    const plan = q.get("plan");
    v.follow(
      stop,
      plan === "coupe" ? true : plan === "detail" ? false : undefined,
    );
    if (stop === "table") {
      const { radiation, survey } = radiationFrom(q);
      v.patch({ radiation });
      v.readSurvey(survey);
    }
  }
  v.clock.setRate(q.get("vitesse") === "reel" ? "real" : "slow");
  void v.clock.seek(phaseFrom(q.get("phase")));
  if (!v.nav.after) {
    const detail = Object.keys(focusViews).find(
      (name): name is keyof typeof focusViews => name === q.get("detail"),
    );
    v.read(v.nav.fallback ? "coupe" : navFrom(q).reading, detail ?? null);
  }
}
