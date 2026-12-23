import type { Part } from "../grand-key/assembly";
import { clamp, phases } from "../grand-key/motion";
import type { View } from "../grand-key/views";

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
    text: "La touche bascule. À l’arrière, le pilote soulève le chevalet de mécanique. Le bâton pousse le rouleau et le marteau monte.",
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
    name: "Repos final",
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
export const stepIndex = (p: number) =>
  p >= phases.damped
    ? 7
    : Math.max(
        0,
        lesson.findLastIndex((s) => p >= s.at - 1e-8),
      );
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
  (p === phases.damped ? "etouffement" : `p${p.toFixed(7)}`);
export const layers = [
  "Meuble et couvercle",
  "Cadre en fonte",
  "Cordes et chevilles",
  "Table d’harmonie",
  "Clavier, mécanique et pédales",
] as const;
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
    layer: 0,
    text: "Le couvercle pivote autour de ses charnières. La béquille le maintient ouvert au-dessus du plan des cordes.",
  },
  lyre: {
    label: "Pédales",
    image: "lyre",
    layer: 4,
    text: "La pédale forte soulève les étouffoirs. La pédale douce décale la mécanique. Les pédales restent au repos dans ce parcours.",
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
    layer: 2,
    text: "Les cordes s’enroulent autour des chevilles d’accord. L’accordeur les tourne pour ajuster la tension.",
  },
  board: {
    label: "Table d’harmonie",
    image: "table",
    layer: 3,
    text: "Les chevalets communiquent la vibration des cordes à cette grande surface de bois. Elle met l’air en mouvement.",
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
export const layerState = ["Visible", "Fantôme", "Masqué"];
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
