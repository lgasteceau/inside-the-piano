import { phases } from "./regulation";

export const trail = {
  marteau: {
    name: "Marteau",
    title: "Le rebond",
    view: "strike",
    text: "Après la frappe, le marteau s’écarte des cordes. Qu’est-ce qui vibre encore quand vous gardez la touche enfoncée ?",
  },
  cordes: {
    name: "Cordes",
    title: "Trois cordes, un Do4",
    view: "vibration",
    text: "Le marteau frappe les trois cordes à l’unisson. Le schéma ralentit et amplifie leur mouvement.",
  },
  chevalet: {
    name: "Chevalet",
    title: "Le chevalet de table",
    view: "length",
    text: "Les cordes appuient sur le chevalet collé à la table et lui transmettent leur vibration. Le chevalet de mécanique, lui, entraîne le marteau.",
  },
  table: {
    name: "Table et air",
    title: "La table d’harmonie",
    view: "length",
    text: "Le chevalet fait vibrer la table. Sa grande surface met l’air en mouvement. Les variations de pression se propagent jusqu’à l’oreille.",
  },
  etouffoir: {
    name: "Étouffoir",
    title: "Le retour du feutre",
    view: "mute",
    text: "Au relâchement, le feutre revient sur les trois cordes et amortit leur vibration.",
  },
} as const;
export type Stop = keyof typeof trail;
export const stops = Object.keys(trail) as Stop[];
export function scene(
  stop: Stop,
  section = stop === "chevalet" || stop === "table",
) {
  return section
    ? { reading: "coupe" as const, detail: null }
    : { reading: "detail" as const, detail: trail[stop].view };
}
export function eventAt(p: number) {
  if (p === 0) return "Au repos · feutre posé";
  if (p < phases.strike) return "Le marteau monte";
  if (p === phases.strike) return "Contact du marteau";
  if (p < phases.held) return "Le marteau rebondit";
  if (p === phases.held) return "Touche tenue · cordes libres";
  if (p < phases.damped) return "La touche remonte";
  return "Étouffoir posé · son amorti";
}

// The bridge detail and the full soundboard keep separate camera memories.
export function boardView(n: {
  mode: string;
  after: Stop | null;
  reading: string;
}) {
  return (
    n.mode === "comprendre" && n.after === "table" && n.reading === "detail"
  );
}
