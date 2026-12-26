import type { Framing } from "./visit";

// These camera marks refer only to the assembled D. They do not replace
// the measured Estonia-Minion scale or the independent Do4 audio action.
type Detail = { label: string; caption: string; frame: Framing };
export const stringViews: Detail[] = [
  {
    label: "La0",
    caption: "Une corde. Une seule couche de cuivre sur l’âme en acier.",
    frame: {
      target: [-0.3019, 0.909, -0.502],
      az: -1.934,
      el: 1.155,
      zoom: 28.2,
    },
  },
  {
    label: "Do3",
    caption:
      "Deux cordes en acier nu sur D. Elles sont filées sur l’Estonia-Minion.",
    frame: { target: [-0.51652, 0.888, -0.4154], az: 2.25, el: 0.84, zoom: 20 },
  },
  {
    label: "La5",
    caption: "Trois cordes fines en acier nu à l’unisson.",
    frame: {
      target: [0.0932, 0.888, -0.0933],
      az: -1.095,
      el: 0.804,
      zoom: 23.5,
    },
  },
  {
    label: "Nappes",
    caption: "Les cordes filées passent au-dessus des fils d’acier.",
    frame: {
      target: [-0.261, 0.907, -0.056],
      az: -1.167,
      el: 0.978,
      zoom: 15.7,
    },
  },
  {
    label: "Appui",
    caption: "L’âme nue passe entre les deux pointes du chevalet.",
    frame: { target: [-0.288, 0.909, -0.521], az: 1.212, el: 0.9, zoom: 16.75 },
  },
];
export const tuningViews: Detail[] = [
  {
    label: "Voir l’enroulement",
    caption: "Le fil s’enroule autour de la cheville d’accord.",
    frame: { target: [-0.103, 0.896, 0.396], az: 2.19, el: 0.67, zoom: 8 },
  },
];
