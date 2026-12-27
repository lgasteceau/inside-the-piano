import type { Part } from "../grand-key/assembly";
import type { View } from "../grand-key/views";
import { clamp, departure, phases } from "./regulation";

// Eight reading stops. The physical damper event still fires on the way home.
export const lesson = [
  {
    id: "repos",
    at: phases.rest,
    name: "Repos",
    title: "Repos",
    part: "key",
    view: "balance",
    text: "Posez le doigt sur le Do4. Le bâton d’échappement est sous le rouleau du marteau. Le feutre de l’étouffoir repose sur les cordes.",
    next: "Enfoncer la touche",
  },
  {
    id: "transmission",
    at: phases.transmission,
    name: "Transmission",
    title: "Transmission",
    part: "lever",
    view: "balance",
    text: "Le pilote soulève le chevalet de mécanique. Le bâton pousse le rouleau. À mi-course du marteau, l’étouffoir commence à se lever.",
    next: "Suivre le bâton",
  },
  {
    id: "echappement",
    at: phases.escapement,
    name: "Échappement",
    title: "Échappement",
    part: "jack",
    view: "escape",
    text: "Le bâton atteint la butée et se dérobe sous le rouleau. Le marteau termine sa course librement, même si la touche reste enfoncée.",
    next: "Voir la frappe",
  },
  {
    id: "frappe",
    at: phases.strike,
    name: "Frappe",
    title: "Frappe",
    part: "hammer",
    view: "strike",
    text: "Le feutre du marteau frappe les trois cordes du Do4 par-dessous. La vibration passe au chevalet de la table d’harmonie. Le son commence.",
    next: "Voir le rebond",
  },
  {
    id: "rebond",
    at: phases.rebound,
    name: "Rebond",
    title: "Rebond",
    part: "hammer",
    view: "check",
    text: "Le marteau s’écarte des cordes. L’attrape reçoit sa queue et le retient pour éviter une seconde frappe.",
    next: "Maintenir la touche",
  },
  {
    id: "tenue",
    at: phases.held,
    name: "Tenue",
    title: "Touche maintenue",
    part: "damper",
    view: "mute",
    text: "La touche reste enfoncée. L’étouffoir levé laisse les cordes vibrer librement. Le son décroît tandis que le marteau reste à distance.",
    next: "Relever un peu",
  },
  {
    id: "retour",
    at: phases.partialRelease,
    name: "Retour partiel",
    title: "Relâchement partiel",
    part: "fork",
    view: "escape",
    text: "L’attrape libère le marteau. Le levier de répétition soutient le rouleau pendant que le bâton se replace sous lui.",
    next: "Relâcher la touche",
  },
  {
    id: "relachement",
    at: phases.released,
    name: "Relâchement",
    title: "Relâchement complet",
    part: "damper",
    view: "mute",
    text: "Sans pédale forte, l’étouffoir redescend et freine la vibration des cordes. La touche et le marteau reviennent au repos.",
    next: "Vérifier le geste",
  },
] as const satisfies readonly {
  id: string;
  at: number;
  name: string;
  title: string;
  part: Part;
  view: View;
  text: string;
  next: string;
}[];
export type Moment = (typeof lesson)[number];
export const number = (n: number) => String(n + 1).padStart(2, "0");
export function stepIndex(p: number) {
  if (p >= phases.damped) return 7;
  if (p > phases.held) return 6;
  if (p > phases.strike && p < phases.rebound) return 4;
  if (p > 0 && p < phases.transmission) return 1;
  return Math.max(
    0,
    lesson.findLastIndex((s) => p >= s.at - 1e-8),
  );
}
// Between the eight lesson stops the contact labels must remain true even
// when a learner pauses or jumps to a setting from the clock.
const pushing = {
  ...lesson[1],
  title: "Début de la transmission",
  text: "La touche pivote. Le pilote soulève le chevalet de mécanique et le marteau monte. L’étouffoir repose encore sur les cordes.",
  next: "Voir la transmission",
};
const lifting = {
  ...lesson[1],
  part: "damper",
  view: "mute",
  title: "Levée de l’étouffoir",
  text: "À mi-course du marteau, l’arrière de la touche atteint le levier d’étouffoir. Le feutre commence à quitter les cordes.",
  next: "Voir la transmission",
} as const;
const falling = {
  ...lesson[4],
  title: "Rebond du marteau",
  text: "Le marteau s’éloigne déjà des cordes. La touche reste enfoncée. La queue du marteau s’approche de l’attrape.",
  next: "Voir l’attrape",
};
const returning = {
  ...lesson[6],
  title: "Début du relâchement",
  text: "Le doigt remonte. Le levier de répétition soutient le rouleau pendant que le bâton revient sous lui. L’étouffoir reste levé.",
  next: "Voir le retour partiel",
};
const seated = {
  ...lesson[7],
  title: "Retour de l’étouffoir",
  text: "Le feutre rejoint les cordes et freine leur vibration. La touche et le marteau poursuivent leur retour au repos.",
  next: "Finir le geste",
};
export function momentAt(p: number) {
  if (p > 0 && p < phases.transmission - 1e-8)
    return p < departure ? pushing : lifting;
  if (p > phases.strike && p < phases.rebound - 1e-8) return falling;
  if (p > phases.held && p < phases.partialRelease - 1e-8) return returning;
  if (p >= phases.damped && p < 1) return seated;
  return lesson[stepIndex(p)];
}
export function advance(p: number, delta: number) {
  const next =
    delta > 0
      ? lesson.find((e) => e.at > p + 1e-8)
      : lesson.findLast((e) => e.at < p - 1e-8);
  return next?.at ?? (delta > 0 ? 1 : 0);
}
// Equal distances on the rail give equal space to the concepts, not to time.
export function position(p: number) {
  const i = Math.max(
    0,
    lesson.findLastIndex(({ at }) => at <= p),
  );
  if (i === 7) return 7;
  return i + clamp((p - lesson[i].at) / (lesson[i + 1].at - lesson[i].at));
}
export function fromPosition(value: number) {
  const i = Math.min(6, Math.floor(clamp(value, 0, 7)));
  return lesson[i].at + clamp(value - i) * (lesson[i + 1].at - lesson[i].at);
}
export function phaseFrom(text: string | null) {
  const named = lesson.find((s) => s.id === text);
  if (named) return named.at;
  if (text === "etouffement") return phases.damped;
  if (text === "levee") return departure;
  if (text?.startsWith("p") && /^p0\.\d+$/.test(text))
    return clamp(Number(text.slice(1)));
  if (!text || !/^\d{1,3}(?:\.\d+)?$/.test(text)) return 0;
  // Links from the approved static prototype used a scale of 0–100.
  return clamp(
    Number(text) / (text.includes(".") && Number(text) <= 1 ? 1 : 100),
  );
}
export const phasesLink = (p: number) =>
  lesson.find((s) => Math.abs(p - s.at) < 1e-8)?.id ??
  (p === phases.damped
    ? "etouffement"
    : p === departure
      ? "levee"
      : `p${p.toFixed(7)}`);
