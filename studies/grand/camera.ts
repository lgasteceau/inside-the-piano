import type { Vector3Tuple } from "three";

export type Pose = {
  name: string;
  target: Vector3Tuple;
  az: number;
  el: number;
  width: number;
  height: number;
};
export const views = {
  ensemble: {
    name: "Ensemble",
    target: [-0.04, 0.88, 0.18],
    az: 0.951,
    el: 0.272,
    width: 2.18,
    height: 2.275,
  },
  clavier: {
    name: "Clavier",
    target: [0, 0.793, 0.643],
    az: -0.58,
    el: 0.411,
    width: 0.735,
    height: 0.39,
  },
  cordes: {
    name: "Cordes",
    target: [-0.032, 0.872, -0.1],
    az: 2.28,
    el: 1.091,
    width: 1.54,
    height: 1.237,
  },
  chevilles: {
    name: "Chevilles",
    target: [-0.26, 0.919, 0.36],
    az: 2.47,
    el: 0.726,
    width: 0.39,
    height: 0.277,
  },
  cuivre: {
    name: "Cuivre",
    target: [-0.155, 0.903, -0.448],
    az: -0.805,
    el: 0.78,
    width: 0.177,
    height: 0.116,
  },
  lyre: {
    name: "Lyre",
    target: [0, 0.102, 0.482],
    az: 0.465,
    el: 0.39,
    width: 0.425,
    height: 0.257,
  },
  roue: {
    name: "Roulette",
    target: [0.59, 0.097, 0.557],
    az: 1.17,
    el: 0.184,
    width: 0.274,
    height: 0.214,
  },
  charniere: {
    name: "Charnière",
    target: [-0.721, 0.954, -0.298],
    az: -1.07,
    el: 0.096,
    width: 0.206,
    height: 0.152,
  },
  profil: {
    name: "Profil",
    target: [0, 0.93, 0],
    az: Math.PI / 2,
    el: 0.054,
    width: 2.21,
    height: 2.104,
  },
  dessus: {
    name: "Dessus",
    target: [0, 0.845, 0],
    az: 0,
    el: Math.PI / 2 - 0.001,
    width: 1.87,
    height: 1.82,
  },
} satisfies Record<string, Pose>;
export type View = keyof typeof views;
export const interior = (view: View) =>
  view === "cordes" || view === "chevilles" || view === "cuivre";
export function preset(view: View, open: boolean): Pose {
  const pose = views[view];
  if (!open && view === "ensemble")
    return {
      ...pose,
      target: [-0.06, 0.511, 0.117],
      height: 1.62,
      width: 2.175,
    };
  if (!open && view === "profil")
    return { ...pose, target: [0, 0.5, 0], height: 1.22 };
  return pose;
}
