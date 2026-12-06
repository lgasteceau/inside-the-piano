import type { InstrumentType } from "../../types/piano";
import type { AnatomyPart } from "./anatomy";

type Copy = {
  title: string;
  body: string;
  instruments?: Record<InstrumentType, string>;
};

const fr = {
  mode: "Mode du labo", anatomy: "Anatomie", mechanics: "Mécanique",
  heading: "Anatomie de l’instrument", comparison: "Comparer les instruments",
  presentation: "Présentation", systems: "Systèmes", partsHeading: "Pièces",
  clearSelection: "Effacer la sélection", isolate: "Isoler", exitIsolation: "Quitter l’isolement", hidden: "La famille de cette pièce est masquée.",
  noCounterpart: "Sans équivalent", seeMechanics: "Voir la mécanique", notes: "Notes repères",
  dimensions: "Largeur × hauteur × profondeur", scale: "Même échelle",
  path: "Trajet de la vibration", noDamper: "Cette note aiguë est dépourvue d’étouffoir.",
  preview: "Schéma anatomique",
  explosion: "Éclatement",
  closed: "Fermé",
  observatory: "Observatoire",
  openObservatory: "Ouvrir l’observatoire",
  exitObservatory: "Quitter l’observatoire",
  resetView: "Réinitialiser",
  hudSystems: { cabinet: "Meuble", structure: "Cadre et barrage", strings: "Cordes", soundboard: "Table d’harmonie", action: "Clavier et mécanique" },
  resetSystems: "Réinitialiser les systèmes",
  presentations: { whole: "Entier", open: "Ouvert", exploded: "Éclaté" },
  visibilities: { visible: "Visible", ghost: "Fantôme", hidden: "Masqué" },
  families: { cabinet: "Meuble", structure: "Structure porteuse", strings: "Cordes", soundboard: "Table d’harmonie et chevalets", action: "Clavier, mécanique et pédales" },
  registers: { bass: "Grave", middle: "Médium", treble: "Aigu" },
  stages: { strings: "Corde", bridge: "Chevalet", board: "Table d’harmonie" },
  parts: {
    shell: { title: "Enveloppe", body: "Le meuble protège les pièces et donne sa silhouette à l’instrument.", instruments: { grand: "Ceinture et pieds", upright: "Caisse" } },
    cover: { title: "Ouverture supérieure", body: "Elle donne accès aux pièces internes par le dessus sur le piano à queue et par la façade sur le droit.", instruments: { grand: "Couvercle", upright: "Panneau supérieur" } },
    lowerPanel: { title: "Panneau inférieur", body: "Ce panneau de façade donne accès au bas du piano droit." },
    topLid: { title: "Couvercle supérieur", body: "La charnière arrière permet de relever le couvercle du piano droit." },
    prop: { title: "Béquille", body: "Elle maintient le couvercle du piano à queue en position ouverte." },
    frame: { title: "Cadre en fonte", body: "Le cadre porte les cordes sous tension. Il est horizontal sur le piano à queue et vertical sur le piano droit." },
    braces: { title: "Barrage", body: "Les pièces de bois renforcent la structure sous le piano à queue et derrière le piano droit." },
    stringPlane: { title: "Plan de cordes", body: "Les graves croisent les autres cordes sur un plan décalé. L’ensemble est horizontal sur le piano à queue et vertical sur le piano droit." },
    bass: { title: "Cordes graves", body: "Un fil de cuivre enroulé augmente la masse des cordes graves." },
    middle: { title: "Cordes médiums", body: "Plusieurs cordes peuvent vibrer ensemble pour une note." },
    treble: { title: "Cordes aiguës", body: "Les cordes minces et courtes du registre aigu vibrent plus rapidement." },
    board: { title: "Table d’harmonie", body: "La table en bois transmet la vibration à l’air. Elle est horizontale sous les cordes du piano à queue et verticale derrière celles du droit." },
    bassBridge: { title: "Chevalet des graves", body: "Il transmet les vibrations des cordes graves à la table d’harmonie." },
    trebleBridge: { title: "Chevalet des médiums et aigus", body: "Il transmet les vibrations des médiums et des aigus à la table d’harmonie." },
    keyboard: { title: "Clavier", body: "Les touches transmettent le geste du pianiste à la mécanique." },
    action: { title: "Bloc mécanique", body: "Les pièces articulées transmettent le mouvement de la touche jusqu’au marteau et commandent l’étouffoir de la note lorsqu’il est présent." },
    hammers: { title: "Marteaux", body: "Les marteaux montent dans le piano à queue et frappent vers les cordes derrière la mécanique dans le droit." },
    dampers: { title: "Étouffoirs", body: "Ils arrêtent la vibration au contact des cordes. Les notes les plus aiguës peuvent vibrer sans étouffoir." },
    sustain: { title: "Pédale forte", body: "La pédale de droite lève les étouffoirs pour laisser les cordes vibrer." },
    soft: { title: "Pédale douce", body: "Elle décale la mécanique du piano à queue. Sur le piano droit, elle rapproche les marteaux des cordes." },
    pedalSupport: { title: "Support des pédales", body: "Le support situe les pédales sous le clavier, dans la lyre du piano à queue ou au bas du meuble du droit.", instruments: { grand: "Lyre", upright: "Support bas des pédales" } },
  } satisfies Record<AnatomyPart, Copy>,
};