export const atlas = {
  keys: {
    label: "Clavier",
    image: "keys",
    layer: 4,
    text: "Chaque touche est un levier. Quand le doigt enfonce l’avant, l’arrière se soulève et entraîne la mécanique.",
  },
  strings: {
    label: "Cordes",
    image: "strings",
    layer: 2,
    text: "Trois cordes d’acier vibrent à l’unisson pour ce Do4. Les chevalets transmettent leurs vibrations à la table d’harmonie.",
  },
  cover: {
    label: "Couvercle",
    image: "hinge",
    layer: 7,
    text: "Le couvercle pivote autour de ses charnières. La béquille le maintient ouvert au-dessus du plan des cordes.",
  },
  lyre: {
    label: "Pédales",
    image: "lyre",
    layer: 5,
    text: "Sur ce piano à queue, la douce décale la mécanique. Au centre, la sostenuto retient les étouffoirs déjà levés. À droite, la forte les lève tous.",
  },
  frame: {
    label: "Cadre en fonte",
    image: "fonte",
    layer: 1,
    text: "Le cadre résiste à la tension des cordes. Ses traverses laissent voir les registres grave, médium et aigu.",
  },
  pins: {
    label: "Chevilles",
    image: "pins",
    layer: 8,
    text: "Les cordes s’enroulent autour des chevilles d’accord. L’accordeur les tourne pour ajuster la tension.",
  },
  board: {
    label: "Table d’harmonie",
    image: "table",
    layer: 3,
    text: "Les chevalets communiquent la vibration des cordes à cette grande surface de bois. Elle met l’air en mouvement.",
  },
  action: {
    label: "Mécanique",
    image: "touches",
    layer: 6,
    text: "Sous les cordes, le chevalet et le bâton lancent le marteau. Isolez la mécanique du Do4 pour suivre son mouvement.",
  },
  casework: {
    label: "Meuble",
    image: "open",
    layer: 0,
    text: "La ceinture épouse la forme de la table d’harmonie. Les trois pieds portent l’ensemble du piano.",
  },
} as const;
export type Item = keyof typeof atlas;
export const items = Object.keys(atlas) as Item[];
export const settings = {
  ferme: "Fermé",
  ouvert: "Ouvert",
  demonte: "Démonté",
  eclate: "Éclaté",
};
export type Setting = keyof typeof settings;
export const configurations = Object.keys(settings) as Setting[];
export const angles = {
  ensemble: "Vue 3/4",
  profil: "Profil",
  dessus: "Dessus",
};
export type Angle = keyof typeof angles;
export const readings = {
  action: "Mécanique",
  coupe: "Coupe",
  detail: "Détail",
  ghost: "En place",
};
export type Reading = keyof typeof readings;
export const layerState = ["Visible", "Translucide", "Masquée"];
export const keyNames: Partial<Record<Part, string>> = {
  key: "Touche",
  lever: "Chevalet de mécanique",
  jack: "Bâton d’échappement",
  fork: "Levier de répétition",
  hammer: "Marteau",
  damper: "Étouffoir",
  lift: "Levier d’étouffoir",
  strings: "Cordes",
};
