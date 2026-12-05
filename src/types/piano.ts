export type InstrumentType = "grand" | "upright";
export type ChapterId = 1 | 2 | 3 | 4;
export type CameraPreset = "three-quarter" | "profile" | "top";

export interface PedalState {
  sustain: boolean;
  unaCorda: boolean;
}

export const INSTRUMENT_NAMES = {
  grand: "Piano à queue",
  upright: "Piano droit",
} satisfies Record<InstrumentType, string>;

export const PARTS = {
  key: { name: "Touche", role: "Pivote et transmet le geste au chevalet de mécanique." },
  action: { name: "Chevalet de mécanique", role: "Reçoit le mouvement de la touche et porte le bâton d’échappement." },
  jack: { name: "Bâton d’échappement", role: "Pousse le marteau puis s’efface avant l’impact." },
  hammer: { name: "Marteau", role: "Frappe la corde avec sa tête de feutre, puis rebondit." },
  damper: { name: "Étouffoir", role: "Se soulève pour libérer la corde et revient contre elle pour arrêter la vibration." },
  strings: { name: "Cordes", role: "Vibrent après la frappe et transmettent leur mouvement au chevalet de table." },
  bridge: { name: "Chevalet de table", role: "Couple les cordes à la table d’harmonie." },
  soundboard: { name: "Table d’harmonie", role: "Panneau d’épicéa qui transmet la vibration à l’air." },
  "repetition-lever": { name: "Levier de répétition", role: "Soutient le marteau assez haut pour que le bâton se réarme au relâchement partiel." },
  "bridle-strap": { name: "Lanière de rappel", role: "Aide le ressort à ramener le marteau du piano droit au repos." },
  "return-spring": { name: "Ressort de rappel", role: "Ramène le marteau du piano droit vers sa butée de repos." },
} as const;

export type PartId = keyof typeof PARTS;

export const PART_HOMOLOGY = {
  key: { grand: "key", upright: "key" },
  action: { grand: "action", upright: "action" },
  jack: { grand: "jack", upright: "jack" },
  hammer: { grand: "hammer", upright: "hammer" },
  damper: { grand: "damper", upright: "damper" },
  strings: { grand: "strings", upright: "strings" },
  bridge: { grand: "bridge", upright: "bridge" },
  soundboard: { grand: "soundboard", upright: "soundboard" },
  "repetition-lever": { grand: "repetition-lever", upright: "action" },
  "bridle-strap": { grand: "action", upright: "bridle-strap" },
  "return-spring": { grand: "action", upright: "return-spring" },
} satisfies Record<PartId, Record<InstrumentType, PartId>>;

export const PART_INSTRUMENT = {
  "repetition-lever": "grand",
  "bridle-strap": "upright",
  "return-spring": "upright",
} satisfies Partial<Record<PartId, InstrumentType>>;

interface Chapter {
  title: string;
  shortTitle: string;
  question: string;
  overview: string;
  defaultNote: number;
  pedal: keyof PedalState | null;
  visibleParts: readonly PartId[];
}

export const CHAPTERS: Record<ChapterId, Chapter> = {
  1: {
    title: "L’impulsion",
    shortTitle: "L’impulsion",
    question: "Comment une touche met-elle le marteau en mouvement ?",
    overview: "La touche pivote, soulève le chevalet de mécanique et pousse le marteau. Le bâton d’échappement se retire avant la frappe pour laisser le marteau rebondir librement.",
    defaultNote: 60,
    pedal: null,
    visibleParts: ["key", "action", "jack", "hammer", "damper", "strings", "bridle-strap", "return-spring"],
  },
  2: {
    title: "La vibration",
    shortTitle: "La vibration",
    question: "Pourquoi une note peut-elle avoir une, deux ou trois cordes ?",
    overview: "Dans l’extrême grave, le cuivre augmente la masse de la corde d’acier. Dans l’aigu, trois cordes fines vibrent à l’unisson. Le chevalet transmet leur mouvement à la table d’harmonie.",
    defaultNote: 33,
    pedal: null,
    visibleParts: ["hammer", "strings", "bridge", "soundboard"],
  },
  3: {
    title: "Le silence et la résonance",
    shortTitle: "Le silence",
    question: "Pourquoi le son continue-t-il après le relâchement de la touche ?",
    overview: "La pédale forte lève tous les étouffoirs présents. La corde frappée reste libre et d’autres cordes peuvent vibrer par sympathie. Dans l’aigu extrême, certaines cordes sont déjà sans étouffoir.",
    defaultNote: 64,
    pedal: "sustain",
    visibleParts: ["key", "hammer", "strings", "damper", "bridge", "soundboard"],
  },
  4: {
    title: "Nuances et répétition",
    shortTitle: "La répétition",
    question: "Jusqu’où faut-il relâcher la touche pour rejouer la note ?",
    overview: "Dans le piano à queue, le levier de répétition soutient le marteau pendant le réarmement. La pédale douce décale la mécanique du queue et rapproche les marteaux des cordes sur le droit.",
    defaultNote: 67,
    pedal: "unaCorda",
    visibleParts: ["key", "action", "jack", "hammer", "strings", "repetition-lever", "bridle-strap", "return-spring"],
  },
};

export const CHAPTER_IDS = [1, 2, 3, 4] as const;
export const PEDALS_UP: PedalState = { sustain: false, unaCorda: false };

export function partExists(part: PartId, instrument: InstrumentType) {
  const owner = (PART_INSTRUMENT as Partial<Record<PartId, InstrumentType>>)[part];
  return owner === undefined || owner === instrument;
}

export function stringCount(note: number): 1 | 2 | 3 {
  if (note < 40) return 1;
  if (note < 54) return 2;
  return 3;
}

export function noteHasDamper(note: number) {
  return note < 89;
}

export function noteName(note: number, language: "fr" | "en" = "fr") {
  const names = language === "fr"
    ? ["Do", "Do♯", "Ré", "Ré♯", "Mi", "Fa", "Fa♯", "Sol", "Sol♯", "La", "La♯", "Si"]
    : ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  return `${names[note % 12]}${Math.floor(note / 12) - 1}`;
}