const en: typeof fr = {
  mode: "Lab mode", anatomy: "Anatomy", mechanics: "Mechanics",
  heading: "Instrument anatomy", comparison: "Compare instruments",
  presentation: "Presentation", systems: "Systems", partsHeading: "Parts",
  clearSelection: "Clear selection", isolate: "Isolate", exitIsolation: "Exit isolation", hidden: "This part’s system is hidden.",
  noCounterpart: "No counterpart", seeMechanics: "Explore the action", notes: "Reference notes",
  dimensions: "Width × height × depth", scale: "Same scale",
  path: "Vibration path", noDamper: "This high note has no damper.",
  preview: "Anatomy diagram",
  explosion: "Exploded view",
  closed: "Closed",
  observatory: "Observatory",
  openObservatory: "Open observatory",
  exitObservatory: "Exit observatory",
  resetView: "Reset",
  hudSystems: { cabinet: "Cabinet", structure: "Frame and bracing", strings: "Strings", soundboard: "Soundboard", action: "Keyboard and action" },
  resetSystems: "Reset systems",
  presentations: { whole: "Whole", open: "Open", exploded: "Exploded" },
  visibilities: { visible: "Visible", ghost: "Ghosted", hidden: "Hidden" },
  families: { cabinet: "Cabinet", structure: "Supporting structure", strings: "Strings", soundboard: "Soundboard and bridges", action: "Keyboard, action and pedals" },
  registers: { bass: "Low", middle: "Middle", treble: "High" },
  stages: { strings: "String", bridge: "Bridge", board: "Soundboard" },
  parts: {
    shell: { title: "Cabinet", body: "The cabinet protects internal parts and gives each instrument its shape.", instruments: { grand: "Rim and legs", upright: "Cabinet" } },
    cover: { title: "Upper cover", body: "It gives access from above on a grand and from the front on an upright.", instruments: { grand: "Lid", upright: "Upper panel" } },
    lowerPanel: { title: "Lower panel", body: "The lower front panel gives access to the bottom of the upright." },
    topLid: { title: "Top lid", body: "The rear hinge lets the upright piano’s top lid lift open." },
    prop: { title: "Lid prop", body: "It holds the grand piano lid open." },
    frame: { title: "Cast-iron frame", body: "The frame supports the tensioned strings. It lies flat in a grand and stands upright in an upright piano." },
    braces: { title: "Bracing", body: "Wooden braces reinforce the underside of a grand and the back of an upright." },
    stringPlane: { title: "String layout", body: "The bass strings cross the other registers on an offset plane. The layout is horizontal in a grand and vertical in an upright." },
    bass: { title: "Bass strings", body: "Copper winding adds mass to the bass strings." },
    middle: { title: "Middle strings", body: "Several strings can vibrate together for one note." },
    treble: { title: "Treble strings", body: "Shorter, thinner strings vibrate faster in the treble." },
    board: { title: "Soundboard", body: "The wooden board transfers vibration to the air. It lies under the strings in a grand and behind them in an upright." },
    bassBridge: { title: "Bass bridge", body: "The bridge transfers vibration from the bass strings to the soundboard." },
    trebleBridge: { title: "Middle and treble bridge", body: "The bridge transfers vibration from the middle and treble strings to the soundboard." },
    keyboard: { title: "Keyboard", body: "The keys pass the movement of the player’s fingers to the action." },
    action: { title: "Action assembly", body: "Moving parts pass the motion of the key to the hammer and operate the note’s damper where present." },
    hammers: { title: "Hammers", body: "Grand hammers move upward. Upright hammers strike the strings behind the action." },
    dampers: { title: "Dampers", body: "Dampers stop vibration by touching the strings. The highest notes can ring freely without one." },
    sustain: { title: "Sustain pedal", body: "The right pedal lifts dampers and leaves the strings free to vibrate." },
    soft: { title: "Soft pedal", body: "It shifts the action in a grand and moves the hammers closer to the strings in an upright." },
    pedalSupport: { title: "Pedal support", body: "The pedals are mounted in the lyre below the grand keyboard and at the base of the upright cabinet.", instruments: { grand: "Lyre", upright: "Lower pedal support" } },
  },
};

export const anatomyCopy = { fr, en };

export function anatomyPartName(copy: typeof fr, part: AnatomyPart, instrument: InstrumentType) {
  const item: Copy = copy.parts[part];
  return item.instruments?.[instrument] ?? item.title;
}
