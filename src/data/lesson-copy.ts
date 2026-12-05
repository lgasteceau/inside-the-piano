import type { ChapterId, InstrumentType, PartId } from "../types/piano";

type LessonCopy = Record<ChapterId, { title: string; shortTitle: string; question: string; overview: string }>;
type PartCopy = Record<PartId, { name: string; role: string }>;
type Comparison = Record<ChapterId, Record<InstrumentType, string>>;

export const instruments = {
  fr: {
  grand: "Piano à queue",
  upright: "Piano droit",
},
  en: { grand: "Grand Piano", upright: "Upright Piano" },
} satisfies Record<"fr" | "en", Record<InstrumentType, string>>;

const frParts = {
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
};

const enParts = {
  key: { name: "Key", role: "Pivots and transfers the finger’s motion to the wippen." },
  action: { name: "Wippen", role: "Receives motion from the key and carries the jack." },
  jack: { name: "Jack", role: "Drives the hammer, then slips clear before impact." },
  hammer: { name: "Hammer", role: "Strikes the string with its felt head, then rebounds." },
  damper: { name: "Damper", role: "Moves away to free the string, then returns to stop its vibration." },
  strings: { name: "Strings", role: "Vibrate after the strike and transfer their motion to the bridge." },
  bridge: { name: "Bridge", role: "Couples the strings to the soundboard." },
  soundboard: { name: "Soundboard", role: "A spruce panel that transfers vibrations to the air." },
  "repetition-lever": { name: "Repetition lever", role: "Supports the hammer high enough for the jack to reset as the key rises partway." },
  "bridle-strap": { name: "Bridle strap", role: "Helps the spring return the upright hammer to rest." },
  "return-spring": { name: "Return spring", role: "Draws the upright hammer back to its rest rail." },
};

export const parts = { fr: frParts, en: enParts } satisfies Record<"fr" | "en", PartCopy>;

const frChapters = {
  1: {
    title: "L’impulsion",
    shortTitle: "L’impulsion",
    question: "Comment une touche met-elle le marteau en mouvement ?",
    overview: "La touche pivote, soulève le chevalet de mécanique et pousse le marteau. Le bâton d’échappement se retire avant la frappe pour laisser le marteau rebondir librement. L’attrape-marteau le retient au rebond tant que la touche reste enfoncée.",
  },
  2: {
    title: "La vibration",
    shortTitle: "La vibration",
    question: "Pourquoi une note peut-elle avoir une, deux ou trois cordes ?",
    overview: "Dans l’extrême grave, le cuivre augmente la masse de la corde d’acier. Dans l’aigu, trois cordes fines vibrent à l’unisson. Le chevalet transmet leur mouvement à la table d’harmonie.",
  },
  3: {
    title: "Le silence et la résonance",
    shortTitle: "Le silence",
    question: "Pourquoi le son continue-t-il après le relâchement de la touche ?",
    overview: "La pédale forte lève tous les étouffoirs présents. La corde frappée reste libre et d’autres cordes peuvent vibrer par sympathie. Dans l’aigu extrême, certaines cordes sont déjà sans étouffoir.",
  },
  4: {
    title: "Nuances et répétition",
    shortTitle: "La répétition",
    question: "Jusqu’où faut-il relâcher la touche pour rejouer la note ?",
    overview: "Dans le piano à queue, le levier de répétition soutient le marteau pendant le réarmement. La pédale douce décale la mécanique du queue et rapproche les marteaux des cordes sur le droit.",
  },
};

const enChapters = {
  1: {
    title: "From key to hammer",
    shortTitle: "The strike",
    question: "How does pressing a key set the hammer in motion?",
    overview: "The key pivots and lifts the wippen, and the jack drives the hammer. The jack slips clear just before impact so the hammer can rebound freely. The backcheck catches it on the rebound while the key stays down.",
  },
  2: {
    title: "Vibration",
    shortTitle: "Vibration",
    question: "Why can one note have one, two or three strings?",
    overview: "In the lowest bass, copper winding adds mass to the steel string. In the treble, three thin strings vibrate in unison. The bridge transfers their motion to the soundboard.",
  },
  3: {
    title: "Silence and resonance",
    shortTitle: "Resonance",
    question: "Why does the sound continue after you release the key?",
    overview: "The sustain pedal lifts all the dampers. The struck string stays free to vibrate, and other strings can resonate in sympathy. In the highest treble, some strings already have no dampers.",
  },
  4: {
    title: "Dynamics and repetition",
    shortTitle: "Repetition",
    question: "How far must you release the key before you can play the note again?",
    overview: "In a grand piano, the repetition lever supports the hammer while the jack resets. The soft pedal (una corda) shifts the grand action sideways. On a conventional upright, the soft pedal brings the hammers closer to the strings.",
  },
};

export const chapters = { fr: frChapters, en: enChapters } satisfies Record<"fr" | "en", LessonCopy>;

const frComparison = {
  1: { grand: "Le marteau monte. Son poids le ramène au repos.", upright: "Le marteau avance. Ressort et lanière assistent son retour." },
  2: { grand: "Les cordes reposent sur un chevalet horizontal.", upright: "Le chevalet transmet le mouvement à une table verticale." },
  3: { grand: "Les étouffoirs se lèvent au-dessus des cordes.", upright: "Les étouffoirs s’écartent vers l’avant." },
  4: { grand: "La mécanique se décale sur le côté. Le levier permet un réarmement partiel.", upright: "Les marteaux se rapprochent des cordes. La touche revient plus haut pour se réarmer." },
};

const enComparison = {
  1: { grand: "The hammer rises. Its own weight brings it back to rest.", upright: "The hammer moves forward. A spring and bridle strap help it return." },
  2: { grand: "The strings rest on a bridge mounted to a horizontal soundboard.", upright: "The bridge transfers vibration to a vertical soundboard." },
  3: { grand: "The dampers lift above the strings.", upright: "The dampers move forward, away from the strings." },
  4: { grand: "The action shifts sideways. The repetition lever lets the jack reset before the key rises fully.", upright: "The hammers move closer to the strings. The key must rise farther for the jack to reset." },
};

export const comparisons = { fr: frComparison, en: enComparison } satisfies Record<"fr" | "en", Comparison>;
